import {Field,type EditorProps} from './ScenarioFields';
import {evenLagByPartition,totalOfLagByPartition} from './laneLag';

// A group's lag: either one total, or one value per partition (lane) whose sum is the total.
export function LaneLagFields({config,edit,groupId,totalLabel}:EditorProps&{groupId:string;totalLabel:string}){
 const group=config.topology.consumerGroups.find(item=>item.id===groupId),snapshot=config.state.consumerGroups[groupId];
 if(!group||!snapshot)throw new Error(`Unknown consumer group ${groupId}`);
 const lanes=snapshot.lagByPartition;
 return <div className="lane-lag-fields">
  {lanes?<p className="scenario-help">{totalLabel}: {snapshot.lag.toLocaleString()} (sum of partitions)</p>:<Field label={totalLabel} value={snapshot.lag} onChange={value=>edit(draft=>{draft.state.consumerGroups[groupId].lag=Number(value);})}/>}
  <label className="scenario-check"><input type="checkbox" aria-label={`${groupId} lag per partition`} checked={!!lanes} onChange={event=>edit(draft=>{const state=draft.state.consumerGroups[groupId];if(event.target.checked){state.lagByPartition=evenLagByPartition(state.lag,group.topicIds,draft);state.lag=totalOfLagByPartition(state.lagByPartition);}else delete state.lagByPartition;})}/>Set lag per partition</label>
  {lanes&&group.topicIds.map(topicId=><fieldset key={topicId}><legend>{config.topology.topics.find(item=>item.id===topicId)?.name??topicId}</legend>{lanes[topicId]?.map((lag,partition)=><Field key={partition} label={`${groupId} ${topicId} P${partition} lag`} step="1" value={lag} onChange={value=>edit(draft=>{const state=draft.state.consumerGroups[groupId];state.lagByPartition![topicId][partition]=Number(value);state.lag=totalOfLagByPartition(state.lagByPartition!);})}/>)}</fieldset>)}
 </div>;
}
