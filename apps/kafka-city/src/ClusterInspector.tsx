import type {Selection,StorageSelection} from './model';
import type {ScenarioConfig} from './scenarioTypes';
import {renderModel} from './scenarioRuntime';
import {liveSnapshot} from './liveData';
import {partitionLagText} from './laneLagText';
import {InspectorNavigation} from './InspectorNavigation';
import type {InspectorNavigation as Navigation} from './useInspectorHistory';
export function ClusterInspector({configuration,selection,onSelect,navigation}:{configuration:ScenarioConfig;selection:StorageSelection;onSelect:(selection:Selection|null)=>void;navigation:Navigation}){
 const cluster=renderModel.cluster,brokerName=(id:string)=>cluster.brokers.find(broker=>broker.id===id)?.name??id,rows:[string,string][]=[];
 const hostedReplicas=selection.kind==='broker'?Object.entries(cluster.partitions).flatMap(([topic,partitions])=>partitions.filter(partition=>partition.replicaBrokerIds.includes(selection.name)).map(partition=>({topic,partition}))):[];
 let title='';
 if(selection.kind==='partition'){
  const topic=configuration.topology.topics.find(topic=>topic.id===selection.name),partition=cluster.partitions[selection.name]?.find(partition=>partition.partitionId===selection.partitionId);
  title=`${topic?.name??selection.name} / P${selection.partitionId}`;
  rows.push(['Topic',topic?.name??selection.name],['Partition',`P${selection.partitionId}`]);
  rows.push(['Leader',partition?.leaderBrokerId?brokerName(partition.leaderBrokerId):'Unknown / no elected leader'],['Replica set',partition?partition.replicaBrokerIds.map(brokerName).join(', '):'Unknown'],['ISR',partition?.inSyncReplicaBrokerIds?.map(brokerName).join(', ')??'Unknown'],['Replication factor',partition?String(partition.replicaBrokerIds.length):topic?.replicationFactor?`${topic.replicationFactor} (configured; placement unknown)`:'Unknown']);
  for(const group of configuration.topology.consumerGroups.filter(group=>group.topicIds.includes(selection.name)))rows.push([`Lag · ${group.name}`,partitionLagText(configuration,group.id,selection.name,selection.partitionId)]);
  if(selection.replicaBrokerId){const hosted=partition?.replicaBrokerIds.includes(selection.replicaBrokerId);rows.push(['Replica broker',brokerName(selection.replicaBrokerId)],['Replica role',hosted?(partition?.leaderBrokerId===selection.replicaBrokerId?'Leader':partition?.leaderBrokerId?'Follower':'Unknown (leader not supplied)'):'No longer in reported replica set'],['Replica ISR',hosted&&partition?.inSyncReplicaBrokerIds!==null&&partition?.inSyncReplicaBrokerIds!==undefined?(partition.inSyncReplicaBrokerIds.includes(selection.replicaBrokerId)?'In ISR':'Outside ISR'):'Unknown']);}
 }else{
  const broker=cluster.brokers.find(broker=>broker.id===selection.name),partitions=hostedReplicas.map(replica=>replica.partition);
  title=broker?.name??selection.name;
  rows.push(['Broker ID',selection.name],['Rack',broker?.rack??'Not supplied'],['Availability zone',broker?.zone??'Not supplied'],['Hosted replicas',String(partitions.length)],['Leaders',String(partitions.filter(partition=>partition.leaderBrokerId===selection.name).length)]);
  const total=configuration.topology.topics.reduce((sum,topic)=>sum+topic.partitionCount,0),reported=Object.values(cluster.partitions).flat().length;
  if(reported<total)rows.push(['Placement coverage',`${reported} of ${total} partitions; counts cover known placements`]);
 }
 if(liveSnapshot)rows.push(['Observed',new Date(liveSnapshot.observedAt).toLocaleString()],['Sequence',String(liveSnapshot.sequence)]);
 return <section className="object-configuration cluster-inspector" aria-label="Cluster item inspector"><div className="scenario-heading"><h2>{title}</h2><button aria-label="Close cluster inspector" onClick={()=>onSelect(null)}>×</button></div><InspectorNavigation navigation={navigation}/><div className="scenario-content"><section className="object-values"><p className="scenario-help">{liveSnapshot?'Reported Kafka placement.':'Simulated example placement.'} Flag = leader; unflagged = follower; dim = outside ISR.</p><dl>{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'Empty set'}</dd></div>)}</dl></section>{selection.kind==='partition'&&<button onClick={()=>onSelect({kind:'topic',name:selection.name})}>Select whole topic</button>}{selection.kind==='broker'&&<div className="broker-replica-list" aria-label="Stored partition replicas">{hostedReplicas.map(({topic,partition})=><button key={`${topic}/${partition.partitionId}`} onClick={()=>onSelect({kind:'partition',name:topic,partitionId:partition.partitionId,replicaBrokerId:selection.name})}><span>{renderModel.topics[topic].name} / P{partition.partitionId}</span><small>{partition.leaderBrokerId===selection.name?'Leader':partition.leaderBrokerId?'Follower':'Role unknown'} · {partition.inSyncReplicaBrokerIds===null?'ISR unknown':partition.inSyncReplicaBrokerIds.includes(selection.name)?'In ISR':'Outside ISR'}</small></button>)}</div>}</div></section>;
}
