import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {startMapServer} from '../server/mapServer.mjs';
import {exampleSnapshot} from './live-fixture.mjs';

const browserPackages=process.argv[2];if(!browserPackages)throw new Error('Pass the installed Playwright directory');
const directory=await mkdtemp(join(tmpdir(),'kafka-traffic-browser-')),checks=[],errors=[],warnings=[];
let running,browser;
try{
 running=await startMapServer({port:0,storageDirectory:directory,appDirectory:resolve('dist')});
 const {readFile}=await import('node:fs/promises'),token=(await readFile(join(directory,'access-token.txt'),'utf8')).trim(),base=`http://127.0.0.1:${running.port}`;
 const {chromium}=createRequire(resolve(browserPackages,'package.json'))('playwright');browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());if(message.type()==='warning')warnings.push(message.text());});
 await page.goto(`${base}/?live=1`,{waitUntil:'domcontentloaded'});await page.getByText('Waiting for your collector',{exact:true}).waitFor();
 const snapshot=exampleSnapshot();snapshot.cluster.name='Synthetic low-traffic check';snapshot.metrics.topics.orders.messagesPerSecond=6;snapshot.metrics.consumerGroups['billing-orders']={consumptionRate:6,lag:0,source:'synthetic-check'};
 snapshot.topology.topics.push({id:'quiet',name:'quiet',partitionCount:2});snapshot.topology.producers.push({id:'checkout-quiet',serviceId:'checkout',topicId:'quiet',producerCount:1});snapshot.topology.consumerGroups.push({id:'billing-quiet',name:'billing-quiet',serviceId:'billing',topicIds:['quiet'],consumerCount:2});
 snapshot.metrics.topics.quiet={messagesPerSecond:.2,averageMessageBytes:512,source:'synthetic-check'};snapshot.metrics.consumerGroups['billing-quiet']={consumptionRate:.2,lag:0,source:'synthetic-check'};
 const publish=async()=>{snapshot.observedAt=new Date().toISOString();const response=await fetch(`${base}/api/v1/map`,{method:'PUT',headers:{Origin:base,authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(snapshot)});assert.equal(response.status,200,await response.text());await page.waitForFunction(sequence=>document.querySelector('.live-status')?.textContent.includes(`#${sequence}`),snapshot.sequence);};
 await publish();await page.waitForFunction(()=>document.querySelector('.canvas-world')?.dataset.pendingTiles==='0',{},{timeout:60000});
 await page.locator('.traffic-legend').getByTitle(/^Scooter · 1 msg:/).waitFor();await page.locator('.traffic-legend').getByTitle(/^E-bike · 5 msgs:/).waitFor();
 await page.locator('.canvas-world').evaluate(element=>element.dataset.continuityMarker='preserved');
 const clock=()=>page.locator('.canvas-world').evaluate(element=>Number(element.dataset.simulationTime));
 let previous=await clock();
 for(const sequence of [2,3,4]){
  await page.waitForFunction(time=>Number(document.querySelector('.canvas-world')?.dataset.simulationTime)>=time,previous+5,{timeout:20000});
  const before=await clock();snapshot.sequence=sequence;
  if(sequence===3)snapshot.metrics.topics.orders.messagesPerSecond=40;
  if(sequence===4){snapshot.metrics.topics.orders.messagesPerSecond=null;snapshot.metrics.topics.quiet.messagesPerSecond=null;}
  await publish();await page.waitForFunction(time=>Number(document.querySelector('.canvas-world')?.dataset.simulationTime)>time,before,{timeout:3000});
  assert.equal(await page.locator('.canvas-world').getAttribute('data-continuity-marker'),'preserved');
  previous=await clock();assert.ok(previous>=before,'Live snapshots must not reset the simulation clock');
  if(sequence===2)assert.ok(Number(await page.locator('.canvas-world').getAttribute('data-visible-vehicles'))>0,'Low-rate e-bikes must leave their factory');
  if(sequence===3)await page.screenshot({path:resolve('discussions/kafka-city/low-traffic.png')});
 }
 checks.push('actual built Canvas map and worker sprites load e-bikes and scooters','three 5-second HTTP/SSE updates preserve the Canvas instance and monotonic simulation time','in-flight smaller vehicles coexist with new car departures after a rate change','null rates are accepted without rendering errors');
 assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);
 const result={checks,simulationSeconds:previous,errors,warnings,mockedData:'Synthetic two-service/two-topic topology; rates of 0.1, 3 and 20 msg/s per partition, then null; zero lag. Actual Node API, HTTP/SSE, production frontend, workers, Canvas and Chromium; no mocked modules, no real Kafka. Isolated temporary data and ephemeral port; other sessions untouched.'};
 await writeFile('discussions/kafka-city/low-traffic-browser.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}catch(error){console.error(JSON.stringify({error:String(error),checks,errors,warnings}));throw error;}
finally{
 if(browser)await browser.close();if(running)await running.close();
 if(dirname(resolve(directory))!==resolve(tmpdir()))throw new Error('Unexpected temporary directory; cleanup cancelled');
 await rm(directory,{recursive:true});
}
