// Shared strict validation of a consumer group's lag per lane (partition), for stored scenarios and live snapshots.
// Shape: {"<topicId>":[lagOfPartition0, lagOfPartition1, ...]}. Every subscribed topic is listed,
// each list has one entry per partition, and all entries add up to the group's total lag.
export function validateLagByPartition(lagByPartition,totalLag,subscribedTopicIds,topics,path,fail){
 if(!lagByPartition||typeof lagByPartition!=='object'||Array.isArray(lagByPartition))fail(path,'expected an object of topic ID to a list of partition lags');
 if(totalLag===null)fail(path,'total lag is unknown, so lag per partition cannot be reported');
 for(const topicId of Object.keys(lagByPartition))if(!subscribedTopicIds.includes(topicId))fail(path,`${topicId} is not a subscribed topic`);
 let sum=0;
 for(const topicId of subscribedTopicIds){
  const lanes=lagByPartition[topicId],topic=topics.find(item=>item.id===topicId);
  if(!Array.isArray(lanes))fail(`${path}.${topicId}`,'missing; list the lag of every partition of every subscribed topic');
  if(lanes.length!==topic.partitionCount)fail(`${path}.${topicId}`,`expected ${topic.partitionCount} partition lags, got ${lanes.length}`);
  lanes.forEach((lag,partition)=>{if(!Number.isSafeInteger(lag)||lag<0||lag>1e12)fail(`${path}.${topicId}[${partition}]`,'expected a nonnegative whole number');sum+=lag;});
 }
 if(sum!==totalLag)fail(path,`partition lags add up to ${sum}, but total lag is ${totalLag}`);
}
