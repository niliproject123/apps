import {access} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const skillDirectory=fileURLToPath(new URL('../',import.meta.url));
export const repositoryDirectory=resolve(skillDirectory,'../..');
export async function requiredFile(path,message){try{await access(path);}catch(error){throw new Error(`${message}: ${path}. ${error.message}`);}return path;}
export function requireNode(){const [major,minor]=process.versions.node.split('.').map(Number);if(major<20||major===20&&minor<19)throw new Error('Kafka City requires Node.js 20.19 or newer.');}
export async function runtimeCommands(mode,port,dataDirectory){
 if(mode==='dev'){
  if(port!==8787)throw new Error('Development mode uses API 8787 and Vite 5173; use standalone mode for a custom port.');
  await requiredFile(resolve(repositoryDirectory,'package.json'),'Development mode requires the source checkout');
  const api=await requiredFile(resolve(repositoryDirectory,'server/start.mjs'),'Missing source API');
  const vite=await requiredFile(resolve(repositoryDirectory,'node_modules/vite/bin/vite.js'),'Missing dependencies; run npm ci in the source checkout and report installation errors');
  return {directory:repositoryDirectory,mapUrl:'http://localhost:5173/?live=1',ports:[8787,5173],commands:[{name:'api',file:api,args:[]},{name:'vite',file:vite,args:['--host','127.0.0.1','--port','5173','--strictPort']}]};
 }
 let file,appDirectory,directory;
 try{await access(resolve(skillDirectory,'bundle-manifest.json'));directory=skillDirectory;file=resolve(skillDirectory,'scripts/run.mjs');appDirectory=resolve(skillDirectory,'assets/app/dist');}
 catch(error){if(error.code!=='ENOENT')throw error;directory=repositoryDirectory;file=resolve(directory,'server/product.mjs');appDirectory=resolve(directory,'dist');}
 await requiredFile(file,'Missing Kafka City runtime; extract the complete bundle or use its source checkout');
 await requiredFile(resolve(appDirectory,'index.html'),'Missing built map; in a source checkout run npm run build and report errors');
 return {directory,mapUrl:`http://localhost:${port}/?live=1`,ports:[port],commands:[{name:'product',file,args:['--port',String(port),'--data',dataDirectory]}]};
}
export async function protocolFile(){
 const bundled=resolve(skillDirectory,'assets/app/shared/mapProtocol.mjs');
 try{await access(resolve(skillDirectory,'bundle-manifest.json'));return requiredFile(bundled,'Missing bundled API validator');}
 catch(error){if(error.code!=='ENOENT')throw error;return requiredFile(resolve(repositoryDirectory,'shared/mapProtocol.mjs'),'Missing source API validator');}
}
