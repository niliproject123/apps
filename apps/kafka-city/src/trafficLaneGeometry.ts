import {pavedRoutePoints,type TrafficRoute} from './cityLayout';
import {curvedCenterline,offsetCurve,lanePath} from './laneGeometry';
import {pointAtBay,connectionLength,apronLength,drivewayLength} from './terminalConnection';
import {terminals,terminalById,type TerminalLayout} from './terminalLayout';
import type {GroundPoint} from './isometric';

function dockLane(terminal:TerminalLayout,road:GroundPoint,outward:boolean,partition:number,lanes:number){
 const side=terminal.wall==='side',reverse=side?!outward:outward,ordinal=reverse?lanes-1-partition:partition;
 const gate=terminal.topics.length>1
  ?Math.max(0,Math.min(terminal.instances-1,Math.round(((side?road.v-terminal.v:road.u-terminal.u)/(side?terminal.depth:terminal.width))*(terminal.instances+1)-1)))
  :Math.round(ordinal*(terminal.instances-1)/Math.max(1,lanes-1));
 const bay=side?{u:terminal.u+terminal.width,v:terminal.v+(gate+1)*terminal.depth/(terminal.instances+1)}:{u:terminal.u+(gate+1)*terminal.width/(terminal.instances+1),v:terminal.v+terminal.depth};
 const from=outward?bay:road,to=outward?road:bay;
 return Array.from({length:17},(_,index)=>{
  const along=index/16,transition=Math.max(0,Math.min(1,(along*connectionLength-(outward?apronLength:0))/drivewayLength)),across=transition*transition*(3-2*transition);
  return {u:from.u+(to.u-from.u)*(side?along:across),v:from.v+(to.v-from.v)*(side?across:along)};
 });
}

// One physical lane supplies traffic, trailer chains, picking and hover arrows.
export function trafficLanePaths(route:TrafficRoute){
 const origin=terminals.find(terminal=>terminal.producer&&terminal.topics.includes(route.topic)&&pointAtBay(terminal,route.points[0])),receiver=terminalById(route.terminal);
 const center=curvedCenterline(pavedRoutePoints(route),route.lanes*11+18);
 return Array.from({length:route.lanes},(_,partition)=>{
  let points=offsetCurve(center,(partition-(route.lanes-1)/2)*22);
  if(origin)points=[...dockLane(origin,points[0],true,partition,route.lanes).slice(0,-1),...points];
  if(!receiver.producer)points=[...points,...dockLane(receiver,points.at(-1)!,false,partition,route.lanes).slice(1)];
  return lanePath(points);
 });
}
