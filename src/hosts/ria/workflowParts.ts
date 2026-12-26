import {rawFieldValue} from '../../core/foundation/relations';
import {record} from '../../core/configuration/material';

export function requiredRailParts(station:boolean,group:boolean|undefined,platformKeys:string[],task?:string){
  if(station)return [...(group?['sta','pfb']:[]),...platformKeys];
  if(task==='running')return ['running'];
  return task==='display'?['dpl']:['dpl','down','up'];
}
export function invalidatedPart(key:string,changed:string,task:string|undefined,renamed:boolean){
  if(key===changed)return true;
  if(changed==='dpl'&&task==='unified')return key==='up'||key==='down';
  return changed==='sta'&&renamed&&(key==='pfb'||key.startsWith('plf-'));
}
export function appendPlatformRefs(old:unknown,path:string,ids:unknown[]){
  const rows:unknown[]=Array.isArray(old)?structuredClone(old):[];
  const seen=new Set(rows.map(row=>String(rawFieldValue(row,path))));
  for(const id of ids)if(!seen.has(String(id))){
    rows.push({[path]:id});
    seen.add(String(id));
  }
  return rows;
}
export function confirmedTrades(value:unknown){
  const valid=(items:unknown)=>Array.isArray(items)&&items.length>0&&items.every(i=>
    record(i)&&String(i.Name??'').trim()&&String(i.Count??'').trim());
  return Array.isArray(value)&&value.length>0&&value.every(g=>record(g)&&Number.isFinite(g.TradeNum)&&
    valid(g.OfferItems)&&valid(g.ReceiveItems));
}
