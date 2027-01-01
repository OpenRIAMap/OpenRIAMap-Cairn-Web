import {CONTEXT_API_VERSION} from '../../../src/core/foundation/context';
import {diagnostic, type Diagnostic} from '../../../src/core/foundation/diagnostics';
import {copy,freeze,identifier,keys,record,owns} from './material';

export const operations = freeze({
  'context': ['createContext', 'resolveWorld', 'describeCapabilities', 'dispose'],
  'settings': ['resolveSettings', 'diff'],
  'configuration': ['prepare', 'activate'],
  'validation': ['inspect', 'explain'],
  'data.view': ['openView', 'lookup', 'query', 'close'],
  'data.reader': ['read'],
  'workflow': ['describe', 'evaluate', 'complete'],
  'workflow.session': ['save', 'resume', 'acceptPart'],
  'workflow.external': ['describeSupport', 'invoke', 'resume'],
  'display.rules': ['describeFeature', 'describeLayer'],
  'display.layout': ['layout', 'hit'],
  'navigation': ['plan', 'explain'],
  'navigation.rail': ['buildRail', 'routeRail'],
  'navigation.road': ['buildRoad', 'routeRoad'],
  'navigation.teleport': ['buildTeleport', 'routeTeleport'],
} as const);

export type ModuleKey = keyof typeof operations;
export type ApiRange = {minInclusive:string;maxExclusive:string};
type Edge = {key:ModuleKey;apiRange:ApiRange;operations:string[];condition?:string};
export type Manifest = {
  format:'module/1';key:ModuleKey;implementationId:string;implementationVersion:string;
  apiRange:ApiRange;requires:Edge[];optional:Edge[];supportedOperations:string[];
};
/** Local dispatch metadata, independent of the published module/1 manifest.
 * Omitted operations retain synchronous plain-value semantics. */
export type ReturnKind = 'value'|'result'|'asyncValue'|'asyncResult';
export type Registration = {
  manifest:Manifest;
  handlers:Record<string,(input:unknown)=>unknown>;
  returns?:Readonly<Record<string,ReturnKind>>;
};
export type Selection = {
  operations:string[];
  implementations?:Partial<Record<ModuleKey,string>>;
  conditions?:string[];
  /** Optional operations become required only when requested by the consumer. */
  optional?:string[];
};
export function moduleKey(k:unknown):k is ModuleKey {return identifier(k)&&owns(operations,k);}
export function operationParts(name:string):[ModuleKey,string] {
  const i=name.lastIndexOf('.'), key=name.slice(0,i), op=name.slice(i+1);
  if(i<=0||!moduleKey(key)||!(operations[key] as readonly string[]).includes(op))throw Error('OPERATION_UNKNOWN');
  return [key,op];
}
const version=(v:unknown):v is string=>typeof v==='string'&&/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(v);
function compare(a:string,b:string){
  const left=a.split('.'),right=b.split('.');
  for(let i=0;i<3;i++){
    if(left[i].length!==right[i].length)return left[i].length-right[i].length;
    if(left[i]!==right[i])return left[i]<right[i]?-1:1;
  }
  return 0;
}
function range(r:unknown):r is ApiRange {
  return record(r)&&keys(r,['minInclusive','maxExclusive'])&&version(r.minInclusive)&&version(r.maxExclusive)&&compare(r.minInclusive,r.maxExclusive)<0;
}
const compatible=(r:ApiRange)=>compare(r.minInclusive,CONTEXT_API_VERSION)<=0&&compare(CONTEXT_API_VERSION,r.maxExclusive)<0;
function validOperations(k:ModuleKey,list:unknown){
  return Array.isArray(list)&&list.length>0&&new Set(list).size===list.length&&list.every(op=>(operations[k] as readonly string[]).includes(op));
}
export function isManifest(m:unknown):m is Manifest {
  return record(m)&&keys(m,['format','key','implementationId','implementationVersion','apiRange','supportedOperations','requires','optional'])&&
    m.format==='module/1'&&moduleKey(m.key)&&identifier(m.implementationId)&&version(m.implementationVersion)&&range(m.apiRange)&&
    validOperations(m.key,m.supportedOperations)&&[m.requires,m.optional].every(list=>Array.isArray(list)&&list.every(e=>
      record(e)&&keys(e,['key','apiRange','operations'],['condition'])&&moduleKey(e.key)&&range(e.apiRange)&&
      validOperations(e.key,e.operations)&&(!owns(e,'condition')||identifier(e.condition))));
}

/** Only the host can register code. Never import a path named by a data package. */
export function registry(entries:readonly Registration[]) {
  const byKey=new Map<ModuleKey,Registration[]>();
  for(const entry of entries){
    const m=freeze(copy(entry.manifest));
    if(!isManifest(m)||m.supportedOperations.some(op=>!owns(entry.handlers,op)||typeof entry.handlers[op]!=='function'))
      throw Error('IMPLEMENTATION_INVALID');
    const list=byKey.get(m.key)??[];
    if(list.some(x=>x.manifest.implementationId===m.implementationId))throw Error('IMPLEMENTATION_DUPLICATE');
    const returns=entry.returns===undefined?{}:entry.returns;
    if(!record(returns)||!Object.entries(returns).every(([op,kind])=>
      m.supportedOperations.includes(op)&&['value','result','asyncValue','asyncResult'].includes(kind)))
      throw Error('IMPLEMENTATION_INVALID');
    list.push({manifest:m,handlers:{...entry.handlers},returns:freeze({...returns})});
    byKey.set(m.key,list);
  }
  return (selection:Selection) => {
    const diagnostics:Diagnostic[]=[], selected=new Map<ModuleKey,Registration>();
    const required=new Map<ModuleKey,Set<string>>();
    const edges=new Map<ModuleKey,ModuleKey[]>();
    const fail=(code:string,chain:string[])=>diagnostics.push({...diagnostic(code,'/selection','rebind'),dependencyChain:chain});
    for(const id of Object.keys(selection.implementations??{}))if(!moduleKey(id))fail('MODULE_UNKNOWN',[id]);
    const demand=(key:ModuleKey,ops:string[])=>{
      const set=required.get(key)??new Set<string>();
      for(const op of ops)set.add(op);
      required.set(key,set);
    };
    for(const name of selection.operations){const [key,op]=operationParts(name); demand(key,[op]);}
    // An explicit list of host capabilities bounds the graph. Resolve all requests
    // for a key together; never choose the first discovery as an implicit default.
    let progress=true;
    while(progress){
      progress=false;
      for(const [key,ops] of required){
        if(selected.has(key))continue;
        const id=selection.implementations?.[key];
        const matches=(byKey.get(key)??[]).filter(x=>id===undefined||id===x.manifest.implementationId);
        const allowed=matches.filter(x=>compatible(x.manifest.apiRange));
        const viable=allowed.filter(x=>[...ops].every(op=>x.manifest.supportedOperations.includes(op)));
        if(viable.length!==1)continue;
        progress=true;
        const entry=viable[0], m=entry.manifest;
        selected.set(key,entry);
        const deps:ModuleKey[]=[];
        for(const edge of [...m.requires,...m.optional.filter(e=>selection.optional?.includes(e.key)||
            e.operations.some(op=>selection.optional?.includes(e.key+'.'+op)))]){
          if(edge.condition&&!selection.conditions?.includes(edge.condition))continue;
          if(!compatible(edge.apiRange))fail('API_INCOMPATIBLE',[key,edge.key]);
          deps.push(edge.key);
          demand(edge.key,edge.operations);
        }
        edges.set(key,deps);
      }
    }
    for(const [key,ops] of required){
      const chosen=selected.get(key);
      const id=selection.implementations?.[key];
      const matches=(byKey.get(key)??[]).filter(x=>id===undefined||id===x.manifest.implementationId);
      const allowed=matches.filter(x=>compatible(x.manifest.apiRange));
      const supports=(x:Registration)=>[...ops].every(op=>x.manifest.supportedOperations.includes(op));
      if(!chosen||!supports(chosen))fail(!matches.length?'DEPENDENCY_MISSING':!allowed.length?'API_INCOMPATIBLE':
        allowed.filter(supports).length>1?'IMPLEMENTATION_UNSELECTED':'OPERATION_UNSUPPORTED',[key,...ops]);
    }
    const done=new Set<ModuleKey>();
    function walk(key:ModuleKey,path:ModuleKey[]){
      if(path.includes(key)){fail('DEPENDENCY_CYCLE',[...path,key]);return;}
      if(done.has(key))return;
      for(const dep of edges.get(key)??[])walk(dep,[...path,key]);
      done.add(key);
    }
    for(const key of selected.keys())walk(key,[]);
    return {selected,diagnostics,edges:Object.fromEntries(edges)};
  };
}
