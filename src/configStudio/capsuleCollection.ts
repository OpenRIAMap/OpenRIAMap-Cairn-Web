import type {CapsuleCollection,MountedFeatureRecord} from './types';
import type {CardFeatureLinkTarget} from '../components/Rules/cardrules/cardInteractions';
import {FeatureRelationSnapshot,parseFieldPath,rawFieldValue} from './featureRelations';
import {matchesClassificationRange} from './classificationScope';
import {rawClassification} from '../core/project/navigationDefinition';
import {validCssColor} from './cssColor';

export type CollectionCapsule={name:string;color:string;targetId?:string;linkTarget?:CardFeatureLinkTarget;group:string};
export type CapsuleGroups={kind:'capsuleGroups';groups:Array<{key:string;items:CollectionCapsule[]}>};
export function collectCapsules(record:MountedFeatureRecord,settings:CapsuleCollection,snapshot?:FeatureRelationSnapshot):CapsuleGroups {
  const capsules:CollectionCapsule[]=[];
  const read=(path:string)=>snapshot?snapshot.read(record,path,settings.sourceMode==='raw'?'raw':'inherited'):rawFieldValue(record,path);
  const concrete=(path:string,indices:number[])=>{
    const parts=parseFieldPath(path);let at=0;
    let result=parts.map((p,i)=>p==='*'?`[${indices[at++]}]`:typeof p==='number'?`[${p}]`:(i?'.':'')+p).join('');
    for(;at<indices.length;at++)result+=`[${indices[at]}]`;
    return result;
  };
  for(const [sourceIndex,source] of settings.sources.entries()) {
    const emit=(value:unknown,indices:number[],group:string)=>{
      const object=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:undefined;
      const origin=object?snapshot?.originOf(object):undefined;
      const p=concrete(source,indices);
      const get=(field:string)=>object&&rawFieldValue(object,field)!==undefined?rawFieldValue(object,field):settings.collection==='terminalTargets'?undefined:read(p+'.'+field);
      const rawName=object?get(settings.nameField):value;
      let name=rawName===undefined?'':String(rawName),color=object?get(settings.colorField):undefined;
      if(!name.trim()||typeof color!=='string'||!validCssColor(color)){
        if(settings.missing==='hide')return;
        if(!name.trim())name=settings.fallbackText??'';
        if(typeof color!=='string'||!validCssColor(color))color=settings.fallbackColor;
        if(!name.trim()||typeof color!=='string'||!validCssColor(color))return;
      }
      const target=origin??(object&&typeof object.ID==='string'&&object.Class?object as MountedFeatureRecord:undefined);
      const classification=target?rawClassification(target):undefined;
      capsules.push({name,color:color as string,group,...(settings.clickable&&target?{targetId:String(target.ID),linkTarget:{classCode:classification!.class,kind:classification!.kind,skind:classification!.skind,skind2:classification!.skind2,matchField:'ID',clickable:true}}:{})});
    };
    const walk=(value:unknown,indices:number[],group:string,declaredProjection=false)=>{
      if(Array.isArray(value)){value.forEach((row,index)=>walk(row,[...indices,index],indices.length?group+'/'+index:group,declaredProjection));return;}
      if(settings.collection==='terminalTargets') {
        if(!value||typeof value!=='object')return;
        const target=snapshot?.originOf(value)??(Object.prototype.hasOwnProperty.call(value,'Class')?value as MountedFeatureRecord:undefined);
        if(target&&settings.terminalScope&&matchesClassificationRange(settings.terminalScope,rawClassification(target))){emit(value,indices,group);return;}
        // Only declared projections are traversed; arbitrary JSON leaves are not targets.
        if(declaredProjection||snapshot?.originOf(value))for(const [key,child] of Object.entries(value))if(child&&typeof child==='object')walk(child,indices,group+'/'+key,true);
        return;
      }
      emit(value,indices,group);
    };
    walk(read(source),[],String(sourceIndex));
  }
  const retained=new Map<string,number>();
  capsules.forEach((item,index)=>{if(settings.deduplicate==='last'||!retained.has(item.name))retained.set(item.name,index);});
  const filtered=settings.deduplicate==='none'?capsules:capsules.filter((item,index)=>retained.get(item.name)===index);
  const groups:Array<{key:string;items:CollectionCapsule[]}>=[];
  for(const item of filtered){let group=groups[groups.length-1];if(!group||group.key!==item.group){group={key:item.group,items:[]};groups.push(group);}group.items.push(item);}
  return {kind:'capsuleGroups',groups};
}
