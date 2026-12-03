import type { RuleWorldDataset } from './sourceTypes';
export type WorldCacheProof={schemaVersion:'cairnmap.world-cache-integrity.v1';featureCount:number;featuresSha256:string};
async function digest(features:Record<string,unknown>[]):Promise<string>{
  const bytes=new TextEncoder().encode(JSON.stringify(features));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
/** Only called after verified chunk reads and the authoritative feature count. */
export async function worldCacheProof(features:Record<string,unknown>[],featureCount:number):Promise<WorldCacheProof>{
  if(features.length!==featureCount)throw Error('世界缓存要素数量不完整。');
  return {schemaVersion:'cairnmap.world-cache-integrity.v1',featureCount,featuresSha256:await digest(features)};
}
export async function verifyWorldCacheProof(dataset:RuleWorldDataset):Promise<boolean>{
  const proof=dataset.cacheProof;
  return Boolean(proof?.schemaVersion==='cairnmap.world-cache-integrity.v1'&&proof.featureCount===dataset.features.length
    &&await digest(dataset.features)===proof.featuresSha256);
}
