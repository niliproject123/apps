import {topicRoadGeometry} from './roadMesh';
import {overpasses} from './terminalLayout';
import {bridgePoint,bridgeHeight,bridgeEnd} from './bridgeGeometry';
import {services,topics,type Topic,type Selection} from './model';
import {project} from './isometric';
import {highlightDirections} from './highlightDirections';
import {renderModel} from './scenarioRuntime';
import {drawPartitionLane} from './partitionLanes';
export function linked(topic:Topic,selected:Selection|null){return !selected||(selected.kind==='topic'||selected.kind==='partition')&&selected.name===topic||(selected.kind==='gate'||selected.kind==='terminal')&&selected.topic===topic||selected.kind==='service'&&[...services[selected.name].produces,...services[selected.name].consumes].includes(topic)||selected.kind==='broker'&&renderModel.cluster.partitions[topic]?.some(partition=>partition.replicaBrokerIds.includes(selected.name));}
export function drawHighlights(drawing:CanvasRenderingContext2D,selection:Selection,scale:number,visibleTopics=Object.keys(topics),subdued=false){
 if(selection.kind==='partition'){if(visibleTopics.includes(selection.name)){drawing.save();if(subdued)drawing.globalAlpha=.45;drawPartitionLane(drawing,selection.name,selection.partitionId,scale,!subdued,subdued?renderModel.themes[selection.name].accent:'#fff3b6');drawing.restore();}return;}
 drawing.strokeStyle=subdued?renderModel.themes[selection.name].accent:'#fff0a3';drawing.lineWidth=(subdued?2:3)/scale;drawing.globalAlpha=subdued?.4:.8;
 for(const topic of visibleTopics)if(linked(topic,selection))for(const curve of topicRoadGeometry(topic).curves){
 drawing.beginPath();curve.points.forEach(({u,v},index)=>{const point=project(u,v);if(index===0)drawing.moveTo(point.x,point.y);else drawing.lineTo(point.x,point.y);});drawing.stroke();
 }
 // Ground road meshes omit elevated spans; highlight their actual ramps and
 // deck explicitly so both bridge axes remain connected to the ground lines.
 for(const bridge of overpasses)if(visibleTopics.includes(bridge.topic)&&linked(bridge.topic,selection)){
  drawing.beginPath();
  [bridge.start,bridge.start+bridge.ramp,bridge.start+bridge.ramp+bridge.deck,bridgeEnd(bridge)].forEach((along,index)=>{const ground=bridgePoint(bridge,along),point=project(ground.u,ground.v,bridgeHeight(bridge,along));if(index===0)drawing.moveTo(point.x,point.y);else drawing.lineTo(point.x,point.y);});
  drawing.stroke();
 }

 if(subdued){drawing.globalAlpha=1;return;}
 drawing.globalAlpha=1;
 // Cap world-space size so direction markers shrink with distant roads.
 const arrowSizingScale=Math.max(.48,scale);
 drawing.lineWidth=2/arrowSizingScale;drawing.lineCap='round';drawing.lineJoin='round';
 for(const arrow of highlightDirections())if(visibleTopics.includes(arrow.topic)&&linked(arrow.topic,selection)){
  const forwardX=Math.cos(arrow.angle),forwardY=Math.sin(arrow.angle),length=7/arrowSizingScale,width=4/arrowSizingScale;
  drawing.beginPath();
  drawing.moveTo(arrow.x-forwardX*length-forwardY*width,arrow.y-forwardY*length+forwardX*width);
  drawing.lineTo(arrow.x+forwardX*length,arrow.y+forwardY*length);
  drawing.lineTo(arrow.x-forwardX*length+forwardY*width,arrow.y-forwardY*length-forwardX*width);
  drawing.stroke();
 }
}
