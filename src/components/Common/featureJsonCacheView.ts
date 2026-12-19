import {orderFeatureFields} from '@/configStudio/featureFieldOrder';
import type {MountedFeatureRecord} from '@/configStudio/types';
import {registeredRelationSnapshot,declarationsFor,formatDataPath,type FeatureRelationSnapshot,type RelationDiagnostic} from '@/configStudio/featureRelations';
import type {FeatureRecord} from '@/components/Rules/rendering/renderPrimitives';

export type FeatureJsonCacheContext={identity:string;read:()=>{text:string;hint:string}};
export type FeatureJsonPayload={title:string;jsonText:string;filename:string;cacheContext?:FeatureJsonCacheContext};
export function featureJsonCacheContext(feature:FeatureRecord):FeatureJsonCacheContext {
  const snapshot=registeredRelationSnapshot(feature)??registeredRelationSnapshot(feature.featureInfo);
  return {identity:feature.uid+'\0'+(snapshot?.identity??'unavailable'),read:()=>{
    if(!snapshot)throw Error('当前要素没有可用的继承缓存上下文。');
    if((registeredRelationSnapshot(feature)??registeredRelationSnapshot(feature.featureInfo))!==snapshot)throw Error('继承快照已变化，请重新打开当前要素JSON。');
    const result=materializeFeatureCache(snapshot,feature.featureInfo);
    const hint=result.diagnostics.length?'部分继承项无法展开：'+[...new Set(result.diagnostics.map(d=>d.path+'：'+d.message))].join('；'):result.expanded?'当前为继承缓存视图，仅供查看。':'当前要素没有可展开的继承项，以下为只读缓存视图。';
    return {text:JSON.stringify([result.value],null,2),hint};
  }};
}

/** UI-only read projection: reuses the active snapshot, without changing the
 * shared server validation kernel or creating another relation index. */
export function materializeFeatureCache(snapshot:FeatureRelationSnapshot,record:MountedFeatureRecord):{value:MountedFeatureRecord;diagnostics:RelationDiagnostic[];expanded:number}{
  if(!snapshot.records.includes(record))throw Error('当前要素不属于此继承快照。');
  const diagnostics:RelationDiagnostic[]=[],active=new Set<string>();let budget=50000,expanded=0;
  const walk=(value:unknown,source:MountedFeatureRecord,path:Array<string|number>,depth:number):unknown=>{
    if(--budget<0||depth>64)throw Error('继承缓存视图超过规模保护。');
    const wildcard=path.map((p,i)=>typeof p==='number'?'[*]':(i?'.':'')+p).join('');
    const declaration=declarationsFor(snapshot.config,source).find(d=>d.path===wildcard)?.target;
    if(typeof value==='string'&&value.trim()&&declaration?.fields.length){
      const field=formatDataPath(path),key=snapshot.records.indexOf(source)+'/'+field;
      if(active.has(key)){diagnostics.push({code:'cycle',sourceId:String(source.ID),path:field,targetId:value,message:'继承展开循环。'});return value;}
      const before=snapshot.diagnostics.length,projected=snapshot.read(source,field,'inherited');
      const issues=snapshot.diagnostics.slice(before);
      if(!issues.length&&projected===undefined)issues.push(...snapshot.diagnostics.filter(d=>d.sourceId===String(source.ID)&&(d.path===field||d.path.startsWith(field+'.'))));
      diagnostics.push(...issues);
      if(projected===undefined)return value;
      expanded++;active.add(key);try{return walk(projected,snapshot.originOf(projected as object)??source,[],depth+1);}finally{active.delete(key);}
    }
    if(Array.isArray(value))return value.map((item,index)=>walk(item,source,[...path,index],depth+1));
    if(value&&typeof value==='object'){
      const origin=snapshot.originOf(value);if(origin){source=origin;path=[];}
      const projected=Object.fromEntries(Object.entries(value).map(([key,child])=>[key,walk(child,source,[...path,key],depth+1)]));
      return origin||value===record ? orderFeatureFields(projected,snapshot.config,source) : projected;
    }
    return value;
  };
  return {value:walk(record,record,[],0) as MountedFeatureRecord,diagnostics,expanded};
}
