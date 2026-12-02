import {mkdir,readFile,writeFile,open,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {requireNode,runtimeCommands} from './runtime-paths.mjs';

const usage='node scripts/manage.mjs <start|status|stop> --data <cluster-data-directory> [--mode standalone|dev] [--port 8787]\nStandalone starts map+API; source dev starts Vite5173+API8787. Commands print paths, never tokens.';
const pause=milliseconds=>new Promise(accept=>setTimeout(accept,milliseconds));
const alive=child=>child.exitCode===null&&child.signalCode===null;
async function readState(path){try{return JSON.parse(await readFile(path,'utf8'));}catch(error){if(error.code==='ENOENT')return null;throw new Error(`Cannot read owned runtime state: ${error.message}`);}}
async function control(state,action){if(!state.controlPort)throw new Error('Startup is incomplete. Inspect runtime-error.log; no unrelated process will be stopped.');const response=await fetch(`http://127.0.0.1:${state.controlPort}/${action}`,{method:action==='stop'?'POST':'GET',headers:{authorization:`Bearer ${state.controlSecret}`},signal:AbortSignal.timeout(3000)});if(!response.ok)throw new Error(`Owned runtime ${action} failed: HTTP${response.status}. Inspect logs; do not kill a process based only on its PID.`);return response.json();}
async function available(port){const probe=createServer();await new Promise((accept,reject)=>{probe.once('error',error=>reject(new Error(`Port${port} is occupied or unavailable: ${error.message}. Identify the existing server; this helper will not stop it.`)));probe.listen(port,'127.0.0.1',accept);});await new Promise(accept=>probe.close(accept));}

async function main(){
 requireNode();const argumentsList=process.argv.slice(2);if(argumentsList.includes('--help')||!argumentsList.length){console.log(usage);return;}
 const action=argumentsList.shift();if(!['start','status','stop'].includes(action))throw new Error(`Unknown action ${action}. ${usage}`);
 let dataDirectory,mode='standalone',port=Number(process.env.KAFKA_CITY_PORT??8787);
 for(let index=0;index<argumentsList.length;index++){
  const option=argumentsList[index],value=argumentsList[++index];if(!['--data','--mode','--port'].includes(option)||!value||value.startsWith('--'))throw new Error(`Invalid option ${option}. ${usage}`);
  if(option==='--data')dataDirectory=resolve(value);else if(option==='--mode')mode=value;else port=Number(value);
 }
 if(!dataDirectory)throw new Error('--data is required. Choose a directory for this cluster outside the skill assets.');
 if(!['standalone','dev'].includes(mode))throw new Error('--mode must be standalone or dev.');
 if(!Number.isInteger(port)||port<1||port>65535)throw new Error('--port must be an integer from1 to65535.');
 const statePath=resolve(dataDirectory,'runtime.json'),previous=await readState(statePath);
 if(action==='status'){
  if(!previous){console.log(JSON.stringify({running:false,dataDirectory,stateFile:statePath}));return;}
  console.log(JSON.stringify(await control(previous,'status'),null,2));return;
 }
 if(action==='stop'){
  if(!previous)throw new Error(`No owned runtime in ${dataDirectory}. Existing foreground servers are not managed by this helper.`);
  const result=await control(previous,'stop');for(let attempt=0;attempt<100;attempt++){if(!await readState(statePath)){console.log(JSON.stringify({...result,running:false,dataDirectory},null,2));return;}await pause(100);}
  throw new Error(`Stop did not finish within10 seconds. Inspect ${resolve(dataDirectory,'runtime-error.log')}.`);
 }
 if(previous){const status=await control(previous,'status');throw new Error(`An owned Kafka City runtime already exists: ${status.mapUrl}. Use status or stop with the same --data directory.`);}
 const runtime=await runtimeCommands(mode,port,dataDirectory);for(const requiredPort of runtime.ports)await available(requiredPort);
 await mkdir(dataDirectory,{recursive:true});const controlSecret=randomBytes(32).toString('hex');
 await writeFile(statePath,JSON.stringify({controlSecret,startedAt:new Date().toISOString(),mode,port}),{flag:'wx',mode:0o600});
 const output=await open(resolve(dataDirectory,'runtime.log'),'a',0o600),errors=await open(resolve(dataDirectory,'runtime-error.log'),'a',0o600);
 let supervisor;
 try{
  supervisor=spawn(process.execPath,[fileURLToPath(new URL('./supervise.mjs',import.meta.url)),dataDirectory],{cwd:runtime.directory,detached:true,windowsHide:true,stdio:['ignore',output.fd,errors.fd],env:{...process.env,KAFKA_CITY_DATA_DIRECTORY:dataDirectory,KAFKA_CITY_PORT:String(port)}});
  await new Promise((accept,reject)=>{supervisor.once('spawn',accept);supervisor.once('error',reject);});supervisor.unref();
  for(let attempt=0;attempt<200;attempt++){
   const current=await readState(statePath);if(!current||!alive(supervisor))throw new Error(`Kafka City startup failed. Read ${resolve(dataDirectory,'runtime-error.log')}.`);
   if(current.controlPort){const status=await control(current,'status');if(status.ready){console.log(JSON.stringify(status,null,2));return;}if(status.error)throw new Error(`Kafka City startup failed: ${status.error}. Read ${status.errorLog}.`);}
   await pause(100);
  }
  throw new Error(`Kafka City was not ready within20 seconds. Read ${resolve(dataDirectory,'runtime-error.log')}.`);
 }catch(error){
  if(supervisor&&alive(supervisor)){
   const state=await readState(statePath);
   if(state?.controlSecret===controlSecret&&state.controlPort){try{await control(state,'stop');}catch(cleanupError){console.error(`Owned cleanup failed: ${cleanupError.message}. Inspect ${statePath}; no uncertain process was killed.`);}}
   else if(state?.controlSecret===controlSecret)supervisor.kill('SIGTERM');
  }
  if(!supervisor){const state=await readState(statePath);if(state?.controlSecret===controlSecret)await unlink(statePath);}
  throw error;
 }finally{await output.close();await errors.close();}
}
main().catch(error=>{console.error(`Kafka City: ${error.message}`);process.exitCode=1;});
