import {createServer} from 'node:http';
import {readFile,writeFile,rename,unlink,open} from 'node:fs/promises';
import {resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {runtimeCommands} from './runtime-paths.mjs';

const dataDirectory=resolve(process.argv[2]),statePath=resolve(dataDirectory,'runtime.json');
const state=JSON.parse(await readFile(statePath,'utf8')),children=[],handles=[];
let server,ready=false,stopping=false,failure=null,runtime;
const pause=milliseconds=>new Promise(accept=>setTimeout(accept,milliseconds));
const alive=child=>child.exitCode===null&&child.signalCode===null;
async function stop(){
 if(stopping)return;stopping=true;ready=false;
 for(const child of children)if(alive(child))child.kill('SIGTERM');
 for(let attempt=0;attempt<100&&children.some(alive);attempt++)await pause(50);
 if(children.some(alive))throw new Error('Owned child processes did not stop within5 seconds; runtime state retained.');
 for(const handle of handles)await handle.close();
 const current=JSON.parse(await readFile(statePath,'utf8'));if(current.controlSecret!==state.controlSecret)throw new Error('Runtime ownership changed; state retained.');
 await unlink(statePath);if(server)await new Promise((accept,reject)=>server.close(error=>error?reject(error):accept()));
}
const summary=()=>({running:!stopping,ready,mode:state.mode,mapUrl:runtime?.mapUrl,apiBaseUrl:`http://127.0.0.1:${state.port}`,apiUrl:`http://127.0.0.1:${state.port}/api/v1/map`,dataDirectory,tokenFile:process.env.KAFKA_CITY_INGEST_TOKEN?'KAFKA_CITY_INGEST_TOKEN':resolve(dataDirectory,'access-token.txt'),supervisorPid:process.pid,processes:children.map(child=>({name:child.serviceName,pid:child.pid,running:alive(child)})),outputLog:resolve(dataDirectory,'runtime.log'),errorLog:resolve(dataDirectory,'runtime-error.log'),serviceLogs:children.map(child=>({name:child.serviceName,output:resolve(dataDirectory,`${child.serviceName}.log`),errors:resolve(dataDirectory,`${child.serviceName}-error.log`)})),error:failure});
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void stop().catch(error=>{console.error(error.message);process.exitCode=1;});});
try{
 runtime=await runtimeCommands(state.mode,state.port,dataDirectory);
 server=createServer((request,response)=>{
  response.setHeader('Content-Type','application/json');response.setHeader('Cache-Control','no-store');
  if(request.headers.authorization!==`Bearer ${state.controlSecret}`){response.writeHead(401);response.end(JSON.stringify({error:'Runtime ownership credential is required.'}));return;}
  if(request.url==='/status'&&request.method==='GET'){response.end(JSON.stringify(summary()));return;}
  if(request.url==='/stop'&&request.method==='POST'){response.end(JSON.stringify({stopping:true,processes:summary().processes}));setImmediate(()=>{void stop().catch(error=>{console.error(error.message);process.exitCode=1;});});return;}
  response.writeHead(404);response.end(JSON.stringify({error:'Unknown runtime operation.'}));
 });
 await new Promise((accept,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',accept);});
 await writeFile(`${statePath}.next`,JSON.stringify({...state,supervisorPid:process.pid,controlPort:server.address().port}),{mode:0o600});await rename(`${statePath}.next`,statePath);
 for(const command of runtime.commands){
  if(stopping)break;
  const output=await open(resolve(dataDirectory,`${command.name}.log`),'a',0o600),errors=await open(resolve(dataDirectory,`${command.name}-error.log`),'a',0o600);handles.push(output,errors);
  const child=spawn(process.execPath,[command.file,...command.args],{cwd:runtime.directory,windowsHide:true,stdio:['ignore',output.fd,errors.fd],env:{...process.env,KAFKA_CITY_DATA_DIRECTORY:dataDirectory,KAFKA_CITY_PORT:String(state.port)}});child.serviceName=command.name;children.push(child);
  child.once('error',error=>{failure=`${command.name}: ${error.message}`;console.error(failure);void stop().catch(error=>console.error(error.message));});
  child.once('exit',(code,signal)=>{if(!stopping){failure=`${command.name} exited (code${code}, signal${signal}). Inspect its error log.`;console.error(failure);void stop().catch(error=>console.error(error.message));}});
 }
 for(let attempt=0;attempt<180&&!stopping;attempt++){
  try{
   const health=await fetch(`http://127.0.0.1:${state.port}/api/v1/health`,{signal:AbortSignal.timeout(1000)});
   const map=await fetch(runtime.mapUrl,{signal:AbortSignal.timeout(1000)});
   if(health.ok&&(await health.json()).ok&&map.ok&&!stopping&&children.every(alive)){ready=true;console.log(`Kafka City ready: ${runtime.mapUrl}`);break;}
  }catch(error){if(attempt===179)failure=`Readiness check failed: ${error.message}`;}
  await pause(100);
 }
 if(!ready&&!stopping)throw new Error(failure??'Readiness did not succeed within18 seconds.');
}catch(error){failure=error.message;console.error(`Kafka City supervisor: ${failure}`);process.exitCode=1;await stop();}
