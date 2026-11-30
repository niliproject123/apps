import {laneBridgeTravel,bridgeTravelHeight,type BridgeTravel} from './bridgeTravel';
import {bridgeAcross,bridgePosition} from './bridgeGeometry';
import {consumerGroups} from './kafkaTopology';
import {cityRoutes,type TrafficRoute} from './cityLayout';
import {sampleLane,type LanePath} from './laneGeometry';
import {trafficLanePaths} from './trafficLaneGeometry';
import {project,type Direction} from './isometric';
import type {VehicleKind} from './IsoVehicle';
import {partitionLoads} from './kafkaTopology';
import {overpasses} from './terminalLayout';
import {renderModel} from './scenarioRuntime';
import {TrafficFlow,vehicleTravelSpeed,vehicleSpacing} from './TrafficFlow';
export type TrafficUnit={id:string;route:number;index:number;waiting:boolean;kind:VehicleKind;partition:number;trailers:number;laneIndex:number;laneCount:number;travelDistance?:number};
export const makeTrafficUnits=(routes:TrafficRoute[]):TrafficUnit[]=>routes.flatMap((route,routeIndex)=>[false,true].flatMap(waiting=>{
 const expected=waiting?route.queue:route.moving,configured=waiting?route.queueLanes:route.laneTraffic;
 const counts=configured.reduce((sum,count)=>sum+count,0)===expected?configured:Array.from({length:route.lanes},(_,lane)=>Math.floor(expected/route.lanes)+(lane<expected%route.lanes?1:0));
 return counts.flatMap((count,partition)=>Array.from({length:count},(_,laneIndex)=>{const load=partitionLoads[route.topic][partition];return {id:`${routeIndex}-${waiting}-${partition}-${laneIndex}`,route:routeIndex,index:laneIndex*route.lanes+partition,laneIndex,laneCount:count,waiting,kind:load.kind,partition,trailers:load.trailers};}));
}));
export const trafficUnits=makeTrafficUnits(cityRoutes);
export class CitySimulation {
 private paths:LanePath[][];
 private bridgePaths:BridgeTravel[][][];
 private flow=new TrafficFlow(renderModel.visualization);
 constructor(private routes:TrafficRoute[]=cityRoutes){
 this.paths=routes.map(trafficLanePaths);
 this.bridgePaths=this.paths.map((lanes,index)=>lanes.map(path=>laneBridgeTravel(path,overpasses.filter(bridge=>bridge.topic===routes[index].topic))));
 this.updateMeasurements(routes);
 }
 get units(){return this.flow.units;}
 updateMeasurements(routes:TrafficRoute[]=cityRoutes){
  this.routes=routes;
  const lanes=routes.flatMap((route,index)=>partitionLoads[route.topic].map(load=>({...load,route:index,topic:route.topic,length:this.paths[index][load.id].length,sourceCount:routes.filter(other=>other.topic===route.topic&&other.terminal===route.terminal).length})));
  this.flow.update(lanes,makeTrafficUnits(routes).filter(unit=>unit.waiting));
 }
 chain(unit:TrafficUnit){
 const path=this.paths[unit.route][unit.partition],chain=[this.pose(unit,this.distance(unit))];let distance=this.distance(unit);
 for(let index=0;index<(unit.kind==='semi'?unit.trailers:0);index++){distance-=index===0?38:46;chain.push(this.pose(unit,distance));}return chain;
 }

 elapsed=0;
 advance(seconds:number){this.flow.advance(seconds);this.elapsed+=seconds;}
 private distance(unit:TrafficUnit){
 const route=this.routes[unit.route],path=this.paths[unit.route][unit.partition],length=path.length;
 const cycle=route.consumeEvery===Infinity?0:this.elapsed/route.consumeEvery-unit.partition/route.lanes,progress=((cycle%1)+1)%1;
 const queueSpacing=Math.max(76,partitionLoads[route.topic].reduce((largest,load)=>Math.max(largest,load.trailers*46+40),58));
 const queueRows=Math.ceil((consumerGroups.find(group=>group.id===route.terminal)?.waiting??0)/route.lanes),queueLength=queueRows*queueSpacing;
 let distance:number;
 if(unit.waiting){const rows=Math.max(1,queueRows),row=((unit.laneIndex-Math.floor(cycle))%rows+rows)%rows;distance=length-(row+1-progress)*queueSpacing;}
 else if(unit.travelDistance!==undefined)distance=unit.travelDistance;
 // Fixed populations are used only by the explicit stress/legacy scene.
 else {const available=Math.max(30,queueLength?length-queueLength-20:path.length),visibleCount=Math.min(unit.laneCount,Math.max(1,Math.floor(available/vehicleSpacing(unit))));distance=unit.laneIndex>=visibleCount?-10000:((unit.laneIndex/visibleCount+this.elapsed*vehicleTravelSpeed/available)%1)*available;}
 return distance;
 }
 position(unit:TrafficUnit,behind=0){
 return this.pose(unit,this.distance(unit)-behind);
 }
 private pose(unit:TrafficUnit,distance:number){
 const route=this.routes[unit.route],path=this.paths[unit.route][unit.partition],point=sampleLane(path,distance);
 const bridgeTravel=this.bridgePaths[unit.route][unit.partition].find(span=>distance>=span.entry&&distance<=span.exit);
 const height=bridgeTravel?bridgeTravelHeight(bridgeTravel,point):0,screen=project(point.u,point.v,height);
 let depth=point.u+point.v;
 for(const bridge of overpasses){if(height>0&&bridgeTravel?.bridge.id===bridge.id)depth=bridge.depth+1;else if(route.topic!==bridge.topic&&Math.abs(bridgeAcross(bridge,point))<bridge.lanes*11+40&&Math.abs(bridgePosition(bridge,point)-(bridge.start+bridge.ramp+bridge.deck/2))<bridge.deck/2+route.lanes*11+30)depth=bridge.depth-1;}
 const tangentAhead=sampleLane(path,Math.min(path.length,distance+2)),tangentBehind=sampleLane(path,Math.max(0,distance-2));
 return {...screen,u:point.u,v:point.v,pathDistance:distance,heading:Math.atan2(tangentAhead.v-tangentBehind.v,tangentAhead.u-tangentBehind.u),depth,direction:point.direction,visible:distance>=0&&distance<=path.length};
 }
}
