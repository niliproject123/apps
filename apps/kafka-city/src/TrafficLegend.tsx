import {VehiclePreview} from './VehiclePreview';
import type {VisualEncodingConfig,VehicleClass} from './scenarioTypes';
import {lowTrafficVehicles} from './scenarioEncoding';

export function TrafficLegend({visual}:{visual:VisualEncodingConfig}){
 const thresholds=visual.thresholds,number=(value:number)=>value.toLocaleString();
 const entries:{kind:VehicleClass;label:string;range:string;trailers?:number}[]=[
  {kind:'scooter',label:'Scooter · 1 msg',range:`>0–${number(Math.min(lowTrafficVehicles.scooter.maxRate,thresholds.car))}`},
  ...(thresholds.car>lowTrafficVehicles.scooter.maxRate?[{kind:'ebike' as const,label:'E-bike · 5 msgs',range:`>${number(lowTrafficVehicles.scooter.maxRate)}–${number(Math.min(lowTrafficVehicles.ebike.maxRate,thresholds.car))}`}]:[]),
  ...(thresholds.car>lowTrafficVehicles.ebike.maxRate?[{kind:'car' as const,label:'Car',range:`>${number(lowTrafficVehicles.ebike.maxRate)}–${number(thresholds.car)}`}]:[]),
  {kind:'van',label:'Van',range:`>${number(thresholds.car)}–${number(thresholds.van)}`},
  {kind:'truck',label:'Truck',range:`>${number(thresholds.van)}–${number(thresholds.truck)}`},
  {kind:'semi',label:'Semi',range:visual.maxTrailers>1?`>${number(thresholds.truck)}–${number(thresholds.semi)}`:`>${number(thresholds.truck)}`,trailers:1}
 ];
 if(visual.maxTrailers>1)entries.push({kind:'semi',label:'Multi-trailer',range:`>${number(thresholds.semi)}`,trailers:Math.min(3,visual.maxTrailers)});
 return <section className="traffic-legend" aria-label="Vehicle message ranges"><strong>Traffic <small>messages/s per partition</small></strong><div className="traffic-legend-items">{entries.map(entry=><div className="traffic-legend-item" key={entry.label} title={`${entry.label}: ${entry.range} messages per second per partition`}><VehiclePreview compact kind={entry.kind} trailers={entry.trailers} accent="#d78559"/><span>{entry.label}<small>{entry.range}</small></span></div>)}</div><span className="queue-key">Amber roof marker: waiting</span></section>;
}
