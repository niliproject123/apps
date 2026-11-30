import {renderModel,clusterRevision,scenarioRevision} from './scenarioRuntime';
import {project} from './isometric';
import type {Broker,PartitionPlacement} from './scenarioTypes';
import type {Selection} from './model';
import {drawBrokerBuilding,drawReplicaModule,polygon} from './brokerGeometry';
type Replica={topic:string;placement:PartitionPlacement};
type Token={topic:string;partitionId:number;brokerId:string;x:number;y:number;leader:boolean;inSync:boolean|null;outline:{x:number;y:number}[]};
type Building={broker:Broker;u:number;v:number;storageDepth:number;image:HTMLCanvasElement;tokens:Token[];left:number;top:number};
type Group={name:string;u:number;v:number;width:number;depth:number};
type District={buildings:Building[];groups:Group[];center:{x:number;y:number};replicas:number;bytes:number};
let prepared:District|undefined,preparedKey='',source='';
export type BrokerHover={brokerId:string|null;enlargement:number};
const noHover:BrokerHover={brokerId:null,enlargement:1};
function magnification(building:Building,hover:BrokerHover){return {factor:hover.brokerId===building.broker.id?hover.enlargement:1,anchor:project(building.u+133,building.v+Math.min(180,building.storageDepth/2))};}
function buildingOrder(buildings:Building[],hover:BrokerHover){return buildings.slice().sort((a,b)=>Number(a.broker.id===hover.brokerId)-Number(b.broker.id===hover.brokerId)||a.u+a.v-b.u-b.v);}
function spriteDimensions(depth:number){return {width:Math.ceil((depth+360)*1.5),height:Math.ceil(((depth+300)/2+160)*1.5),left:-depth-46,top:-122};}
function inside(x:number,y:number,points:{x:number;y:number}[]){let result=false;for(let index=0,previous=points.length-1;index<points.length;previous=index++){const before=points[index],after=points[previous];if((before.y>y)!==(after.y>y)&&x<(after.x-before.x)*(y-before.y)/(after.y-before.y)+before.x)result=!result;}return result;}
function hosted(brokerId:string):Replica[]{return Object.entries(renderModel.cluster.partitions).flatMap(([topic,partitions])=>partitions.filter(partition=>partition.replicaBrokerIds.includes(brokerId)).map(placement=>({topic,placement})));}
function yardDepth(brokerId:string){return Math.max(240,150+Math.ceil(hosted(brokerId).length/5)*48);}
function relevant(topic:string,partitionId:number|null,brokerId:string,selection:Selection|null,visibleTopics:string[]){
 if(!visibleTopics.includes(topic))return false;
 if(!selection)return true;
 if(selection.kind==='broker')return selection.name===brokerId;
 if(selection.kind==='partition')return selection.name===topic&&selection.partitionId===partitionId;
 if(selection.kind==='topic')return selection.name===topic;
 if(selection.kind==='service')return [...renderModel.services[selection.name].produces,...renderModel.services[selection.name].consumes].includes(topic);
 return selection.topic===topic;
}
function prepareDistrict(selection:Selection|null,visibleTopics:string[]):District{
 const key=JSON.stringify([selection?.kind,selection?.name,selection?.kind==='partition'?selection.partitionId:null,selection?.kind==='terminal'||selection?.kind==='gate'?selection.topic:null,visibleTopics]);
 const currentSource=`${scenarioRevision}/${clusterRevision}`;
 if(prepared&&preparedKey===key&&source===currentSource)return prepared;
 for(const building of prepared?.buildings??[])building.image.width=building.image.height=0;
 const groups=new Map<string,Broker[]>();
 for(const broker of renderModel.cluster.brokers){const name=[broker.zone?`AZ ${broker.zone}`:'',broker.rack?`Rack ${broker.rack}`:''].filter(Boolean).join(' · ')||'Brokers';groups.set(name,[...(groups.get(name)??[]),broker]);}
 const spriteBytes=renderModel.cluster.brokers.reduce((sum,broker)=>{const size=spriteDimensions(yardDepth(broker.id));return sum+size.width*size.height*4;},0);
 if(spriteBytes>64*1024*1024)throw new Error('Broker District exceeds its 64 MiB sprite budget. Send a smaller, explicitly scoped broker/topic topology.');
 const ordered=[...groups].sort(([a],[b])=>a.localeCompare(b)),columns=Math.max(1,Math.ceil(Math.sqrt(ordered.length))),slots=ordered.map(([name,brokers])=>{const columns=Math.min(4,Math.ceil(Math.sqrt(brokers.length))),stride=Math.max(...brokers.map(broker=>yardDepth(broker.id)))+40;return {name,brokers,columns,stride,width:columns*300+26,depth:Math.ceil(brokers.length/columns)*stride+36+(columns-1)*36};});
 const columnWidth=Math.max(200,...slots.map(slot=>slot.width))+24,rowDepth=Math.max(260,...slots.map(slot=>slot.depth))+24,totalWidth=columns*columnWidth,totalDepth=Math.ceil(slots.length/columns)*rowDepth;
 // Reserve a separate northern infrastructure area instead of covering the
 // application campuses. Include road widths when choosing its boundary.
 const campuses=Object.values(renderModel.cityBuildings),terminals=renderModel.terminals,roadPoints=renderModel.cityRoutes.flatMap(route=>route.points.map(point=>({...point,v:point.v-route.lanes*11-40})));
 const minimumV=Math.min(...campuses.map(campus=>campus.v),...terminals.map(terminal=>terminal.v),...roadPoints.map(point=>point.v));
 const minimumU=Math.min(...campuses.map(campus=>campus.u)),maximumU=Math.max(...campuses.map(campus=>campus.u+campus.width));
 const origin={u:(minimumU+maximumU-totalWidth)/2,v:minimumV-totalDepth-120},center=project(origin.u+totalWidth/2,origin.v+totalDepth/2);
 const buildings:Building[]=[],districtGroups:Group[]=[];
 slots.forEach((slot,index)=>{
  const u=origin.u+(index%columns)*columnWidth,v=origin.v+Math.floor(index/columns)*rowDepth;
  districtGroups.push({name:slot.name,u,v,width:slot.width,depth:slot.depth});
  slot.brokers.slice().sort((a,b)=>a.id.localeCompare(b.id)).forEach((broker,index)=>{
   const buildingU=u+14+(index%slot.columns)*300,buildingV=v+28+Math.floor(index/slot.columns)*slot.stride+(index%slot.columns)*36,replicas=hosted(broker.id),storageDepth=yardDepth(broker.id);
   // Every cartridge is an actual reported/demo replica. Selection changes
   // prominence only, so copies never disappear into aggregate counters.
   const entries=replicas.slice().sort((a,b)=>a.topic.localeCompare(b.topic)||a.placement.partitionId-b.placement.partitionId);
   const {left,top,width,height}=spriteDimensions(storageDepth),image=document.createElement('canvas');image.width=width;image.height=height;const drawing=image.getContext('2d');if(!drawing)throw new Error('Broker sprite Canvas 2D is unavailable.');drawing.setTransform(1.5,0,0,1.5,-left*1.5,-top*1.5);drawBrokerBuilding(drawing,storageDepth);
   const tokens:Token[]=[];
   entries.forEach((entry,index)=>{
    const partition=entry.placement,tokenU=18+(index%5)*48,tokenV=138+Math.floor(index/5)*48,partitionId=partition.partitionId,leader=partition.leaderBrokerId===broker.id,inSync=partition.inSyncReplicaBrokerIds===null?null:partition.inSyncReplicaBrokerIds.includes(broker.id),focused=relevant(entry.topic,partitionId,broker.id,selection,visibleTopics);
    drawing.save();drawing.globalAlpha=focused?1:.22;drawReplicaModule(drawing,tokenU,tokenV,renderModel.themes[entry.topic].accent,leader,inSync,partitionId,!!selection&&focused);drawing.restore();
    const anchor=project(buildingU+tokenU+20,buildingV+tokenV+21,37),outline=[[0,0,35],[40,0,35],[40,0,10],[40,42,10],[0,42,10],[0,42,35]].map(([u,v,height])=>project(buildingU+tokenU+u,buildingV+tokenV+v,height));tokens.push({topic:entry.topic,partitionId,brokerId:broker.id,...anchor,leader,inSync,outline});
   });
   buildings.push({broker,u:buildingU,v:buildingV,storageDepth,image,tokens,left,top});
  });
 });
 const replicas=Object.values(renderModel.cluster.partitions).flat().reduce((sum,partition)=>sum+partition.replicaBrokerIds.length,0),bytes=buildings.reduce((sum,building)=>sum+building.image.width*building.image.height*4,0);
 prepared={buildings,groups:districtGroups,center,replicas,bytes};preparedKey=key;source=currentSource;return prepared;
}
export function drawBrokerDistrict(drawing:CanvasRenderingContext2D,selection:Selection|null,visibleTopics:string[],scale:number,visible:{x:number;y:number;width:number;height:number},hover:BrokerHover=noHover){
 const district=prepareDistrict(selection,visibleTopics);drawing.save();
 for(const group of district.groups){const {u,v,width,depth}=group;polygon(drawing,[[u-8,v-8],[u+width+8,v-8],[u+width+8,v+depth+8],[u-8,v+depth+8]].map(([u,v])=>project(u,v)),'#b8c69a');polygon(drawing,[[u,v],[u+width,v],[u+width,v+depth],[u,v+depth]].map(([u,v])=>project(u,v)),'#c7c9af','#8b9c88');polygon(drawing,[[u+4,v+6],[u+width-4,v+6],[u+width-4,v+21],[u+4,v+21]].map(([u,v])=>project(u,v)),'#e2d7b7');for(const corner of [[u+8,v+depth-12],[u+width-12,v+12]]){const point=project(corner[0],corner[1],7);drawing.fillStyle='#81a466';drawing.beginPath();drawing.ellipse(point.x,point.y,8,5,0,0,Math.PI*2);drawing.fill();}}
 for(const building of buildingOrder(district.buildings,hover)){
  const position=project(building.u,building.v),left=position.x+building.left,top=position.y+building.top,width=building.image.width/1.5,height=building.image.height/1.5;
  const {factor,anchor}=magnification(building,hover),drawLeft=anchor.x+(left-anchor.x)*factor,drawTop=anchor.y+(top-anchor.y)*factor;
  const onScreen=drawLeft+width*factor>=visible.x&&drawLeft<=visible.x+visible.width&&drawTop+height*factor>=visible.y&&drawTop<=visible.y+visible.height;
  drawing.save();drawing.translate(anchor.x,anchor.y);drawing.scale(factor,factor);drawing.translate(-anchor.x,-anchor.y);
  const active=!selection||selection.kind==='broker'&&selection.name===building.broker.id||building.tokens.some(token=>relevant(token.topic,token.partitionId,token.brokerId,selection,visibleTopics));
  if(onScreen){drawing.globalAlpha=active||hover.brokerId===building.broker.id?1:.4;drawing.drawImage(building.image,left,top,width,height);drawing.globalAlpha=1;}
  if(hover.brokerId===building.broker.id||selection?.kind==='broker'&&selection.name===building.broker.id){drawing.strokeStyle='#fff0a2';drawing.lineWidth=2/(scale*factor);drawing.beginPath();[[-14,-14],[280,-14],[280,building.storageDepth+14],[-14,building.storageDepth+14]].map(([u,v])=>project(building.u+u,building.v+v,1)).forEach((point,index)=>index?drawing.lineTo(point.x,point.y):drawing.moveTo(point.x,point.y));drawing.closePath();drawing.stroke();}
  if(scale>.24||hover.brokerId===building.broker.id||selection?.kind==='broker'&&selection.name===building.broker.id||selection?.kind==='partition'&&building.tokens.some(token=>token.partitionId===selection.partitionId&&token.topic===selection.name)){
   // Dedicated campus-edge anchor keeps the pole clear of server roof props.
   const anchor=project(building.u+3,building.v+120),top=project(building.u+3,building.v+120,156);drawing.strokeStyle='#727b74';drawing.lineWidth=1/scale;drawing.beginPath();drawing.moveTo(anchor.x,anchor.y);drawing.lineTo(top.x,top.y);drawing.stroke();
   drawing.font=`600 ${Math.min(28,12/scale)}px system-ui`;drawing.textAlign='center';const width=drawing.measureText(building.broker.name).width+14;drawing.fillStyle='#f5eed1';drawing.fillRect(top.x-width/2,top.y-16/scale,width,20/scale);drawing.fillStyle='#3b5155';drawing.fillText(building.broker.name,top.x,top.y-3/scale);
  }
  drawing.restore();
 }
 if(scale>.25)for(const group of district.groups){const label=project(group.u+group.width/2,group.v+group.depth,5);drawing.font=`600 ${11/scale}px system-ui`;drawing.textAlign='center';const width=drawing.measureText(group.name).width+10/scale;drawing.fillStyle='#e9e8cddd';drawing.fillRect(label.x-width/2,label.y-10/scale,width,16/scale);drawing.fillStyle='#425652';drawing.fillText(group.name,label.x,label.y+2/scale);}
 drawing.restore();return {replicas:district.replicas,connections:0,center:district.center,bytes:district.bytes};
}
export function pickBrokerDistrict(x:number,y:number,selection:Selection|null,visibleTopics:string[],hover:BrokerHover=noHover):Selection|null{
 const district=prepareDistrict(selection,visibleTopics);
 for(const building of buildingOrder(district.buildings,hover).reverse()){
  const {factor,anchor}=magnification(building,hover),localX=anchor.x+(x-anchor.x)/factor,localY=anchor.y+(y-anchor.y)/factor;
  for(const token of building.tokens.slice().reverse())if(visibleTopics.includes(token.topic)&&inside(localX,localY,token.outline))return {kind:'partition',name:token.topic,partitionId:token.partitionId,replicaBrokerId:token.brokerId};
  const outline=[[12,10,92],[164,10,92],[164,10,0],[164,116,0],[12,116,0],[12,116,92]].map(([u,v,height])=>project(building.u+u,building.v+v,height));
  const ground=[[-14,-14],[280,-14],[280,building.storageDepth+14],[-14,building.storageDepth+14]].map(([u,v])=>project(building.u+u,building.v+v));
  if(inside(localX,localY,outline)||inside(localX,localY,ground)||hover.brokerId===building.broker.id&&inside(x,y,ground))return {kind:'broker',name:building.broker.id};
 }
 return null;
}
export function brokerDistrictBounds(selection:Selection|null,visibleTopics:string[]){
 const district=prepareDistrict(selection,visibleTopics),points=district.groups.flatMap(group=>[[group.u,group.v],[group.u+group.width,group.v],[group.u,group.v+group.depth],[group.u+group.width,group.v+group.depth]].map(([u,v])=>project(u,v)));
 if(!points.length)throw new Error('Broker topology has not been supplied.');
 const x=Math.min(...points.map(point=>point.x)),y=Math.min(...points.map(point=>point.y))-200;
 return {x,y,width:Math.max(...points.map(point=>point.x))-x,height:Math.max(...points.map(point=>point.y))-y+30};
}
