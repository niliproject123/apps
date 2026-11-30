import ts from 'typescript';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const directory=await mkdtemp(join(tmpdir(),'kafka-low-traffic-')),checks=[];
try{
 await writeFile(join(directory,'package.json'),JSON.stringify({type:'module'}));
 for(const file of await readdir('src')){
  if(!file.endsWith('.ts'))continue;
  const output=ts.transpileModule(await readFile(join('src',file),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
  await writeFile(join(directory,file.replace(/\.ts$/,'.js')),output.replace(/from '(\.\/[^']+)'/g,"from '$1.js'").replace(/from '\.\.\/shared\/([^']+)'/g,"from './$1'"));
 }
 for(const file of await readdir('shared'))if(file.endsWith('.mjs'))await writeFile(join(directory,file),await readFile(join('shared',file)));
 const source=name=>import(pathToFileURL(join(directory,`${name}.js`)));
 const {CitySimulation}=await source('CitySimulation'),{currentScenario,renderModel,applyMeasurements}=await source('scenarioRuntime');
 const {encodePartition}=await source('scenarioEncoding'),{vehicleTravelSpeed}=await source('TrafficFlow');
 const config=structuredClone(currentScenario),geometry=JSON.stringify(renderModel.cityRoutes.map(route=>route.points));
 const measure=rate=>{
  for(const topic of config.topology.topics)config.state.topics[topic.id]={messagesPerSecond:rate*topic.partitionCount};
  for(const group of config.topology.consumerGroups)config.state.consumerGroups[group.id]={consumptionRate:rate,lag:0};
  applyMeasurements(config);
 };
 const visual=config.visualization;
 for(const [rate,kind,capacity] of [[0,'scooter',1],[.1,'scooter',1],[1,'scooter',1],[3,'ebike',5],[10,'ebike',5],[11,'car',50],[101,'van',250],[501,'truck',1000],[2001,'semi',2500]]){
  const load=encodePartition(rate,0,visual);assert.equal(load.kind,kind);assert.equal(load.messagesPerVehicle,capacity);assert.equal(load.frequency,rate/capacity);
 }
 checks.push('encoding boundaries, capacities and unclamped departure rates');
 measure(.1);const fractional=new CitySimulation();
 for(let index=0;index<199;index++){fractional.advance(.05);if(index===99){measure(.1);fractional.updateMeasurements();}}
 assert.equal(fractional.units.length,0,'0.1 msg/s must not invent early traffic');
 fractional.advance(.05);assert.ok(fractional.units.length>0);assert.ok(fractional.units.every(unit=>unit.kind==='scooter'));
 const scooter=fractional.units[0];fractional.advance(1);const scooterPosition=fractional.position(scooter);
 assert.equal(scooterPosition.pathDistance,vehicleTravelSpeed);
 measure(3);fractional.updateMeasurements();assert.equal(fractional.position(scooter).pathDistance,scooterPosition.pathDistance);assert.equal(scooter.kind,'scooter');
 fractional.advance(2);assert.ok(fractional.units.includes(scooter));assert.ok(fractional.units.some(unit=>unit.kind==='ebike'),'A new vehicle class departs while existing scooters finish');
 checks.push('fractional departures survive 5-second samples; existing vehicle retains its kind and progress');
 measure(3);const simulation=new CitySimulation();
 for(let index=0;index<98;index++)simulation.advance(.05);
 const first=simulation.units.find(unit=>!unit.waiting);assert.ok(first&&first.kind==='ebike');
 const before=simulation.position(first),elapsed=simulation.elapsed;measure(3);simulation.updateMeasurements();
 assert.equal(simulation.elapsed,elapsed);assert.equal(simulation.position(first).pathDistance,before.pathDistance);
 assert.ok(simulation.units.includes(first));simulation.advance(.1);
 assert.ok(Math.abs(simulation.position(first).pathDistance-before.pathDistance-vehicleTravelSpeed*.1)<1e-8);
 const firstLane=()=>simulation.units.filter(unit=>!unit.waiting&&unit.route===first.route&&unit.partition===first.partition);
 assert.equal(firstLane().length,3,'3 msg/s emits three 5-message e-bikes by 5 seconds');
 measure(0);simulation.updateMeasurements();const ids=new Set(simulation.units.map(unit=>unit.id));
 assert.ok(simulation.units.includes(first));for(let index=0;index<20;index++)simulation.advance(.05);
 assert.ok(simulation.units.every(unit=>ids.has(unit.id)),'Zero produces no departures');assert.ok(simulation.position(first).pathDistance>before.pathDistance);
 for(let index=0;index<10000&&simulation.units.length;index++){
  if(simulation.units.includes(first)){const pose=simulation.position(first);assert.ok([pose.x,pose.y,pose.depth].every(Number.isFinite));}
  simulation.advance(.05);
 }
 assert.equal(simulation.units.length,0,'In-flight traffic finishes after rate becomes zero');
 const terminal=renderModel.terminals.find(terminal=>terminal.id===renderModel.cityRoutes[first.route].terminal),route=renderModel.cityRoutes[first.route],bay=Math.round(first.partition*(terminal.instances-1)/Math.max(1,route.lanes-1));
 const gate=terminal.wall==='front'?{u:terminal.u+(bay+1)*terminal.width/(terminal.instances+1),v:terminal.v+terminal.depth}:{u:terminal.u+terminal.width,v:terminal.v+(bay+1)*terminal.depth/(terminal.instances+1)};
 const arrived=simulation.position(first);assert.ok(Math.hypot(arrived.u-gate.u,arrived.v-gate.v)<.001,'The completed trip reaches its physical receiving bay');
 assert.equal(JSON.stringify(renderModel.cityRoutes.map(route=>route.points)),geometry,'Measurements reuse road geometry');
 checks.push('3 msg/s moves past the gate, sample continuity, zero stops departures and all active trips complete');
 measure(1e7);const busy=new CitySimulation();let movingMaximum=0;
 for(let frame=0;frame<1200;frame++){
  busy.advance(1/60);const units=busy.units;movingMaximum=Math.max(movingMaximum,units.length);
  assert.ok(units.length<=visual.maxVehiclesTotal);
  for(const topic of config.topology.topics){const traffic=units.filter(unit=>renderModel.cityRoutes[unit.route].topic===topic.id);assert.ok(traffic.length<=visual.maxVehiclesPerTopic);for(let lane=0;lane<topic.partitionCount;lane++)assert.ok(traffic.filter(unit=>unit.partition===lane).length<=visual.maxVehiclesPerLane);}
 }
 const semi=busy.units.find(unit=>unit.kind==='semi');assert.ok(semi);const chain=busy.chain(semi);assert.equal(chain.length,semi.trailers+1);
 for(let index=1;index<chain.length;index++)assert.equal(chain[index-1].pathDistance-chain[index].pathDistance,index===1?38:46);
 for(const group of config.topology.consumerGroups)config.state.consumerGroups[group.id].lag=1e7;
 applyMeasurements(config);busy.updateMeasurements();assert.ok(busy.units.length<=visual.maxVehiclesTotal);
 checks.push('high-throughput and queue updates respect total/topic/partition caps; trailers share the continuous path');
 console.log(JSON.stringify({checks,movingMaximum,mockedData:'Synthetic rates (0, 0.1, 3 and 10,000,000 msg/s per partition) and lag values applied to the built-in topology. No mocked modules: actual encoding, measurement derivation, road/bridge geometry, simulation and linked trailers. No real Kafka.'},null,2));
}finally{
 if(dirname(resolve(directory))!==resolve(tmpdir()))throw new Error('Unexpected temporary directory; cleanup cancelled');
 await rm(directory,{recursive:true});
}
