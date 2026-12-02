import {project} from './isometric';
import {IsoRoundedBox} from './IsoRoundedBox';
import {tint} from './scenarioEncoding';
import {IsoVehicleWheel} from './IsoVehicleWheel';

export function IsoTwoWheeler({kind,angle,accent,waiting}:{kind:'ebike'|'scooter';angle:number;accent:string;waiting:boolean}){
 const cos=Math.cos(angle),sin=Math.sin(angle),point=(along:number,across:number,height:number)=>project(along*cos-across*sin,along*sin+across*cos,height);
 const line=(points:number[][])=>points.map(([along,height])=>{const p=point(along,0,height);return `${p.x},${p.y}`;}).join(' ');
 const body=(along:number,length:number,width:number,height:number,base:number,color:string)=><IsoRoundedBox u={along} v={-width/2} width={length} depth={width} height={height} base={base} angle={angle} radius={2} roof={color} front={tint(color,-.18)} side={tint(color,-.32)}/>;
 const standing=kind==='scooter',head=point(standing?-1:0,0,standing?27:21),shadow=point(2,2,0),gripLeft=point(7,-3,21),gripRight=point(7,3,21);
 return <g transform={standing?'scale(.78)':undefined}>
  <ellipse cx={shadow.x} cy={shadow.y} rx="13" ry="5" fill="#344a32" opacity=".22"/>
  {[-7,8].map(along=><IsoVehicleWheel key={along} along={along} across={0} angle={angle} radius={standing?2.2:3}/>)}
  {standing?<>{body(-8,15,4,2,3,accent)}{body(-6,9,1.5,1,5,'#b6c1b7')}</>:<><polyline points={line([[-7,3],[-2,11],[3,3],[-7,3]])} fill="none" stroke={accent} strokeWidth="2.5" strokeLinejoin="round"/>{body(-3,5,4,3,6,accent)}</>}
  <polyline points={line(standing?[[6,4],[8,4],[7,21]]:[[3,4],[8,4],[6,14],[3,14]])} fill="none" stroke={accent} strokeWidth={standing?2.2:2.8} strokeLinecap="round" strokeLinejoin="round"/>
  {standing?<><line x1={gripLeft.x} y1={gripLeft.y} x2={gripRight.x} y2={gripRight.y} stroke="#52635e" strokeWidth="2.5" strokeLinecap="round"/>{waiting&&body(-7,3,3,1,5,'#f4c04c')}</>:<>{body(-9,6,7,5,8,accent)}{body(-8,4,2,1,13,waiting?'#f4c04c':'#b6c1b7')}</>}
  <polyline points={line(standing?[[-1,17],[-2,10],[-3,6]]:[[-1,14],[-3,9],[2,5]])} fill="none" stroke="#6d7e7b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
  {standing&&<><polyline points={line([[1,17],[1,11],[2,6]])} fill="none" stroke="#82918b" strokeWidth="2.4" strokeLinecap="round"/>{body(-4,3,4,1,5,'#53645f')}{body(1,3,4,1,5,'#53645f')}</>}
  {body(standing?-3:-4,standing?4:5,standing?5:6,standing?8:6,standing?16:12,accent)}
  <polyline points={line(standing?[[0,22],[3,19],[7,21]]:[[0,16],[3,13],[6,14]])} fill="none" stroke="#c3cbbf" strokeWidth="2.4" strokeLinecap="round"/>
  <circle cx={head.x} cy={head.y} r="3.8" fill="#eee7d3"/><path d={`M${head.x-3.6} ${head.y} Q${head.x} ${head.y-6.8} ${head.x+3.6} ${head.y}`} fill={accent}/>
 </g>;
}
