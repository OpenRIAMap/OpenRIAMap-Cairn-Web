import type {ClassificationPath,ConfigPackageV3} from '../../../src/core/foundation/types';
import {diagnostic,pointer,type Diagnostic} from '../../../src/core/foundation/diagnostics';
import {classificationPathKey,fieldsAt,isContinuousPath,parentClassificationPath,pathMatchesScope} from '../../../src/core/configuration/classification';
import {resolveGroup} from '../../../src/core/configuration/groups';
import {identifier,record} from './material';
import {operationParts} from './modules';

export type Graph = {forward:Record<string,string[]>; reverse:Record<string,string[]>;
  faults:Record<string,Diagnostic[]>; affected:string[]; changed:string[]};

export function closure(graph:Record<string,string[]>,start:string[]) {
  const found=new Set(start);
  for(const id of found)for(const target of graph[id]??[])found.add(target);
  return [...found];
}
export function dependencies(c:ConfigPackageV3,changed:string[],external:readonly string[]=[]):Graph {
  const forward:Graph['forward']=Object.create(null),reverse:Graph['reverse']=Object.create(null);
  const faults:Graph['faults']=Object.create(null);
  const touch=(id:string)=>{forward[id]??=[];};
  function link(from:string,to:string){
    touch(from);
    if(!forward[from].includes(to)){
      forward[from].push(to);
      (reverse[to]??=[]).push(from);
    }
  }
  function issue(id:string,code:string,path:string,chain?:string[]){
    (faults[id]??=[]).push({...diagnostic(code,path,'review'),objectId:id,...(chain?{dependencyChain:chain}:{})});
  }
  const ids=new Set<string>();
  function declare(id:string,path:string){
    if(ids.has(id))issue('shared','DUPLICATE_ID',path,[id]);
    ids.add(id);touch(id);
  }
  for(const id of ['shared','settings','workflow','display.rules','navigation','navigation.road','navigation.rail','navigation.teleport'])touch(id);
  if(!Array.isArray(c.nodes)||!Array.isArray(c.workflows)||!record(c.registries))throw Error('SHARED_INVALID');
  const paths=new Map<string,string>();
  for(const node of c.nodes){
    if(!identifier(node.nodeId)||!node.path||!isContinuousPath(node.path)||!Array.isArray(node.fields))throw Error('CATEGORY_INVALID');
    const key=classificationPathKey(node.path);
    if(paths.has(key))issue('shared','CATEGORY_DUPLICATE',pointer('nodes',node.nodeId,'path'));
    paths.set(key,'node:'+node.nodeId);
    declare('node:'+node.nodeId,pointer('nodes',node.nodeId));
  }
  function category(source:string,path:ClassificationPath,expand=false){
    const target=paths.get(classificationPathKey(path));
    if(!target){issue(source,'CATEGORY_MISSING','/nodes',[source,classificationPathKey(path)]);return;}
    link(source,target);
    if(expand)for(const n of c.nodes)if(pathMatchesScope(n.path,path))link(source,'node:'+n.nodeId);
  }
  // Follow references in every branch, including conditional controls. Never walk
  // business network edges as module dependencies or interpret legacy notes.
  // Keep raw path segments during traversal. Only a diagnostic needs their
  // escaped JSON Pointer; ordinary leaves do not allocate a path at all.
  const trail:(string|number)[]=[];
  function scan(from:string,value:unknown,root:string){
    if(Array.isArray(value)){
      for(let i=0;i<value.length;i++){
        const item=value[i];
        if(!item||typeof item!=='object')continue;
        trail.push(record(item)&&identifier(item.id)?item.id:i);
        scan(from,item,root);
        trail.pop();
      }
      return;
    }
    if(!record(value))return;
    for(const key of Object.keys(value)){
      if(key==='legacy'||key==='designNotes'||key==='prefillAudit')continue;
      const v=value[key];
      if(identifier(v)){
        if(key==='optionsTableId'||key==='travelModesTableId'||key==='hubTableId')link(from,'table:'+v);
        if(key==='workflowId'||key==='captureWorkflowId')link(from,'workflow:'+v);
        if(key==='templateId')link(from,'template:'+v);
        if(key==='registryKey'&&(trail.length?trail[trail.length-1]==='optionSource':root.endsWith('/optionSource')))link(from,'options:'+v);
      }else if(record(v)&&key==='optionsFieldRef'){
        link(from,'node:'+v.nodeId);
        const node=c.nodes.find(n=>n.nodeId===v.nodeId);
        if(!node||!fieldsAt(c,node.path).some(f=>f.fieldId===v.fieldId))issue(from,'FIELD_MISSING',root+pointer(...trail,key));
      }else if(record(v)&&(key==='path'||key==='target'||key==='classification')&&identifier(v.class)){
        category(from,v as ClassificationPath,value.mode==='leafDescendants'||value.condition==='include');
      }else if(v&&typeof v==='object'){
        trail.push(key);
        scan(from,v,root);
        trail.pop();
      }
    }
  }
  for(const t of c.lookupTables??[]){
    declare('table:'+t.id,pointer('lookupTables',t.id));
    if(!identifier(t.id)||!Array.isArray(t.rows)||new Set(t.rows.map(row=>row.value)).size!==t.rows.length)
      issue('table:'+t.id,'TABLE_INVALID',pointer('lookupTables',t.id));
  }
  for(const t of c.registries.optionSets??[])declare('options:'+t.id,pointer('registries','optionSets',t.id));
  for(const t of c.engine?.renderTemplates??[]){
    const id='template:'+t.id;
    declare(id,pointer('engine','renderTemplates',t.id));
    link('display.rules',id);
    if(!record(t.modules))issue(id,'TEMPLATE_INVALID',pointer('engine','renderTemplates',t.id));
  }
  for(const node of c.nodes){
    const id='node:'+node.nodeId,display='display:'+node.nodeId,path=pointer('nodes',node.nodeId);
    link('display.rules',display);link(display,id);
    const parent=parentClassificationPath(node.path);
    if(parent){category(id,parent);const ref=paths.get(classificationPathKey(parent));if(ref)link(display,'display:'+ref.slice(5));}
    scan(id,node.fields,path+'/fields');
    scan(display,node.geometryProfiles,path+'/geometryProfiles');
    scan(display,node.card,path+'/card');
    if(new Set(node.fields.map(f=>f.fieldId)).size!==node.fields.length)issue(id,'FIELD_DUPLICATE',path+'/fields');
  }
  for(const f of c.workflows){
    const id='workflow:'+f.id,path=pointer('workflows',f.id);
    declare(id,path);link('workflow',id);
    if(!identifier(f.id)||!['composed','external'].includes(f.mode)||!Array.isArray(f.steps)||!Array.isArray(f.outputs)){
      issue(id,'WORKFLOW_INVALID',path);continue;
    }
    scan(id,f,path);
    if(f.mode==='external'){
      const component=f.external?.componentKey;
      if(!component||!external.includes(component))issue(id,'EXTERNAL_MISSING',path+'/external/componentKey');
    }
    for(const output of f.outputs){
      if(c.contractRevision<15)continue;
      const group=resolveGroup(c,output);
      if(group.rows.some(r=>r.error)||!group.paths.length)issue(id,'OUTPUT_SCOPE_INVALID',path+pointer('outputs',output.id));
      for(const at of group.paths)category(id,at);
    }
  }
  const app=c.application;
  if(app){
    const worlds=app.worlds;
    if(!Array.isArray(worlds)||!worlds.some(w=>w.enabled)||worlds.filter(w=>w.enabled&&w.default).length!==1||
      worlds.some(w=>!identifier(w.id)||!identifier(w.prefix)||!Number.isSafeInteger(w.numericCode))||
      (['id','prefix','numericCode'] as const).some(k=>new Set(worlds.map(w=>w[k])).size!==worlds.length))
      issue('shared','WORLD_INVALID','/application/worlds');
    if(!app.preferences||!app.sources||!Array.isArray(app.modules?.items))issue('settings','SETTINGS_INVALID','/application');
    for(const key of ['road','rail','teleport'] as const){
      const id='navigation.'+key;
      link('navigation',id);
      scan(id,app.navigation?.[key],'/application/navigation/'+key);
    }
    for(const [world,flows] of Object.entries(app.workflowAvailability??{})){
      const owner='availability:'+world;
      link('workflow',owner);touch(owner);
      for(const flow of flows)link(owner,'workflow:'+flow);
    }
  }else issue('settings','SETTINGS_MISSING','/application');
  for(const [id,targets] of Object.entries(forward))for(const target of targets)if(!forward[target])
    issue(id,'DEPENDENCY_MISSING','/'+id,[id,target]);

  const done=new Set<string>();
  function workflowCycle(id:string,path:string[]){
    if(path.includes(id)){issue(id,'DEPENDENCY_CYCLE','/workflows',[...path,id]);return;}
    if(done.has(id))return;
    for(const next of forward[id]??[])if(next.startsWith('workflow:'))workflowCycle(next,[...path,id]);
    done.add(id);
  }
  for(const f of c.workflows)workflowCycle('workflow:'+f.id,[]);
  const roots=new Set<string>();
  const unescape=(k:string)=>k.replace(/~1/g,'/').replace(/~0/g,'~');
  for(const path of changed){
    const [,area,id,part]=path.split('/').map(unescape);
    if(area==='nodes'&&id){roots.add('node:'+id);roots.add('display:'+id);}
    else if(area==='workflows'&&id)roots.add('workflow:'+id);
    else if(area==='lookupTables'&&id)roots.add('table:'+id);
    else if(area==='engine')roots.add(id==='renderTemplates'&&part?'template:'+part:'display.rules');
    else if(area==='application'&&id==='navigation'){
      roots.add('settings');
      if(part&&['rail','road','teleport'].includes(part))roots.add('navigation.'+part);
      else for(const key of ['navigation.rail','navigation.road','navigation.teleport'])roots.add(key);
    }
    else for(const k of Object.keys(forward))roots.add(k);
  }
  return {forward,reverse,faults,changed,affected:closure(reverse,[...roots])};
}

export function requiredDefinitions(graph:Graph,operation:string,objects:string[]){
  const [key]=operationParts(operation);
  if(key==='workflow'||key.startsWith('workflow.'))return closure(graph.forward,
    objects.length?objects.map(x=>'workflow:'+x):['workflow']);
  if(key.startsWith('display.'))return closure(graph.forward,objects.length?objects.map(x=>'display:'+x):['display.rules']);
  if(key==='settings'||key.startsWith('navigation'))return closure(graph.forward,[key]);
  return [];
}
