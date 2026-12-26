import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {CONTRACT_CAPABILITIES} from '../src/core/foundation/contract.ts';
const sourceFiles=(root,directory='src')=>fs.readdirSync(path.resolve(root,directory),{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?sourceFiles(root,directory+'/'+entry.name):/\.(?:tsx?|json)$/.test(entry.name)?[directory+'/'+entry.name]:[]);
export function runtimeCapabilityBytes(root=process.cwd()){
  const hash=crypto.createHash('sha256');for(const file of [...sourceFiles(root),'vite.config.ts','package-lock.json','scripts/runtime-capabilities-plugin.mjs'].sort())hash.update(file+'\0').update(fs.readFileSync(path.resolve(root,file),'utf8').replaceAll('\r\n','\n'));
  return Buffer.from(JSON.stringify({schemaVersion:'openriamap.web-runtime-capabilities.v1',configurationContracts:CONTRACT_CAPABILITIES.publication.filter(version=>version>=26),readerProtocol:'openriamap.formal-release-reader.v4',railwayModel:'rail-v2',implementationSha256:hash.digest('hex')},null,2)+'\n');
}
/** Published with the actual Web bundle; the temporary activation command pins
 * these bytes at the existing trusted deployment origin before switching. */
export function runtimeCapabilitiesPlugin(){return {name:'cairn-runtime-capabilities',configureServer(server){server.middlewares.use('/runtime-capabilities.json',(_request,response)=>{response.setHeader('content-type','application/json');response.setHeader('cache-control','no-store');response.end(runtimeCapabilityBytes());});},generateBundle(){this.emitFile({type:'asset',fileName:'runtime-capabilities.json',source:runtimeCapabilityBytes()});}};}
