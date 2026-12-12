import {resolveNodeFieldSettings} from './nodeFieldSettings';
import type {ConfigPackageV3, FieldDefinition, InheritanceTarget, MountedFeatureRecord, ValueSchema} from './types';
import {resolveEffectiveFields} from './runtime';
import {matchesClassificationRange, scopeRows, type ClassificationRange} from './classificationScope';
import {rawClassification} from '../core/project/navigationDefinition';

export type DataPath = Array<string | number>;
export type RelationDiagnostic = {code: 'missing'|'ambiguous'|'cycle'|'invalid'|'budget'; sourceId: string; path: string; targetId?: string; message: string};
export type ReferenceSlot = {source: MountedFeatureRecord; path: DataPath; declaration: InheritanceTarget; value: string};
type Declaration = {path: string; target: InheritanceTarget};
const mainRoleTargets=new WeakSet<InheritanceTarget>();
const unsafe=new Set(['__proto__','prototype','constructor']);
export function parseFieldPath(path:string):Array<string|number|'*'> {
  if(!path || path.length>1024)throw Error('字段路径为空或过长。');
  const parts=path.replace(/\[(\*|\d+)\]/g,'.$1').split('.');
  if(parts.some(p=>!p||unsafe.has(p)||p!=='*'&&!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(p)&&!/^\d+$/.test(p)))throw Error('字段路径不安全或格式无效：'+path);
  return parts.map(p=>/^\d+$/.test(p)?Number(p):p);
}
export const formatDataPath=(parts:DataPath)=>parts.map((p,i)=>typeof p==='number'?`[${p}]`:(i?'.':'')+p).join('');
const wildcardPath=(parts:DataPath)=>parts.map((p,i)=>typeof p==='number'?'[*]':(i?'.':'')+p).join('');
export function rawFieldValue(record:unknown,path:string):unknown {
  const tokens=parseFieldPath(path);
  const walk=(value:unknown,at:number):unknown=>{
    if(at===tokens.length)return value;
    const token=tokens[at];
    if(token==='*')return Array.isArray(value)?value.map(v=>walk(v,at+1)):undefined;
    return value&&typeof value==='object'?walk((value as Record<string|number,unknown>)[token],at+1):undefined;
  };
  return walk(record,0);
}
export function setRawFieldValue(record:Record<string,unknown>,path:DataPath,value:unknown):void {
  if(!path.length||path.some(p=>typeof p==='string'&&unsafe.has(p)))throw Error('无效补丁路径。');
  let node:any=record;
  for(let i=0;i<path.length-1;i++) {
    const key=path[i];
    if(!node||typeof node!=='object'||!Object.prototype.hasOwnProperty.call(node,key))throw Error('引用补丁路径已经改变。');
    node=node[key];
  }
  node[path[path.length-1]]=value;
}

export function schemaReferenceDeclarations(schema:ValueSchema|undefined,path:string):Declaration[] {
  if(!schema)return [];
  return [ ...(schema.inheritanceTarget?[{path,target:schema.inheritanceTarget}]:[]),
    ...Object.entries(schema.properties??{}).flatMap(([key,child])=>schemaReferenceDeclarations(child,path+'.'+key)),
    ...(schema.items?schemaReferenceDeclarations(schema.items,path+'[*]'):[]),
    ...(schema.anyOf??[]).flatMap(child=>schemaReferenceDeclarations(child,path)) ];
}
export function fieldReferenceDeclarations(field:FieldDefinition):Declaration[] {
  const path=field.key+(field.cardinality==='multiple'?'[*]':'');
  const target=field.inheritanceTarget??(field.reference?{targetScope:{rows:[{id:'reference',condition:'include' as const,path:{class:field.reference.classCode}}]},matchField:field.reference.matchField,displayField:field.reference.displayField,fields:[]}:undefined);
  return [...(target?[{path,target}]:[]),...schemaReferenceDeclarations(field.valueSchema,field.key)];
}
const plans=new WeakMap<ConfigPackageV3,Map<string,Declaration[]>>();
export const relationMetrics={compiledPlans:0,snapshots:0,reads:0,cacheHits:0};
export function declarationsFor(config:ConfigPackageV3,record:MountedFeatureRecord):Declaration[] {
  let cache=plans.get(config);if(!cache){cache=new Map();plans.set(config,cache);relationMetrics.compiledPlans++;}
  const path=rawClassification(record),key=[path.class,path.kind,path.skind,path.skind2].join('/');
  let rows=cache.get(key);
  if(!rows){rows=resolveEffectiveFields(config,path).flatMap(fieldReferenceDeclarations);cache.set(key,rows);}
  return rows;
}
export function normalizedRecordWorld(config:ConfigPackageV3,record:MountedFeatureRecord,hint=''):string {
  const raw=String(record.World??hint);
  return config.application?.worlds.find(w=>[w.id,w.prefix,String(w.numericCode),w.label.zh,w.label.en].includes(raw))?.id??raw;
}
function slotsAt(record:MountedFeatureRecord,declaration:Declaration):ReferenceSlot[] {
  const out:ReferenceSlot[]=[];const tokens=parseFieldPath(declaration.path);
  const visit=(value:any,at:number,path:DataPath)=>{
    if(at===tokens.length){if(typeof value==='string'&&value.trim())out.push({source:record,path,declaration:declaration.target,value});return;}
    const token=tokens[at];
    if(token==='*'){if(Array.isArray(value))value.forEach((row,index)=>visit(row,at+1,[...path,index]));}
    else if(value&&typeof value==='object'&&Object.prototype.hasOwnProperty.call(value,token))visit(value[token],at+1,[...path,token]);
  };
  visit(record,0,[]);return out;
}

/** Legacy adapters describe exact ID slots only; no JSON substring matching. */
function businessSlots(config:ConfigPackageV3,record:MountedFeatureRecord):ReferenceSlot[] {
  const shared=config.application?.preferences.railwayRoles?.selectors;
  const nav=config.application?.navigation;
  const path=rawClassification(record),out:ReferenceSlot[]=[];
  const range=(scope:ClassificationRange|undefined)=>!!scope&&matchesClassificationRange(scope,path);
  const add=(field:string,target:ClassificationRange|undefined,keys=['ID'])=>{
    if(!target)return;
    const declaration={targetScope:{rows:scopeRows(target)},matchField:'ID',fields:[]} satisfies InheritanceTarget;
    const v=record[field];
    if(typeof v==='string'&&v.trim())out.push({source:record,path:[field],value:v,declaration});
    else if(Array.isArray(v))v.forEach((row,index)=>{
      if(typeof row==='string'&&row.trim())out.push({source:record,path:[field,index],value:row,declaration});
      else if(Array.isArray(row)&&typeof row[0]==='string')out.push({source:record,path:[field,index,0],value:row[0],declaration});
      else if(row&&typeof row==='object'){const k=keys.find(k=>typeof row[k]==='string');if(k)out.push({source:record,path:[field,index,k],value:row[k],declaration});}
    });
  };
  if(shared){
    const model=config.application?.preferences.railwayRoles?.model;
    if(model?.version==='rail-v2') {
      const bind=(field:string,target:ClassificationRange|undefined,matchField:string,rowId?:string)=>{
        if(!target)return;
        const targetSpec={targetScope:{rows:scopeRows(target)},matchField,fields:[]};
        const declaredPath=field+(rowId?'[*].'+rowId:'');
        out.push(...slotsAt(record,{path:declaredPath,target:targetSpec}));
      };
      if(range(shared.platforms)){bind(model.fields.platforms.lines,shared.lines,model.fields.lines.id,model.fields.platforms.lineId);bind(model.fields.platforms.stationAreaId,shared.stationAreas,model.fields.stationAreas.id);}
      if(range(shared.stations))bind(model.fields.stations.platforms,shared.platforms,model.fields.platforms.id,model.fields.stations.platformId);
      if(range(shared.platformFootprints))bind(model.fields.platformFootprints.stationAreaId,shared.stationAreas,model.fields.stationAreas.id);
      if(range(shared.stationAreas))bind(model.fields.stationAreas.displayLineId,shared.displayLines,model.fields.displayLines.id);
      if(range(shared.turnouts)){bind(model.fields.turnouts.lines,shared.lines,model.fields.lines.id,model.fields.turnouts.lineId);bind(model.fields.turnouts.defaultLine,shared.lines,model.fields.lines.id);}
    }else {
      if(range(shared.platforms))for(const key of ['lines','Lines','LINES','LINEs'])add(key,shared.lines);
      if(range(shared.stationAreas)){for(const key of ['platforms','Platforms','PLFS','PLFs'])add(key,shared.platforms);for(const key of ['STBuilding','StBuilding','stBuilding','stationBuilding','stationBuildingId'])add(key,shared.stations);}
      if(range(shared.stations))for(const key of ['Stations','stations','stationsgroup','stationsGroup','StationsGroup','Stationsgroup'])add(key,shared.stationAreas);
    }
  }
  const structure=resolveNodeFieldSettings(config,path).value.structure;
  if(structure?.enabled&&structure.role==='member'&&structure.hostField){const declaration:InheritanceTarget={targetScope:{rows:[...new Set(config.nodes.map(node=>node.path.class))].map(classCode=>({id:'structure-main-'+classCode,condition:'include' as const,path:{class:classCode}}))},matchField:'ID',fields:[]};mainRoleTargets.add(declaration);out.push(...slotsAt(record,{path:structure.hostField,target:declaration}));}
  if(nav&&range(nav.road.selectors.roads))for(const key of ['ConnectL','connectL','Blacklist','blacklist'])add(key,nav.road.selectors.roads,['tgt','Tgt','ID','id']);
  return out;
}

export class FeatureRelationSnapshot {
  readonly slots:ReferenceSlot[]=[];
  readonly diagnostics:RelationDiagnostic[]=[];
  readonly reverse=new Map<string,ReferenceSlot[]>();
  private readonly indexes=new Map<string,Map<string,MountedFeatureRecord[]>>();
  private readonly declarations=new WeakMap<MountedFeatureRecord,Map<string,InheritanceTarget>>();
  private readonly ordinal=new WeakMap<MountedFeatureRecord,number>();
  private readonly reads=new Map<string,{value:unknown;diagnostics:RelationDiagnostic[]}>();
  private readonly origins=new WeakMap<object,MountedFeatureRecord>();
  originOf(value:object){return this.origins.get(value);}
  constructor(readonly config:ConfigPackageV3,readonly records:readonly MountedFeatureRecord[],readonly identity:string,readonly worldHint='') {
    relationMetrics.snapshots++;
    records.forEach((record,index)=>{
      this.ordinal.set(record,index);
      const declarations=declarationsFor(config,record);
      this.declarations.set(record,new Map(declarations.map(d=>[d.path,d.target])));
      const exact=new Map<string,ReferenceSlot>();
      for(const slot of [...businessSlots(config,record),...declarations.flatMap(d=>slotsAt(record,d))])exact.set(formatDataPath(slot.path),slot);
      for(const slot of exact.values()){
        this.slots.push(slot);
        const key=this.key(record,slot.value,slot.declaration.matchField);
        const previous=this.reverse.get(key)??[];previous.push(slot);this.reverse.set(key,previous);
      }
    });
  }
  private key(record:MountedFeatureRecord,value:string,field='ID'){return normalizedRecordWorld(this.config,record,this.worldHint)+'\0'+field+'\0'+value;}
  private index(field:string) {
    let index=this.indexes.get(field);
    if(!index){index=new Map();for(const record of this.records){const value=rawFieldValue(record,field);if(typeof value!=='string'&&typeof value!=='number')continue;const key=this.key(record,String(value),field),rows=index.get(key)??[];rows.push(record);index.set(key,rows);}this.indexes.set(field,index);}
    return index;
  }
  targets(source:MountedFeatureRecord,value:string,declaration:InheritanceTarget) {
    return (this.index(declaration.matchField).get(this.key(source,value,declaration.matchField))??[]).filter(r=>matchesClassificationRange(declaration.targetScope,rawClassification(r))&&(!mainRoleTargets.has(declaration)||(()=>{const role=resolveNodeFieldSettings(this.config,rawClassification(r)).value.structure;return role?.enabled&&role.role==='main';})())&&(!declaration.excludeSelf||this.key(source,String(source.ID))!==this.key(r,String(r.ID))));
  }
  incoming(target:MountedFeatureRecord):ReferenceSlot[] {
    return this.slots.filter(slot=>this.targets(slot.source,slot.value,slot.declaration).includes(target));
  }
  validate(missing:'warning'|'error'='error') {
    const issues:Array<RelationDiagnostic&{severity:'warning'|'error'}>=[];
    for(const slot of this.slots){const candidates=this.targets(slot.source,slot.value,slot.declaration);if(candidates.length!==1)issues.push({severity:!candidates.length?missing:'error',code:!candidates.length?'missing':'ambiguous',sourceId:String(slot.source.ID),path:formatDataPath(slot.path),targetId:slot.value,message:!candidates.length?'引用目标不存在。':'引用目标不唯一。'});}
    for(const record of this.records)for(const d of declarationsFor(this.config,record))if(d.target.fields.length)this.read(record,d.path,'inherited');
    for(const d of this.diagnostics)if(['cycle','budget','invalid'].includes(d.code))issues.push({...d,severity:'error'});
    return issues;
  }
  read(record:MountedFeatureRecord,path:string,mode:'raw'|'inherited'|'auto'='inherited'):unknown {
    if(mode==='raw')return rawFieldValue(record,path);
    const cacheKey=this.ordinal.get(record)+'\0'+mode+'\0'+path;
    if(this.reads.has(cacheKey)){relationMetrics.cacheHits++;return this.reads.get(cacheKey)!.value;}
    relationMetrics.reads++;
    const diagnostics:RelationDiagnostic[]=[],stack:string[]=[];let budget=50000;
    const issue=(source:MountedFeatureRecord,p:string,code:RelationDiagnostic['code'],targetId?:string)=>{
      diagnostics.push({sourceId:String(source.ID??''),path:p,code,targetId,message:code==='cycle'?'继承展开循环：'+stack.join(' → '):code==='budget'?'继承解析超过规模保护，未生成不完整的成功结果。':code==='missing'?'继承目标不存在。':code==='ambiguous'?'继承目标不唯一。':'读取了未声明的继承字段。'});
    };
    const read=(source:MountedFeatureRecord,tokens:Array<string|number|'*'>):unknown=>{
      const visit=(value:any,at:number,prefix:DataPath):unknown=>{
        if(--budget<0){issue(source,formatDataPath(prefix),'budget');return undefined;}
        const spec=this.declarations.get(source)?.get(wildcardPath(prefix));
        if(spec&&typeof value==='string'&&value.trim()&&(at<tokens.length||mode==='inherited'&&spec.fields.length)){
          const p=formatDataPath(prefix),key=this.ordinal.get(source)+'/'+p;
          if(stack.includes(key)){issue(source,p,'cycle',value);return undefined;}
          const targets=this.targets(source,value,spec);
          if(targets.length!==1){issue(source,p,targets.length?'ambiguous':'missing',value);return undefined;}
          const remaining=tokens.slice(at),remainingPath=remaining.map((v,i)=>v==='*'?'[*]':typeof v==='number'?`[${v}]`:(i?'.':'')+v).join('');
          stack.push(key);
          try {
            if(remaining.length){
              if(!spec.fields.some(f=>f===remainingPath||f.startsWith(remainingPath+'.')||f.startsWith(remainingPath+'[*]')||remainingPath.startsWith(f+'.')||remainingPath.startsWith(f+'['))){issue(source,p+'.'+remainingPath,'invalid',value);return undefined;}
              if(spec.fields.some(f=>f===remainingPath||remainingPath.startsWith(f+'.')||remainingPath.startsWith(f+'[')))return read(targets[0],remaining);
              const restricted:Record<string,unknown>={};
              for(const selected of spec.fields.filter(f=>f.startsWith(remainingPath+'.')||f.startsWith(remainingPath+'[*]')))assignProjection(restricted,parseFieldPath(selected),read(targets[0],parseFieldPath(selected)));
              return rawFieldValue(restricted,remainingPath);
            }
            const projected:Record<string,unknown>={};
            for(const field of spec.fields){const parts=parseFieldPath(field);const child=read(targets[0],parts);assignProjection(projected,parts,child);}
            this.origins.set(projected,targets[0]);
            return projected;
          }finally{stack.pop();}
        }
        if(at===tokens.length)return value;
        const token=tokens[at];
        if(token==='*')return Array.isArray(value)?value.map((v,i)=>visit(v,at+1,[...prefix,i])):undefined;
        return value&&typeof value==='object'&&Object.prototype.hasOwnProperty.call(value,token)?visit(value[token],at+1,[...prefix,token]):undefined;
      };
      return visit(source,0,[]);
    };
    let value=read(record,parseFieldPath(path));
    if(diagnostics.some(d=>['cycle','invalid','budget'].includes(d.code)))value=undefined;
    this.diagnostics.push(...diagnostics);this.reads.set(cacheKey,{value,diagnostics});return value;
  }
}

function assignProjection(target:Record<string,unknown>,parts:Array<string|number|'*'>,value:unknown) {
  const first=parts[0];if(typeof first!=='string'||first==='*')return;
  if(parts.length===1){target[first]=value;return;}
  if(parts[1]==='*') {
    if(!Array.isArray(value))return;
    const list=Array.isArray(target[first])?target[first] as unknown[]:[];
    value.forEach((v,i)=>{if(parts.length===2)list[i]=v;else{const row=list[i]&&typeof list[i]==='object'?list[i] as Record<string,unknown>:{};assignProjection(row,parts.slice(2),v);list[i]=row;}});target[first]=list;
  }else{const child=target[first]&&typeof target[first]==='object'?target[first] as Record<string,unknown>:{};assignProjection(child,parts.slice(1),value);target[first]=child;}
}

const snapshots=new WeakMap<ConfigPackageV3,Map<string,FeatureRelationSnapshot>>();
const rawIdentities=new WeakMap<object,number>();let rawIdentitySequence=0;
export function snapshotForRecords(config:ConfigPackageV3,records:readonly MountedFeatureRecord[],worldHint='') {
  const identity=records.map(record=>{let n=rawIdentities.get(record);if(n===undefined){n=++rawIdentitySequence;rawIdentities.set(record,n);}return n;}).join(',');
  return relationSnapshot(config,records,identity,worldHint);
}
export function relationSnapshot(config:ConfigPackageV3,records:readonly MountedFeatureRecord[],identity:string,worldHint='') {
  let cache=snapshots.get(config);if(!cache){cache=new Map();snapshots.set(config,cache);}
  const key=worldHint+'\0'+identity;
  let snapshot=cache.get(key);if(!snapshot){snapshot=new FeatureRelationSnapshot(config,records,identity,worldHint);cache.set(key,snapshot);while(cache.size>4)cache.delete(cache.keys().next().value!);}
  return snapshot;
}

export function inheritedFieldDefinitions(config:ConfigPackageV3,fields:FieldDefinition[]):FieldDefinition[] {
  const out:FieldDefinition[]=[];
  for(const field of fields)for(const d of fieldReferenceDeclarations(field))for(const projected of d.target.fields) {
    const key=d.path+'.'+projected;
    // Projected selection entries are never stored field declarations.
    const inferred=inferProjectedType(config,d.target.targetScope,projected);
    out.push({...field,fieldId:field.fieldId+'::'+key,key,type:inferred??'json',cardinality:key.includes('[*]')?'multiple':'single',input:'text',required:false,reference:undefined,inheritanceTarget:undefined,valueSchema:undefined,format:'plain',labels:{zh:field.labels.zh+' → '+projected,en:field.labels.en+' → '+projected},description:{zh:'只读继承路径，来自 '+d.path,en:'Read-only inherited field'}});
  }
  return out;
}

function inferProjectedType(config:ConfigPackageV3,scope:ClassificationRange,path:string,depth=0):FieldDefinition['type']|undefined {
  if(depth>16)return undefined;
  const types=new Set<FieldDefinition['type']>();
  for(const node of config.nodes.filter(n=>matchesClassificationRange(scope,n.path))) {
    const fields=resolveEffectiveFields(config,node.path);
    const root=fields.filter(f=>path===f.key||path.startsWith(f.key+'.')||path.startsWith(f.key+'[')).sort((a,b)=>b.key.length-a.key.length)[0];
    if(!root){if(['ID','Name','World','Class','Kind','SKind','SKind2'].includes(path))types.add('string');continue;}
    let rest=path.slice(root.key.length).replace(/^\./,'');
    if(root.inheritanceTarget&&rest){const found=inferProjectedType(config,root.inheritanceTarget.targetScope,rest,depth+1);if(found)types.add(found);continue;}
    if(!rest){types.add(root.type==='nested'?'json':root.type==='reference'?'string':root.type);continue;}
    let schema=root.valueSchema;const tokens=rest.startsWith('[')?parseFieldPath('root'+rest).slice(1):parseFieldPath(rest);
    for(let i=0;schema&&i<tokens.length;i++) {
      if(schema.inheritanceTarget){const p=tokens.slice(i).map((t,j)=>t==='*'?'[*]':typeof t==='number'?`[${t}]`:(j?'.':'')+t).join('');const found=inferProjectedType(config,schema.inheritanceTarget.targetScope,p,depth+1);if(found)types.add(found);schema=undefined;break;}
      const token=tokens[i];schema=token==='*'||typeof token==='number'?schema.items:schema.properties?.[token];
    }
    if(schema)types.add(schema.inheritanceTarget||schema.type==='array'||schema.type==='object'?'json':schema.type==='number'?'number':schema.type==='boolean'?'boolean':'string');
  }
  return types.size===1?[...types][0]:types.size?'json':undefined;
}

const ownerReaders=new WeakMap<object,{snapshot:FeatureRelationSnapshot;record:MountedFeatureRecord}>();
export function bindRelationReader(owner:object,record:MountedFeatureRecord,snapshot:FeatureRelationSnapshot){ownerReaders.set(owner,{record,snapshot});}
export function readConfiguredField(owner:object,path:string,mode:'raw'|'auto'|'inherited'='auto',fallback?:MountedFeatureRecord):unknown {
  const reader=ownerReaders.get(owner);
  return reader?reader.snapshot.read(reader.record,path,mode):rawFieldValue(fallback??owner,path);
}
export function registeredRelationSnapshot(owner:object){return ownerReaders.get(owner)?.snapshot;}
