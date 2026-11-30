import type {LagByPartition,ScenarioConfig} from './scenarioTypes';

// Splits a total lag evenly over every partition of the subscribed topics (whole numbers, remainder on the first lanes).
export function evenLagByPartition(totalLag:number,topicIds:string[],config:ScenarioConfig):LagByPartition{
 const lanes=topicIds.flatMap(topicId=>Array.from({length:partitionCount(config,topicId)},(_,partition)=>({topicId,partition})));
 const whole=Math.round(totalLag),result:LagByPartition=Object.fromEntries(topicIds.map(topicId=>[topicId,Array(partitionCount(config,topicId)).fill(0)]));
 lanes.forEach((lane,index)=>{result[lane.topicId][lane.partition]=Math.floor(whole/lanes.length)+(index<whole%lanes.length?1:0);});
 return result;
}

export function totalOfLagByPartition(lagByPartition:LagByPartition){return Object.values(lagByPartition).flat().reduce((sum,lag)=>sum+lag,0);}

// Queued vehicles per lane. A lane with any lag shows at least one vehicle, so a single stuck partition stays visible;
// when the group would exceed maxQueueVehicles, lanes are scaled down proportionally.
export function laneQueueVehicles(lagByPartition:LagByPartition,messagesPerQueueVehicle:number,maxQueueVehicles:number):LagByPartition{
 const wanted=Object.fromEntries(Object.entries(lagByPartition).map(([topicId,lanes])=>[topicId,lanes.map(lag=>lag>0?Math.max(1,Math.round(lag/messagesPerQueueVehicle)):0)]));
 const total=totalOfLagByPartition(wanted);
 if(total<=maxQueueVehicles)return wanted;
 const scale=maxQueueVehicles/total;
 return Object.fromEntries(Object.entries(wanted).map(([topicId,lanes])=>[topicId,lanes.map(count=>count>0?Math.max(1,Math.floor(count*scale)):0)]));
}

// Even spread used when only a total lag is known (same split as before per-lane lag existed).
export function evenLaneQueue(vehicles:number,partitions:number){return Array.from({length:partitions},(_,lane)=>Math.floor(vehicles/partitions)+(lane<vehicles%partitions?1:0));}

// Keeps per-lane lag consistent after an editor change to subscriptions or partition counts:
// removed topics and removed partitions take their lag with them, new ones start at zero, and the total is recalculated.
export function syncLagByPartition(config:ScenarioConfig){
 for(const group of config.topology.consumerGroups){
  const snapshot=config.state.consumerGroups[group.id];
  if(!snapshot?.lagByPartition)continue;
  const previous=snapshot.lagByPartition;
  snapshot.lagByPartition=Object.fromEntries(group.topicIds.map(topicId=>[topicId,Array.from({length:partitionCount(config,topicId)},(_,partition)=>previous[topicId]?.[partition]??0)]));
  snapshot.lag=totalOfLagByPartition(snapshot.lagByPartition);
 }
}

function partitionCount(config:ScenarioConfig,topicId:string){
 const topic=config.topology.topics.find(item=>item.id===topicId);
 if(!topic)throw new Error(`Unknown topic ${topicId}`);
 return topic.partitionCount;
}
