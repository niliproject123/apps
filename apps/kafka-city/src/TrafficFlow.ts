import type {TrafficUnit} from './CitySimulation';
import type {PartitionVisual,VisualEncodingConfig} from './scenarioTypes';

export type TrafficLane=PartitionVisual&{route:number;topic:string;length:number;sourceCount:number};
type DepartureLane=TrafficLane&{messages:number};
export const vehicleTravelSpeed=72;
export const vehicleSpacing=(unit:Pick<TrafficUnit,'kind'|'trailers'>)=>unit.kind==='semi'?unit.trailers*46+48:unit.kind==='truck'?70:unit.kind==='van'?52:unit.kind==='car'?36:24;

// Moving vehicles are observations in flight, independent of the latest sample.
export class TrafficFlow {
 private lanes:DepartureLane[]=[];
 private moving:TrafficUnit[]=[];
 private queues:TrafficUnit[]=[];
 private nextVehicle=0;
 private nextLane=0;
 private laneById=new Map<string,DepartureLane>();
 private topicCounts=new Map<string,number>();
 private partitionCounts=new Map<string,number>();
 constructor(private limits:VisualEncodingConfig){}
 get units(){return [...this.moving,...this.queues];}
 update(lanes:TrafficLane[],queues:TrafficUnit[]){
  const previous=new Map(this.lanes.map(lane=>[`${lane.route}/${lane.id}`,lane]));
  this.lanes=lanes.map(lane=>{
   const saved=previous.get(`${lane.route}/${lane.id}`);
   return {...lane,messages:lane.rate===0?0:Math.min(lane.messagesPerVehicle*2,saved?.messages??0)};
  });
  this.laneById=new Map(this.lanes.map(lane=>[`${lane.route}/${lane.id}`,lane]));
  this.topicCounts.clear();this.partitionCounts.clear();
  for(const unit of this.moving)this.count(unit,1);
  // Existing traffic completes even when a sample lowers density or reports zero.
  this.queues=[];
  for(const unit of queues){const lane=this.lane(unit);if(this.hasRoom(lane)){this.queues.push(unit);this.count(unit,1);}}
 }
 advance(seconds:number){
  if(!Number.isFinite(seconds)||seconds<0)throw new Error('Traffic elapsed seconds must be finite and nonnegative');
  const distance=seconds*vehicleTravelSpeed;
  for(const unit of this.moving)unit.travelDistance!+=distance;
  this.moving=this.moving.filter(unit=>{
   const lane=this.lane(unit);
   const tail=unit.kind==='semi'?38+Math.max(0,unit.trailers-1)*46:0;
   const active=unit.travelDistance!-tail<=lane.length;if(!active)this.count(unit,-1);return active;
  });
  for(const lane of this.lanes)lane.messages=Math.min(lane.messagesPerVehicle*2,lane.messages+lane.rate*seconds/lane.sourceCount);
  // Rotate allocation order so a full map doesn't favor its first topics.
  for(let offset=0;offset<this.lanes.length;offset++){
   const lane=this.lanes[(this.nextLane+offset)%this.lanes.length];
   if(lane.rate===0||lane.messages+1e-9<lane.messagesPerVehicle||!this.hasRoom(lane))continue;
   const tailSpacing=vehicleSpacing(lane),blocked=this.moving.some(unit=>unit.route===lane.route&&unit.partition===lane.id&&unit.travelDistance!<Math.max(tailSpacing,vehicleSpacing(unit)));
   if(blocked)continue;
   lane.messages=Math.max(0,lane.messages-lane.messagesPerVehicle);
   const unit:TrafficUnit={id:`vehicle-${this.nextVehicle++}`,route:lane.route,index:this.nextVehicle,waiting:false,kind:lane.kind,partition:lane.id,trailers:lane.trailers,laneIndex:0,laneCount:1,travelDistance:0};
   this.moving.push(unit);this.count(unit,1);
  }
  if(this.lanes.length)this.nextLane=(this.nextLane+1)%this.lanes.length;
 }
 private hasRoom(lane:TrafficLane){
  return this.moving.length+this.queues.length<this.limits.maxVehiclesTotal&&(this.topicCounts.get(lane.topic)??0)<this.limits.maxVehiclesPerTopic&&(this.partitionCounts.get(`${lane.topic}/${lane.id}`)??0)<this.limits.maxVehiclesPerLane;
 }
 private lane(unit:TrafficUnit){const lane=this.laneById.get(`${unit.route}/${unit.partition}`);if(!lane)throw new Error(`Vehicle lost its lane: ${unit.id}`);return lane;}
 private count(unit:TrafficUnit,change:number){
  const lane=this.lane(unit),partition=`${lane.topic}/${lane.id}`;
  this.topicCounts.set(lane.topic,(this.topicCounts.get(lane.topic)??0)+change);
  this.partitionCounts.set(partition,(this.partitionCounts.get(partition)??0)+change);
 }
}
