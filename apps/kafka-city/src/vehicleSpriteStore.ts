import {vehicleAtlas,type VehicleSpriteKind} from './vehicleAtlas';
import {articulatedAngles} from './IsoArticulatedSprite';
import {topicTheme} from './topicTheme';
import {sceneAssetBudgetBytes} from './sceneAssetBudget';
import type {Bounds,Sprite} from './canvasSprites';
import type {VehicleSpriteRequest} from './vehicleSpriteRequests';

const sheetBytes=90*articulatedAngles*140*4;
export function createVehicleSpriteStore(rasterize:(markup:string,bounds:Bounds)=>Promise<Sprite>,baseSprites:Sprite[]){
 const vehicles=new Map<string,Sprite>(),images=new Set(baseSprites.map(sprite=>sprite.image));
 const framesByPaint=new Map<string,Sprite[]>(),pending=new Map<string,{topics:Set<string>;work:Promise<void>}>();
 let assetBytes=[...images].reduce((total,image)=>total+image.width*image.height*4,0),reservedBytes=0,disposed=false,failure:Error|undefined;
 let sequence=Promise.resolve(),updated=()=>{};
 const register=(topic:string,kind:VehicleSpriteKind,frames:Sprite[])=>{
  for(const waiting of [false,true])for(let angle=0;angle<articulatedAngles;angle++)vehicles.set(`${topic}-${kind}-${angle}-${waiting}`,frames[Number(waiting)*articulatedAngles+angle]);
 };
 const request=({topic,kind}:VehicleSpriteRequest)=>{
  if(failure)throw failure;
  if(disposed)throw new Error('Vehicle sprite cache was disposed');
  const key=`${kind}/${topicTheme[topic].accent}`,cached=framesByPaint.get(key);
  if(cached){register(topic,kind,cached);return Promise.resolve();}
  const existing=pending.get(key);if(existing){existing.topics.add(topic);return existing.work;}
  if(assetBytes+reservedBytes+sheetBytes>sceneAssetBudgetBytes)throw new Error(`Cannot prepare ${kind} sprites for ${topic}: the 160 MiB scene asset budget would be exceeded. Reduce vehicle palette variety or scene detail.`);
  reservedBytes+=sheetBytes;
  const aliases=new Set([topic]);
  // Serialize new sheets: worker generation/decoding must not flood the UI.
  const work=sequence.then(async()=>{
   if(disposed)throw new Error('Vehicle sprite preparation was cancelled');
   const frames=await vehicleAtlas(topic,kind,rasterize);
   if(disposed)throw new Error('Vehicle sprite preparation was cancelled');
   const image=frames[0].image,additional=images.has(image)?0:image.width*image.height*4;
   if(assetBytes+reservedBytes-sheetBytes+additional>sceneAssetBudgetBytes)throw new Error('Prepared vehicle sprites exceed the 160 MiB scene asset budget');
   images.add(image);assetBytes+=additional;framesByPaint.set(key,frames);
   for(const alias of aliases)register(alias,kind,frames);
  }).finally(()=>{reservedBytes-=sheetBytes;pending.delete(key);});
  pending.set(key,{topics:aliases,work});sequence=work;
  // Failures are thrown by prepare(), or propagated by ensure() during startup.
  void work.then(()=>{if(!disposed)updated();},reason=>{if(!disposed){failure=reason instanceof Error?reason:new Error(String(reason));updated();}});
  return work;
 };
 return {
  vehicles,get assetBytes(){return assetBytes;},
  async ensure(requests:VehicleSpriteRequest[]){await Promise.all(requests.map(request));},
  prepare(requests:VehicleSpriteRequest[],onUpdate:()=>void){
   if(failure)throw failure;
   if(disposed)throw new Error('Vehicle sprite cache was disposed');
   updated=onUpdate;let ready=true;
   for(const item of requests)if(!vehicles.has(`${item.topic}-${item.kind}-0-false`)){
    request(item);if(!vehicles.has(`${item.topic}-${item.kind}-0-false`))ready=false;
   }
   return ready;
  },
  dispose(){disposed=true;updated=()=>{};vehicles.clear();framesByPaint.clear();images.clear();},
 };
}
