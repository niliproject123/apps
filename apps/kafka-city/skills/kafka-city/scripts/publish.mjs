import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {requireNode,protocolFile} from './runtime-paths.mjs';

async function main(){
 requireNode();const argumentsList=process.argv.slice(2);
 if(argumentsList.includes('--help')){console.log('node scripts/publish.mjs --url http://127.0.0.1:8787 --snapshot <actual-snapshot.json> [--token-file <access-token.txt>]\nToken may instead come from KAFKA_CITY_INGEST_TOKEN. Validates and uploads one actual snapshot; no synthetic data, automatic sequence changes or retries.');return;}
 let baseUrl,snapshotFile,tokenFile;
 for(let index=0;index<argumentsList.length;index++){
  const option=argumentsList[index],value=argumentsList[++index];if(!['--url','--snapshot','--token-file'].includes(option)||!value||value.startsWith('--'))throw new Error(`Invalid option ${option}. Use --help.`);
  if(option==='--url')baseUrl=value;else if(option==='--snapshot')snapshotFile=value;else tokenFile=value;
 }
 if(!baseUrl||!snapshotFile)throw new Error('--url and --snapshot are required. Use --help.');
 const url=new URL(baseUrl);if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw new Error('--url must be an HTTP(S) base URL without credentials, paths or query parameters.');
 if(tokenFile&&process.env.KAFKA_CITY_INGEST_TOKEN)throw new Error('Choose --token-file or KAFKA_CITY_INGEST_TOKEN, not both.');
 const token=tokenFile?(await readFile(tokenFile,'utf8')).trim():process.env.KAFKA_CITY_INGEST_TOKEN;
 if(!token||token.length<24)throw new Error('A valid token file or KAFKA_CITY_INGEST_TOKEN is required. Token values are never printed.');
 const {validateMapSnapshot}=await import(pathToFileURL(await protocolFile()).href),snapshot=validateMapSnapshot(JSON.parse(await readFile(snapshotFile,'utf8')));
 const payload=JSON.stringify(snapshot);if(Buffer.byteLength(payload)>1024*1024)throw new Error('Snapshot exceeds1MiB.');
 const response=await fetch(new URL('/api/v1/map',url),{method:'PUT',headers:{'content-type':'application/json',authorization:`Bearer ${token}`},body:payload,signal:AbortSignal.timeout(10000)});
 const result=await response.json();if(!response.ok)throw new Error(`Upload rejected: HTTP${response.status}: ${result.error??JSON.stringify(result)}`);
 if(result.accepted!==true||result.sequence!==snapshot.sequence)throw new Error('API response did not confirm the submitted sequence.');
 console.log(JSON.stringify(result,null,2));
}
main().catch(error=>{console.error(`Kafka City upload: ${error.message}`);process.exitCode=1;});
