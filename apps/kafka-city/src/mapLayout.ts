import {planTopicNetwork} from './topicNetwork';
import type {TopologyModel,LayoutModel,Route} from './scenarioTypes';
import {buildLayout,routePoints} from './scenarioLayout';
import {automaticOverpasses} from './autoRouting';
import {automaticSpatialLayout,spatialLayout,rememberSpatialLayout} from './spatialLayout';
import {RoadLayoutConflict} from './roadLayoutConflict';
export function computeLayout(topology:TopologyModel,overrides:LayoutModel,progress?:(message:string)=>void){
 if(!automaticSpatialLayout(overrides))return routeLayout(topology,overrides);
 let conflict:RoadLayoutConflict|undefined;
 let failedSpacing=1,fittedSpacing=1,attemptCount=0;
 let bestLayout:ReturnType<typeof routeLayout>|undefined,bestPositions:LayoutModel|undefined;
 // Constraint search: each candidate retains all routing rules. Never render
 // a partial layout or relax clearance to accept an unsuccessful candidate.
 const attempt=(expansion:number)=>{
  attemptCount++;
  progress?.(`Checking campus spacing ${expansion.toFixed(2)}× (attempt ${attemptCount})…`);
  const candidate=spatialLayout(topology,overrides,expansion);
  try{const layout=routeLayout(topology,candidate);bestLayout=layout;bestPositions=candidate;return true;}catch(error){
   if(!(error instanceof RoadLayoutConflict))throw error;
   conflict=error;return false;
  }
 };
 // Begin with measured minimum clearances, then grow only until roads fit.
 while(fittedSpacing<=4){
  if(attempt(fittedSpacing))break;
  failedSpacing=fittedSpacing;if(fittedSpacing===4)break;fittedSpacing=Math.min(4,fittedSpacing*1.25);
 }
 if(!bestLayout||!bestPositions)throw new Error(`Automatic layout could not fit all roads up to 4× spacing after ${attemptCount} attempts. ${conflict?.message} Reduce topic fan-out or provide a manual layout.`);
 // Tighten the last failed/successful interval to 1% of base spacing.
 // Routing can change between candidates; retain an actually validated result.
 for(let step=0;step<6&&fittedSpacing-failedSpacing>.01;step++){
  const middle=(failedSpacing+fittedSpacing)/2;if(attempt(middle))fittedSpacing=middle;else failedSpacing=middle;
 }
 rememberSpatialLayout(topology,overrides,bestPositions);
 progress?.(`Roads fit at ${fittedSpacing.toFixed(2)}× spacing; preparing city…`);
 return bestLayout;
}
function routeLayout(topology:TopologyModel,overrides:LayoutModel){
 const config={topology,layout:overrides},{buildings,terminals}=buildLayout(config),routes:Route[]=[];
 topology.topics.forEach((topic,topicIndex)=>{const sources=topology.producers.filter(producer=>producer.topicId===topic.id),groups=topology.consumerGroups.filter(group=>group.topicIds.includes(topic.id));
 const sharedPaths=planTopicNetwork(config,terminals,topic.id,routes);
 const add=(sourceId:string|undefined,receiverId:string,outgoing=false)=>{const receiver=terminals.find(terminal=>terminal.id===receiverId)!;const producer=sourceId?terminals.find(terminal=>terminal.id===sourceId):undefined,id=`${sourceId??'external'}/${outgoing?'outgoing':receiverId}`;routes.push({id,topic:topic.id,destination:receiver.service,terminal:receiverId,lanes:topic.partitionCount,points:routePoints(config,topic.id,producer,receiver,id,topicIndex,routes,sharedPaths),moving:0,queue:0,consumeEvery:1,laneTraffic:Array(topic.partitionCount).fill(0),queueLanes:Array(topic.partitionCount).fill(0)});};
 for(const group of groups)for(const source of sources.length?sources:[undefined])add(source?.id,group.id);if(!groups.length)for(const source of sources)add(source.id,source.id,true);
 });
 return {buildings,terminals,routes,overpasses:automaticOverpasses(config,routes,terminals)};
}
