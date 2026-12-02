import {project} from './isometric';

export function IsoVehicleWheel({along,across,angle,radius=3.5}:{along:number;across:number;angle:number;radius?:number}){
 const cos=Math.cos(angle),sin=Math.sin(angle),side=across===0?(cos-sin>=0?1:-1):Math.sign(across);
 const center=(offset:number)=>project(along*cos-offset*sin,along*sin+offset*cos,radius);
 const outside=center(across+side*.7),inside=center(across-side*.7);
 const rim=Array.from({length:16},(_,index)=>{const phase=index*Math.PI/8;return {x:(cos-sin)*radius*Math.cos(phase),y:(cos+sin)*radius*Math.cos(phase)/2-radius*Math.sin(phase)};});
 const tread=rim.map((point,index)=>{
  const next=rim[(index+1)%rim.length],corners=[[point.x+inside.x,point.y+inside.y],[next.x+inside.x,next.y+inside.y],[next.x+outside.x,next.y+outside.y],[point.x+outside.x,point.y+outside.y]];
  const area=corners.reduce((sum,[x,y],index)=>{const next=corners[(index+1)%corners.length];return sum+x*next[1]-y*next[0];},0);
  if(area<0)corners.reverse();
  return `M${corners.map(([x,y])=>`${x},${y}`).join('L')}Z`;
 }).join(' ');
 return <g>
  <path d={tread} fill="#303b37"/>
  <g transform={`matrix(${cos-sin} ${(cos+sin)/2} 0 -1 ${outside.x} ${outside.y})`}>
   <circle r={radius} fill="#343e39"/><circle r={radius*.4} fill="#bdc6b9"/>
  </g>
 </g>;
}
