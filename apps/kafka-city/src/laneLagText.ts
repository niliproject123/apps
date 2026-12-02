import type {ScenarioConfig} from './scenarioTypes';
import {liveSnapshot} from './liveData';

// Reads a group's lag the way the panels show it: the live collector's measurement, or the simulated scenario state.
function groupLag(configuration:ScenarioConfig,groupId:string){
 const measured=liveSnapshot?liveSnapshot.metrics.consumerGroups[groupId]:configuration.state.consumerGroups[groupId];
 if(!measured)throw new Error(`Unknown consumer group ${groupId}`);
 return {total:measured.lag,lanes:measured.lagByPartition};
}

// One partition's lag for one group, e.g. "1,200 offsets".
export function partitionLagText(configuration:ScenarioConfig,groupId:string,topicId:string,partition:number){
 const {total,lanes}=groupLag(configuration,groupId);
 if(total===null)return 'Unknown';
 if(!lanes)return `Not reported per partition (group total ${total.toLocaleString()})`;
 return `${lanes[topicId][partition].toLocaleString()} offsets`;
}

// Every partition of one topic for one group, e.g. "P0 0 · P1 1,200 · P2 0".
export function topicLaneLagText(configuration:ScenarioConfig,groupId:string,topicId:string){
 const {total,lanes}=groupLag(configuration,groupId);
 if(total===null)return 'Unknown';
 if(!lanes)return `Not reported per partition (group total ${total.toLocaleString()})`;
 return lanes[topicId].map((lag,partition)=>`P${partition} ${lag.toLocaleString()}`).join(' · ');
}
