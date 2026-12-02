import type { OfflineSnapshot } from './snapshotStore';
let snapshot:OfflineSnapshot|undefined;
let symbolsValid=false;
const symbols=new Map<string,string>();
export function activateOfflineSnapshot(value:OfflineSnapshot):void{
  snapshot=value;symbols.clear();for(const row of value.symbols)symbols.set(row.key,row.sha256);symbolsValid=true;
}
export const getOfflineSnapshot=()=>snapshot;
export const offlineSymbolHash=(key:string)=>symbols.get(key);
export const verifiedOfflineSymbol=(key:string)=>symbolsValid&&symbols.has(key);
export function invalidateOfflineSymbols():void{symbolsValid=false;}

export const offlineWorld=(id:string)=>snapshot?.worlds.find(row=>row.worldId===id);
