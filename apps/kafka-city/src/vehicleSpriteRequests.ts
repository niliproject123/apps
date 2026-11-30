import {renderModel} from './scenarioRuntime';
import type {TrafficUnit} from './CitySimulation';
import type {Route} from './scenarioTypes';
import type {VehicleSpriteKind} from './vehicleAtlas';

export type VehicleSpriteRequest={topic:string;kind:VehicleSpriteKind};
const kinds=(kind:TrafficUnit['kind'],trailers:number):VehicleSpriteKind[]=>kind==='semi'?trailers?['tractor','trailer']:['tractor']:[kind];

export function initialVehicleSpriteRequests():VehicleSpriteRequest[]{
 const requests=new Map<string,VehicleSpriteRequest>();
 // Simulation allocation rotates independently of the initial density caps.
 for(const route of renderModel.cityRoutes)for(const load of renderModel.partitionLoads[route.topic]){
  if(load.rate===0&&!route.queueLanes[load.id])continue;
  for(const kind of kinds(load.kind,load.trailers))requests.set(`${route.topic}/${kind}`,{topic:route.topic,kind});
 }
 return [...requests.values()];
}

export function trafficVehicleSpriteRequests(units:TrafficUnit[],routes:Route[]):VehicleSpriteRequest[]{
 const requests=new Map<string,VehicleSpriteRequest>();
 for(const unit of units)for(const kind of kinds(unit.kind,unit.trailers)){
  const topic=routes[unit.route].topic;requests.set(`${topic}/${kind}`,{topic,kind});
 }
 return [...requests.values()];
}
