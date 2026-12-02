import {useEffect,useState,type SetStateAction} from 'react';
import type {Selection} from './model';
import type {ScenarioConfig} from './scenarioTypes';
export type InspectorNavigation={canBack:boolean;canForward:boolean;onBack:()=>void;onForward:()=>void};
type WorldView='application'|'cluster';
type Entry={selection:Selection;view:WorldView};
function identity(selection:Selection){
 if(selection.kind==='partition')return `partition/${selection.name}/${selection.partitionId}/${selection.replicaBrokerId??''}`;
 if(selection.kind==='terminal')return `terminal/${selection.id}`;
 if(selection.kind==='gate')return `gate/${selection.name}/${selection.topic}/${selection.producer}`;
 return `${selection.kind}/${selection.name}`;
}
function exists(selection:Selection,configuration:ScenarioConfig){
 const {topology}=configuration;
 if(selection.kind==='broker')return !!configuration.cluster?.brokers.some(broker=>broker.id===selection.name);
 if(selection.kind==='partition')return topology.topics.some(topic=>topic.id===selection.name&&selection.partitionId>=0&&selection.partitionId<topic.partitionCount);
 if(selection.kind==='topic')return topology.topics.some(topic=>topic.id===selection.name);
 if(selection.kind==='service')return topology.services.some(service=>service.id===selection.name);
 if(selection.kind==='terminal')return selection.producer?topology.producers.some(producer=>producer.id===selection.id):topology.consumerGroups.some(group=>group.id===selection.id);
 return topology.services.some(service=>service.id===selection.name)&&topology.topics.some(topic=>topic.id===selection.topic);
}
export function useInspectorHistory(configuration:ScenarioConfig,view:WorldView,onView:(view:WorldView)=>void){
 const [history,setHistory]=useState<{selected:Selection|null;entries:Entry[];position:number}>({selected:null,entries:[],position:-1});
 useEffect(()=>{setHistory(previous=>{
  const entries=previous.entries.filter(entry=>exists(entry.selection,configuration)),selected=previous.selected&&exists(previous.selected,configuration)?previous.selected:null;
  if(entries.length===previous.entries.length&&selected===previous.selected)return previous;
  return {selected,entries,position:previous.entries.slice(0,previous.position+1).filter(entry=>exists(entry.selection,configuration)).length-1};
 });},[configuration]);
 const select=(next:SetStateAction<Selection|null>)=>setHistory(previous=>{
  // Functional updates maintain live selections; only user visits add history.
  const selection=typeof next==='function'?next(previous.selected):next;
  if(!selection||typeof next==='function')return {...previous,selected:selection};
  const entry={selection,view},current=previous.entries[previous.position];
  if(current&&current.view===view&&identity(current.selection)===identity(selection)){const entries=previous.entries.slice();entries[previous.position]=entry;return {...previous,selected:selection,entries};}
  const entries=[...previous.entries.slice(0,previous.position+1),entry].slice(-80);
  return {selected:selection,entries,position:entries.length-1};
 });
 const travel=(direction:number)=>{
  const position=history.position+direction,entry=history.entries[position];
  if(!entry||!exists(entry.selection,configuration))return;
  onView(entry.view);setHistory({...history,position,selected:entry.selection});
 };
 const selected=history.selected&&exists(history.selected,configuration)?history.selected:null;
 return {selected,select,clear:()=>setHistory({selected:null,entries:[],position:-1}),navigation:{canBack:history.position>0,canForward:history.position<history.entries.length-1,onBack:()=>travel(-1),onForward:()=>travel(1)} satisfies InspectorNavigation};
}
