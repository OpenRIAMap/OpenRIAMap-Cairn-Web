import {equal, owns} from '#cairn/configuration';
import {ensure,json} from './evidence';

export type Side='A'|'B';
export type Selection={side:'A'}|{side:'B'}|{side:'manual';text:string};
export type Selections=Record<string,Selection|undefined>;
export type Cell={present:false}|{present:true;value:unknown};
export interface Change {
  id:string;group:string;field:string;
  kind:'field'|'geometry'|'picture'|'identity'|'object'|'classification'|'reference'|'task';
  a:Cell;b:Cell;base?:Cell;proposal?:Side;
  /** Missing proof can only result in exclusion. Never silently select a side. */
  excludeOnly?:string;
  /** Whole-object choices can discard differences outside the classification. */
  impact?:string;
  outlines?:{a:Cell;b:Cell};
  manual?:boolean;
  note?:string;
}
export const absent:Cell={present:false};
export const present=(value:unknown):Cell=>({present:true,value});
export function cell(row:object,key:string){
  return owns(row,key)?present((row as Record<string,unknown>)[key]):absent;
}
export const display=(c:Cell|undefined)=>!c?'无共同底稿':!c.present?'未提供':
  c.value===null?'null（空值）':c.value===''?'""（空字符串）':JSON.stringify(c.value);
export function change(group:string,field:string,kind:Change['kind'],a:Cell,b:Cell,base?:Cell,extra:Partial<Change>={}):Change{
  const proposal=equal(a,b)||base&&equal(base,b)?'A':base&&equal(base,a)?'B':undefined;
  const item:Change={id:JSON.stringify([group,kind,field]),group,field,kind,a,b,base,proposal,...extra};
  if(item.excludeOnly)delete item.proposal;
  return item;
}
export function choice(item:Change,selections:Selections):Selection|undefined{
  // Identity exclusions always need the user's own decision, including at apply time.
  if(item.excludeOnly)return selections[item.id]?.side==='A'?selections[item.id]:undefined;
  return selections[item.id]??(item.proposal?{side:item.proposal}:undefined);
}
export function picked(item:Change,selections:Selections):Cell{
  const selection=choice(item,selections);
  ensure(selection,'尚未处理 '+item.group+' / '+item.field);
  if(selection.side==='A')return item.a;
  ensure(!item.excludeOnly,item.excludeOnly??'缺少依据。');
  if(selection.side==='B')return item.b;
  ensure(item.manual,'此项只能选择整项。');
  const value=json(selection.text);
  const types=[item.a,item.b,item.base].filter(c=>c?.present&&c.value!=null).map(c=>c?.present&&typeof c.value);
  ensure(['string','number','boolean'].includes(typeof value)&&types.includes(typeof value),'请按原字段类型填写 JSON 值。');
  return present(value);
}
export function setCell(target:Record<string,unknown>,key:string,entry:Cell){
  ensure(!['__proto__','constructor','prototype'].includes(key),'保留名称。');
  if(!entry.present)delete target[key];
  else target[key]=structuredClone(entry.value);
}
export function scalar(c:Cell){
  return c.present&&['string','number','boolean'].includes(typeof c.value);
}
export function decisions(changes:Change[],selections:Selections){
  return changes.map(item=>({id:item.id,decision:choice(item,selections),value:picked(item,selections)}));
}
