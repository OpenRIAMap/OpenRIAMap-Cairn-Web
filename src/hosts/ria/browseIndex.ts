import type {Prepared} from './browseWire';

// No product references on business JSON. Only an unmodified world in source
// order may use its topology. Any temporary selection gets the native solver.
let byRecord=new WeakMap<object,Prepared>();
export function invalidateBrowse(){byRecord=new WeakMap<object,Prepared>()}
export function indexBrowse(product:Prepared){
 for(const row of product.rows)byRecord.set(row,product);
}
export function preparedRows(rows:readonly unknown[]){
 const p=byRecord.get(rows[0] as object);
 return p&&p.rows.length===rows.length&&rows.every((r,i)=>p.rows[i]===r)?p:undefined;
}
export function preparedHint(row:object){
 const p=byRecord.get(row);return p?.hints.get(String((row as {ID:unknown}).ID));
}
export function preparedSearch(row:object){
 const p=byRecord.get(row);return p?.search.get(String((row as {ID:unknown}).ID));
}
