import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtemp,mkdir,readFile,writeFile,access,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {exampleSnapshot} from './live-fixture.mjs';

const temporary=await mkdtemp(join(tmpdir(),'kafka-city-lifecycle-')),checks=[],failures=[],expectedRejections=[];
const {version}=JSON.parse(await readFile('package.json','utf8'));
const archive=resolve(`releases/kafka-city-skill-v${version}.zip`),source=resolve('skills/kafka-city'),data=join(temporary,'actual-runtime-data');
let activeSkill,held;
const pause=milliseconds=>new Promise(accept=>setTimeout(accept,milliseconds));
function run(skill,script,args){const result=spawnSync(process.execPath,[join(skill,'scripts',script),...args],{cwd:temporary,encoding:'utf8',timeout:30000});if(result.error)throw result.error;return result;}
function success(result){assert.equal(result.status,0,result.stderr);return JSON.parse(result.stdout);}
function rejected(result,pattern,name){assert.notEqual(result.status,0);assert.match(result.stderr,pattern);expectedRejections.push({name,message:result.stderr.trim()});}
async function freePort(){const probe=createServer();await new Promise(accept=>probe.listen(0,'127.0.0.1',accept));const port=probe.address().port;await new Promise(accept=>probe.close(accept));return port;}
async function absent(path){try{await access(path);return false;}catch(error){if(error.code==='ENOENT')return true;throw error;}}
async function waitAbsent(path){for(let attempt=0;attempt<100;attempt++){if(await absent(path))return;await pause(100);}throw new Error(`Owned state not cleaned: ${path}`);}
async function verifyLifecycle(skill,name){
 activeSkill=skill;const port=await freePort();
 const started=success(run(skill,'manage.mjs',['start','--data',data,'--port',String(port)]));assert.equal(started.ready,true);assert.equal(started.mode,'standalone');assert.equal(started.processes.length,1);assert.equal(started.processes[0].running,true);
 const status=success(run(skill,'manage.mjs',['status','--data',data]));assert.equal(status.supervisorPid,started.supervisorPid);assert.equal(started.apiBaseUrl,`http://127.0.0.1:${port}`);assert.equal(status.apiBaseUrl,started.apiBaseUrl);assert.equal(started.apiUrl,`${started.apiBaseUrl}/api/v1/map`);const base=started.apiBaseUrl;
 const token=(await readFile(join(data,'access-token.txt'),'utf8')).trim(),ownership=JSON.parse(await readFile(join(data,'runtime.json'),'utf8'));
 assert.ok(!JSON.stringify([started,status]).includes(token));assert.ok(!JSON.stringify([started,status]).includes(ownership.controlSecret));
 assert.equal((await fetch(`${base}/api/v1/health`)).status,200);assert.equal((await fetch(`${base}/?live=1`)).status,200);
 const contract=await (await fetch(`${base}/api/v1/instructions`)).text();assert.match(contract,/Prometheus/);assert.match(contract,/CloudWatch/);assert.match(contract,/complete snapshot/);
 rejected(run(skill,'manage.mjs',['start','--data',data,'--port',String(port)]),/already exists/,`${name}: duplicate start`);
 const current=(await (await fetch(`${base}/api/v1/map`)).json()).snapshot;
 const first=exampleSnapshot();first.sequence=(current?.sequence??0)+1;first.observedAt=new Date().toISOString();first.cluster.name='Synthetic skill lifecycle check';
 const input=join(temporary,'prepared-observation.json');await writeFile(input,JSON.stringify(first));
 const accepted=success(run(skill,'publish.mjs',['--url',started.apiBaseUrl,'--token-file',started.tokenFile,'--snapshot',input]));assert.equal(accepted.sequence,first.sequence);
 assert.deepEqual((await (await fetch(`${base}/api/v1/map`)).json()).snapshot,first);
 rejected(run(skill,'publish.mjs',['--url',base,'--token-file',join(data,'access-token.txt'),'--snapshot',input]),/HTTP409/,`${name}: repeated sequence`);
 const invalid=structuredClone(first);invalid.sequence++;invalid.metrics.topics.orders.messagesPerSecond=-1;await writeFile(input,JSON.stringify(invalid));
 rejected(run(skill,'publish.mjs',['--url',base,'--token-file',join(data,'access-token.txt'),'--snapshot',input]),/nonnegative finite measurement/,`${name}: local validation`);
 assert.equal((await (await fetch(`${base}/api/v1/map`)).json()).snapshot.sequence,first.sequence);
 const stopped=success(run(skill,'manage.mjs',['stop','--data',data]));assert.equal(stopped.running,false);assert.equal(await absent(join(data,'runtime.json')),true);
 assert.equal(success(run(skill,'manage.mjs',['status','--data',data])).running,false);
 assert.equal((await readFile(join(data,'access-token.txt'),'utf8')).trim(),token);assert.equal(JSON.parse(await readFile(join(data,'snapshot.json'),'utf8')).snapshot.sequence,first.sequence);
 assert.equal(await readFile(join(data,'runtime-error.log'),'utf8'),'');assert.equal(await readFile(join(data,'product-error.log'),'utf8'),'');
 checks.push(`${name}: detached start/status/owned stop; printed apiBaseUrl and tokenFile used by actual uploader; HTTP map/health/contract; secret-free summaries; persisted token/snapshot`);
}
try{
 const extracted=spawnSync('python',['-c','import sys,zipfile; archive=zipfile.ZipFile(sys.argv[1]); assert archive.testzip() is None; archive.extractall(sys.argv[2])',archive,temporary],{encoding:'utf8'});if(extracted.error)throw extracted.error;assert.equal(extracted.status,0,extracted.stderr);
 const skill=join(temporary,'kafka-city'),manifest=JSON.parse(await readFile(join(skill,'bundle-manifest.json'),'utf8'));
 for(const [file,hash] of Object.entries(manifest.files)){assert.equal(createHash('sha256').update(await readFile(join(skill,file))).digest('hex'),hash,file);assert.ok(!/node_modules|access-token|snapshot\.json|runtime\.json|\.kafka-city|\.git\//.test(file));}
 for(const file of ['scripts/manage.mjs','scripts/supervise.mjs','scripts/publish.mjs','references/operate.md','references/api-integration.md'])assert.ok(Object.hasOwn(manifest.files,file));
 checks.push('extracted ZIP integrity, manifest hashes, runtime helpers/contract and private-file exclusion');
 await verifyLifecycle(source,'source standalone');await verifyLifecycle(skill,'portable standalone (same persisted data, no npm install)');
 const badData=join(temporary,'corrupt-data');await mkdir(badData);await writeFile(join(badData,'snapshot.json'),'not-json');const badPort=await freePort();
 rejected(run(skill,'manage.mjs',['start','--data',badData,'--port',String(badPort)]),/startup failed/, 'corrupt saved snapshot');await waitAbsent(join(badData,'runtime.json'));assert.equal(await readFile(join(badData,'snapshot.json'),'utf8'),'not-json');assert.match(await readFile(join(badData,'product-error.log'),'utf8'),/Cannot load saved map/);checks.push('corrupt saved snapshot is reported; owned processes/state removed without deleting user observations');
 held=createServer((request,response)=>response.end('owned by test'));await new Promise(accept=>held.listen(0,'127.0.0.1',accept));const heldPort=held.address().port;
 rejected(run(skill,'manage.mjs',['start','--data',join(temporary,'occupied-data'),'--port',String(heldPort)]),/occupied or unavailable/,'occupied unrelated port');assert.equal(await (await fetch(`http://127.0.0.1:${heldPort}`)).text(),'owned by test');await new Promise(accept=>held.close(accept));held=null;checks.push('occupied port preserves unrelated server');
 rejected(run(source,'manage.mjs',['start','--mode','dev','--data',join(temporary,'dev-data'),'--port','8788']),/Development mode uses API 8787/,'unsupported alternate dev ports');
 rejected(run(source,'manage.mjs',['start','--mode','dev','--data',join(temporary,'dev-data')]),/Port8787 is occupied/,'existing user dev servers');assert.equal((await fetch('http://127.0.0.1:8787/api/v1/health')).status,200);assert.equal((await fetch('http://127.0.0.1:5173/')).status,200);checks.push('source dev contract validated; existing Vite5173/API8787 untouched (fresh fixed-port dev launch not performed)');
 const faultData=join(temporary,'child-exit-data'),faultPort=await freePort();const faultStarted=success(run(skill,'manage.mjs',['start','--data',faultData,'--port',String(faultPort)]));process.kill(faultStarted.processes[0].pid,'SIGTERM');await waitAbsent(join(faultData,'runtime.json'));assert.match(await readFile(join(faultData,'runtime-error.log'),'utf8'),/product exited/);checks.push('unexpected owned child exit records failure and releases supervisor ownership');
 const report={checks,expectedRejections,failures,mockedData:'Synthetic service/topic/group topology and rates/lag from tools/live-fixture.mjs, with synthetic cluster display name. Actual source/build/extracted ZIP, Node processes, disk persistence, shared validator and HTTP API were used. No mock HTTP/process/filesystem and no real Kafka/Prometheus/AWS. Existing user server data was not written.',limitations:['Windows/Node20.19 only; other operating systems unverified.','Fresh source dev startup cannot be exercised while the user owns fixed ports5173/8787; rejection/preservation and current endpoints verified.','No browser interaction test or real source integration in this lifecycle check.']};
 await writeFile('discussions/kafka-city/skill-runtime-check-2026-10-12.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}catch(error){failures.push(error.message);console.error(JSON.stringify({checks,failures,expectedRejections}));throw error;}
finally{
 if(held)await new Promise(accept=>held.close(accept));
 if(activeSkill&&!await absent(join(data,'runtime.json'))){const stopped=run(activeSkill,'manage.mjs',['stop','--data',data]);if(stopped.status!==0)throw new Error(`Test cleanup failed: ${stopped.stderr}`);}
 if(dirname(resolve(temporary))!==resolve(tmpdir()))throw new Error('Unexpected runtime test cleanup path.');await rm(temporary,{recursive:true});
}
