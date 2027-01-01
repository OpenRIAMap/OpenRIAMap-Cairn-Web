import {bindWorkflowScope,inScope} from '../foundation/workflowAvailability';
import {createProjectLifetime,CONTEXT_API_VERSION,type ProjectInput,type ContextHandle} from '../../../src/core/foundation/context';
import type {ConfigPackageV3} from '../../../src/core/foundation/types';
import type {ContextBinding} from '../foundation/binding';
import {diagnostic,type Result,type Diagnostic} from '../../../src/core/foundation/diagnostics';
import {record,copy,decodeConfiguration,digest,freeze,readJson,identifier,keys,owns,type Base} from './material';
import {registry,operations,operationParts,type Registration,type Selection,type ModuleKey,type ReturnKind} from './modules';
import {dependencies} from './dependencies';
import {inspectCandidate,type Scope,type Candidate,type Checks,type Evidence,type Report} from './inspection';
import {compose,type Decisions,type Patch,type PatchPolicy} from './patches';
import {settingsFor,settingsDiff,type Preferences,type Signals,type Settings} from './settings';

export type Signal={readonly aborted:boolean};
export interface Host extends Checks,PatchPolicy {
  clock:{now():number};
  sha256?:(text:string)=>Promise<string>;
  /** Private host lookup. A reference alone is not a proof. Only frozen whole materials qualify. */
  verified?:(base:Base)=>ConfigPackageV3|undefined;
  registrations?:readonly Registration[];
  externalWorkflows?:readonly string[];
  onListenerError?:(error:unknown)=>void;
}
export type Active = {binding:ContextBinding;context:ContextHandle;candidate:Candidate;report:Report;settings?:Settings};
type Listener=(value:Active,changes:ReturnType<typeof settingsDiff>)=>void;
type Plan=ReturnType<ReturnType<typeof registry>>;
const controls=['configuration.prepare','configuration.activate','validation.inspect','validation.explain'];
const localKeys=['context','settings','configuration','validation'] as const;
const apiRange={minInclusive:CONTEXT_API_VERSION,maxExclusive:'2.0.0'};

// Exchange is a data boundary, not a generic serializer for live instances.
// Reject getters, sparse arrays and lossy conversions without invoking toJSON.
function portable(value:unknown,seen=new Set<object>()):boolean{
  if(value===null||typeof value==='boolean'||typeof value==='string')return true;
  if(typeof value==='number')return Number.isFinite(value)&&!Object.is(value,-0);
  if(typeof value!=='object'||seen.has(value))return false;
  const array=Array.isArray(value);
  if(!array&&Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)return false;
  if(Object.getOwnPropertyDescriptor(value,'format')?.value==='context.binding/1')return false;
  const names=Object.keys(value);
  if(array&&(names.length!==value.length||names.some((name,i)=>name!==String(i))))return false;
  if(Reflect.ownKeys(value).length!==names.length+(array?1:0))return false;
  seen.add(value);
  for(const name of names){
    const field=Object.getOwnPropertyDescriptor(value,name);
    if(!field||!('value' in field)||!portable(field.value,seen))return false;
  }
  seen.delete(value);return true;
}
function validDiagnostic(d:unknown){
  return record(d)&&keys(d,['code','severity','path','recoverability'],
    ['source','objectId','expected','actual','dependencyChain','messageKey','params','upstream'])&&
    identifier(d.code)&&typeof d.path==='string'&&/^(?:\/(?:[^~/]|~[01])*)*$/.test(d.path)&&
    identifier(d.severity)&&['error','warning','info'].includes(d.severity)&&
    identifier(d.recoverability)&&['supply','rebind','retryRead','review','none','observe'].includes(d.recoverability)&&
    ['source','objectId','messageKey'].every(k=>!owns(d,k)||identifier(d[k]))&&
    ['params','upstream'].every(k=>!owns(d,k)||record(d[k]))&&
    (!owns(d,'dependencyChain')||Array.isArray(d.dependencyChain)&&d.dependencyChain.every(identifier));
}
function operationResult(r:unknown,name:string,refs:string[]):r is Result<unknown>{
  if(!record(r)||!keys(r,['format','requestId','status','scope','diagnostics','allowedOperations'],
    ['value','missing','operationRef'])||r.format!=='operation.result/1'||!identifier(r.requestId)||
    !record(r.scope)||!keys(r.scope,['module','operation','contextRef'],['worldId','viewRef'])||
    !identifier(r.scope.contextRef)||!refs.includes(r.scope.contextRef)||
    !Array.isArray(r.diagnostics)||!r.diagnostics.every(validDiagnostic)||
    !Array.isArray(r.allowedOperations)||!r.allowedOperations.every(identifier)||
    new Set(r.allowedOperations).size!==r.allowedOperations.length)return false;
  const [module,op]=operationParts(name),scope=r.scope;
  if(scope.module!==module||scope.operation!==op||['worldId','viewRef'].some(k=>owns(scope,k)&&!identifier(scope[k])))return false;
  const ok=r.status==='ok'||r.status==='limited';
  if(!identifier(r.status)||!['ok','limited','pending','missing','unavailable','cancelled'].includes(r.status)||
    (r.status!=='ok'&&!r.diagnostics.length)||(!ok&&r.allowedOperations.length)||
    ok!==owns(r,'value')||r.value===null||owns(r,'operationRef')!==(r.status==='pending')||
    (r.status==='pending'&&!identifier(r.operationRef)))return false;
  return owns(r,'missing')?r.status!=='ok'&&Array.isArray(r.missing)&&!!r.missing.length&&r.missing.every(identifier):r.status!=='missing';
}
function future(v:unknown):v is PromiseLike<unknown>{
  return (record(v)||typeof v==='function')&&typeof Reflect.get(v,'then')==='function';
}
function local(value:unknown){
  if(future(value)){
    void Promise.resolve(value).catch(()=>undefined);
    throw Error('ASYNC_HANDLER_INVALID');
  }
  return value;
}

/** Each runtime owns its candidates and proof tokens. A serialized report cannot authorize activation. */
export function createConfigurationRuntime(input:ProjectInput,host:Host){
  const project=freeze(copy(input));
  const external=freeze([...(host.externalWorkflows??[])]);
  const lifetime=createProjectLifetime();
  const start=lifetime({...project,selection:controls},{clock:host.clock,supportedOperations:controls});
  if(start.status!=='ok')throw Error(start.diagnostics[0].code);
  let context=start.value,active:Active|undefined,closed=false,busy=false,serial=0,epoch=0;
  const plans=new WeakMap<Candidate,{plan:Plan;epoch:number}>();
  const reports=new WeakMap<Report,Candidate>();
  const listeners=new Set<Listener>();
  const token=()=>context.instanceId+'/'+context.generation+'/'+ ++serial;
  const request=()=>({requestId:token(),contextRef:active?.binding.contextRef??context.instanceId});
  function result<T>(name:string,fn:()=>T,signal?:Signal,identity=request()):Result<T>{
    let module:ModuleKey='context',operation='invoke',known=false;
    try{[module,operation]=operationParts(name);known=true;}catch{/* Unsupported names are recorded as dispatch failures. */}
    const receipt={format:'operation.result/1' as const,requestId:identity.requestId,
      scope:{module,operation,contextRef:identity.contextRef},
      diagnostics:[] as Diagnostic[],allowedOperations:[] as string[]};
    const cancel=()=>({...receipt,status:'cancelled' as const,diagnostics:[diagnostic('CANCELLED','','none')]});
    if(signal?.aborted)return cancel();
    const stamp=epoch,before=context;
    const check=!!signal||name==='validation.inspect'||name==='configuration.prepare';
    try{
      if(closed)throw Error('CONTEXT_DISPOSED');
      if(!known)throw Error('OPERATION_UNKNOWN');
      const value=fn();
      if(check&&name!=='configuration.activate'){
        if(signal?.aborted)return cancel();
        if(closed)throw Error('CONTEXT_DISPOSED');
        if(epoch!==stamp||context!==before)throw Error('STALE_GENERATION');
      }
      return {...receipt,status:'ok',value};
    }catch(error){
      if(signal?.aborted)return cancel();
      const code=error instanceof Error&&/^[A-Z][A-Z_0-9]+$/.test(error.message)?error.message:'MATERIAL_INVALID';
      return {...receipt,status:'unavailable',diagnostics:[diagnostic(code,'','review')]};
    }
  }
  const builtins=localKeys.map(key=>{
    const manifest={format:'module/1' as const,key,implementationId:'core.'+key,implementationVersion:CONTEXT_API_VERSION,
      apiRange,requires:key==='context'?[]:[{key:(key==='validation'?'configuration':'context') as ModuleKey,
        apiRange,operations:[key==='validation'?'prepare':'describeCapabilities']}],optional:[],supportedOperations:[...operations[key]]};
    const returns:Record<string,ReturnKind>={};
    for(const op of operations[key])returns[op]=key==='configuration'&&op==='prepare'?'asyncResult':'result';
    return {manifest,returns,handlers:Object.fromEntries(operations[key].map(op=>[op,(args:unknown)=>builtin(key,op,args)]))};
  });
  const resolve=registry([...builtins,...host.registrations??[]]);
  // Replacement hooks are confined to their declared operation. Even an explicitly
  // selected host cannot turn a copied Candidate/Report into an activation token.
  function replacement(plan:Plan,key:ModuleKey,op:string){
    const entry=plan.selected.get(key);
    if(!entry||entry.manifest.implementationId==='core.'+key||!entry.handlers[op])return;
    // Validation and transformation hooks are synchronous. They do not own the receipt.
    if(entry.returns?.[op]&&entry.returns[op]!=='value')throw Error('IMPLEMENTATION_INVALID');
    return (input:unknown)=>local(entry.handlers[op](input));
  }
  function builtin(key:ModuleKey,op:string,args:unknown):unknown{
    const instance=key==='context'?context:api;
    const method=Reflect.get(instance,op);
    return Reflect.apply(method,instance,Array.isArray(args)?args:[args]);
  }
  function planFor(selection:Selection){
    if(!selection.operations.length||selection.operations.some(op=>!project.selection.includes(op)))throw Error('NOT_SELECTED');
    const plan=resolve({...selection,operations:[...new Set([...controls,...selection.operations])]});
    return plan;
  }
  function make(base:Base,patches:Patch[],selection:Selection,decisions:Decisions,config:ConfigPackageV3,
    plan:Plan,combined:ReturnType<typeof compose>,hash:string):Candidate{
    const {effective,provenance,conflicts}=combined;
    if(!digest(hash))throw Error('DIGEST_INVALID');
    const changed=Object.keys(provenance);
    const graph=dependencies(effective,changed,external);
    const candidate:Candidate=freeze({
      instanceId:context.instanceId,candidateId:token(),baseGeneration:context.generation,
      base,patchRefs:patches.map(p=>p.packageId),patches,decisions,effectiveSha256:hash,effective,
      selection,implementations:[...plan.selected.values()].map(x=>x.manifest),dependencies:graph,
      moduleEdges:plan.edges,conflicts,provenance,problems:plan.diagnostics,
    });
    if(config.projectId!==project.projectId)throw Error('PROJECT_MISMATCH');
    plans.set(candidate,{epoch,plan});
    return candidate;
  }
  function preview(fn:()=>Candidate,signal?:Signal,identity=request()):Result<Candidate>{
    const r=result('configuration.prepare',fn,signal,identity);
    if(r.status==='ok'){
      r.diagnostics=[...r.value.problems];
      if(r.value.conflicts.length)r.diagnostics.push(diagnostic('PATCH_CONFLICT','/patches','review'));
      if(r.diagnostics.length)r.status='limited';
      r.allowedOperations=['inspect'];
    }
    return r;
  }
  async function prepare(raw:Base,packages:(Patch|string)[]=[],choice:Selection={operations:[...project.selection]},
    decisions:Decisions={},signal?:Signal):Promise<Result<Candidate>>{
    const before=context,stamp=epoch,identity=request();
    try{
      if(signal?.aborted||closed)return preview(()=>{throw Error('CONTEXT_DISPOSED');},signal,identity);
      const base=freeze(copy(raw)),selection=freeze(copy(choice)),choices=freeze(copy(decisions));
      const patches=freeze(packages.map(p=>typeof p==='string'?readJson(p) as Patch:copy(p)));
      const plan=planFor(selection);
      if(!host.sha256||!identifier(base.text))throw Error('ORIGINAL_MISSING');
      if(base.projectId!==project.projectId)throw Error('PROJECT_MISMATCH');
      if(await host.sha256(base.text)!==base.configSha256)throw Error('CONFIG_DIGEST_MISMATCH');
      if(signal?.aborted||closed||before!==context||epoch!==stamp)throw Error('STALE_GENERATION');
      const original=decodeConfiguration(base.text,base);
      const customize=plan.diagnostics.length?undefined:replacement(plan,'configuration','prepare');
      const versions=Object.fromEntries([...plan.selected].map(([key,{manifest:m}])=>[key,JSON.stringify([m.implementationId,m.implementationVersion])]));
      const combined=compose(original,base.configSha256,patches,choices,host,versions);
      if(customize){
        const custom=customize({base,patches,selection,decisions:choices,effective:freeze(combined.effective)});
        if(!record(custom)||!portable(custom))throw Error('IMPLEMENTATION_INVALID');
        combined.effective=decodeConfiguration(JSON.stringify(custom),base);
      }
      const hash=combined.effective===original?base.configSha256:await host.sha256(JSON.stringify(combined.effective));
      return preview(()=>{
        if(before!==context||epoch!==stamp)throw Error('STALE_GENERATION');
        return make(base,patches,selection,{...choices,basis:combined.basis??{}},original,plan,combined,hash);
      },signal,identity);
    }catch(error){return preview(()=>{throw error;},signal,identity);}
  }
  /** Existing Web worker path. A verified ref cannot be patched or used as a partial receipt. */
  function prepareVerified(raw:Base,signal?:Signal){
    return preview(()=>{
      const base=freeze(copy(raw)),selection={operations:[...project.selection]};
      const config=host.verified?.(base);
      if(!base.configRef||base.text!==undefined||!config||!Object.isFrozen(config)||config.projectId!==base.projectId||config.packageId!==base.packageId||
          config.revision!==base.revision||config.contractRevision!==base.contractRevision)throw Error('ORIGINAL_MISSING');
      return make(base,[],selection,{},config,planFor(selection),compose(config,base.configSha256,[],{},host),base.configSha256);
    },signal);
  }
  function live(candidate:Candidate){
    if(candidate.instanceId!==context.instanceId)throw Error('INSTANCE_MISMATCH');
    const recorded=plans.get(candidate);
    if(!recorded)throw Error('CANDIDATE_UNKNOWN');
    if(candidate.baseGeneration!==context.generation||recorded.epoch!==epoch)throw Error('STALE_GENERATION');
    return recorded.plan;
  }
  function inspect(candidate:Candidate,scope:Scope,evidence:Evidence={},signal?:Signal):Result<Report>{
    const r=result('validation.inspect',()=>{
      const plan=live(candidate);
      if(!candidate.base.text&&scope.mode!=='whole')throw Error('SCOPE_INVALID');
      const extension=plan.diagnostics.length?undefined:replacement(plan,'validation','inspect');
      const checks=extension?{...host,check:(config:ConfigPackageV3,selected:Scope)=>{
        const extra=extension({candidate,scope:freeze(selected),evidence:freeze(copy(evidence))});
        if(!Array.isArray(extra)||!portable(extra)||!extra.every(validDiagnostic))
          throw Error('IMPLEMENTATION_INVALID');
        return [...host.check?.(config,selected)??[],...copy(extra) as Diagnostic[]];
      }}:host;
      const report=freeze(inspectCandidate(candidate,copy(scope),copy(evidence),checks,token()));
      reports.set(report,candidate);
      return report;
    },signal);
    if(r.status==='ok'){
      r.diagnostics=[...new Set([...r.value.shared,...r.value.capabilities.flatMap(c=>c.reasons)])];
      if(!r.value.canActivate||r.value.outside.length){
        r.status='limited';
        if(!r.diagnostics.length)r.diagnostics=[...r.value.outside];
        if(!r.diagnostics.length)r.diagnostics=[diagnostic('SCOPE_INCOMPLETE','','review')];
      }
      r.allowedOperations=r.value.canActivate?['explain','activate']:['explain'];
    }
    return r;
  }
  function explain(report:Report,path:string){
    return result('validation.explain',()=>{
      const c=reports.get(report);
      if(!c)throw Error('REPORT_UNKNOWN');
      const custom=replacement(plans.get(c)!.plan,'validation','explain');
      const source=Object.keys(c.provenance).filter(p=>path===p||path.startsWith(p+'/')).sort((a,b)=>b.length-a.length)[0];
      const issues=[...new Set([...report.shared,...report.outside,...report.capabilities.flatMap(x=>x.reasons)])];
      return {path,...(custom?{detail:copy(custom({report,path}))}:{}),sources:source?c.provenance[source]:[c.base.configSha256],issues:issues.filter(i=>i.path===path||i.path.startsWith(path+'/'))};
    });
  }
  function notify(fn:()=>void){try{fn();}catch(error){try{host.onListenerError?.(error);}catch{/* No rollback after commit. */}}}
  function activate(candidate:Candidate,report:Report,expectedGeneration:number,signal?:Signal):Result<ContextBinding>{
    return result('configuration.activate',()=>{
      if(busy)throw Error('ACTIVATION_BUSY');
      live(candidate);
      if(expectedGeneration!==context.generation)throw Error('STALE_GENERATION');
      if(reports.get(report)!==candidate||!report.canActivate)throw Error('REPORT_INVALID');
      if(host.resourceRef&&host.resourceRef()!==report.evidence.resourceRef)throw Error('RESOURCE_CHANGED');
      const plan=live(candidate);
      const gate=replacement(plan,'configuration','activate');
      if(gate&&gate({candidate,report,expectedGeneration})!==true)throw Error('IMPLEMENTATION_REJECTED');
      const prior=context,app=candidate.effective.application;
      const settings=app&&report.scope.operations.includes('settings.resolveSettings')?readSettings(plan,app):undefined;
      const changes=diffSettings(plan,active?.settings,settings);
      const implementations=candidate.implementations.map(({key,implementationId,implementationVersion})=>({key,implementationId,implementationVersion}));
      const {base}=candidate;
      const binding:ContextBinding=freeze({format:'context.binding/1',contextRef:token(),generation:expectedGeneration+1,
        projectId:project.projectId,environmentId:project.environmentId,configRef:base.configSha256,
        revision:base.revision,contractRevision:base.contractRevision,configSha256:base.configSha256,effectiveSha256:candidate.effectiveSha256,
        ...(base.manifestSha256?{manifestSha256:base.manifestSha256}:{}),implementationSetRef:JSON.stringify(implementations),
        implementations,scope:report.scope.operations,reportRef:report.reportRef});
      live(candidate);
      // Last cancellable point. Once committed the binding wins, including over
      // cancellation in a disposal hook or a settings listener.
      if(closed)throw Error('CONTEXT_DISPOSED');
      if(signal?.aborted)throw Error('CANCELLED');
      const advanced=lifetime({...project,selection:binding.scope},{clock:host.clock,worlds:app?.worlds,supportedOperations:binding.scope});
      if(advanced.status!=='ok')throw Error('CONTEXT_INVALID');
      context=bindWorkflowScope(advanced.value,report.scope,candidate.effective);
      active=Object.freeze({binding,context,candidate,report,settings});
      busy=true;
      try{
        notify(()=>prior.dispose());
        if(changes.length)for(const listener of [...listeners]){if(closed)break;notify(()=>listener(active!,changes.slice()));}
      }finally{busy=false;}
      return binding;
    },signal);
  }
  function readSettings(plan:Plan,app:NonNullable<ConfigPackageV3['application']>,preferences:Preferences={},signals:Signals={}){
    const value=settingsFor(app,preferences,signals);
    const custom=replacement(plan,'settings','resolveSettings');
    if(!custom)return value;
    const override=custom({value,preferences:copy(preferences),signals:copy(signals)});
    if(!override||typeof override!=='object'||!('worldId' in override)||override.worldId!==value.worldId)
      throw Error('IMPLEMENTATION_INVALID');
    return freeze(copy(override)) as Settings;
  }
  function diffSettings(plan:Plan|undefined,before:Settings|undefined,after:Settings|undefined){
    const diff=settingsDiff(before,after);
    const custom=plan&&replacement(plan,'settings','diff');
    if(!custom)return diff;
    const output=custom({before,after,changes:[...diff]});
    if(!Array.isArray(output)||output.some(k=>!diff.includes(k))||new Set(output).size!==diff.length)
      throw Error('IMPLEMENTATION_INVALID');
    return output as typeof diff;
  }
  function resolveSettings(binding:ContextBinding,preferences:Preferences={},signals:Signals={}){
    return result('settings.resolveSettings',()=>{
      if(active?.binding!==binding||!active?.settings)throw Error('BINDING_INVALID');
      return readSettings(plans.get(active.candidate)!.plan,active.candidate.effective.application!,preferences,signals);
    });
  }
  function dispatch(operation:string,input:unknown,allowAsync:false):Result<unknown>;
  function dispatch(operation:string,input:unknown,allowAsync:true):Result<unknown>|Promise<Result<unknown>>;
  function dispatch(operation:string,input:unknown,allowAsync:boolean):Result<unknown>|Promise<Result<unknown>>{
    const bound=active,stamp=epoch,prior=context;
    const dispatchResult=result(operation,()=>{
      const [key,op]=operationParts(operation);
      if(!bound||!bound.binding.scope.includes(operation))throw Error('NOT_SELECTED');
      if(bound.context.disposed)throw Error('CONTEXT_DISPOSED');
      if(operation==='context.createContext'||operation==='context.dispose')throw Error('LOCAL_LIFECYCLE_REQUIRED');
      const plan=plans.get(bound.candidate);
      if(!plan||epoch!==plan.epoch)throw Error('STALE_GENERATION');
      const entry=plan.plan.selected.get(key);
      if(!entry)throw Error('NOT_SELECTED');
      const control=key==='configuration'||key==='validation'||key==='settings';
      const kind:ReturnKind=control?(operation==='configuration.prepare'?'asyncResult':'result'):entry.returns?.[op]??'value';
      const waits=kind==='asyncResult'||kind==='asyncValue';
      if(!allowAsync&&waits)throw Error('ASYNC_REQUIRED');
      if(operation.startsWith('workflow.')){
        const arg=record(input)&&record(input.task)?input.task:input;
        const flow=record(arg)?arg.flowRef:arg;
        const worlds=active!.report.scope.worldIds;
        const world=record(arg)&&arg.worldId!==undefined?arg.worldId:worlds.length===1?worlds[0]:undefined;
        if(!identifier(flow)||!identifier(world)||!inScope(context,operation,world,flow,
          record(arg)&&arg.intent==='edit'?'edit':'create'))throw Error('WORKFLOW_DISABLED');
      }
      const output=control?builtin(key,op,input):entry.handlers[op](input);
      if(future(output)!==waits){
        local(output);throw Error('IMPLEMENTATION_INVALID');
      }
      return {kind,waits,output};
    });
    if(dispatchResult.status!=='ok')return dispatchResult;
    const {kind,waits,output}=dispatchResult.value;
    const {format,scope,requestId}=dispatchResult;
    const fail=(code:string):Result<unknown>=>({format,requestId,scope,status:'unavailable',
      allowedOperations:[],diagnostics:[diagnostic(code,'','review')]});
    const stale=()=>closed||bound?.context.disposed&&bound===active?'CONTEXT_DISPOSED':
      active!==bound||stamp!==epoch||prior!==context?'STALE_GENERATION':undefined;
    function settle(value:unknown):Result<unknown>{
      try{
        // The activation operation itself changes generation. Never send its binding as a capability.
        const changed=stale();
        if(changed&&operation!=='configuration.activate')return fail(changed);
        if(operation==='configuration.activate'&&record(value)&&value.status==='ok'&&record(value.value)){
          const {contextRef,generation}=value.value;
          value={...value,value:{contextRef,generation}};
        }
        if(value==null||!portable(value))return fail('IMPLEMENTATION_INVALID');
        if(kind==='result'||kind==='asyncResult'){
          if(!operationResult(value,operation,[scope.contextRef,prior.instanceId]))return fail('IMPLEMENTATION_INVALID');
          return value;
        }
        return {format,requestId,scope,status:'ok',value,diagnostics:[],allowedOperations:[]};
      }catch{return fail('IMPLEMENTATION_INVALID');}
    }
    return waits?Promise.resolve(output).then(settle,()=>fail(stale()??'IMPLEMENTATION_REJECTED')):settle(output);
  }
  // A file contains intent and matching evidence only, never activation authority.
  function exportLocalPlan(){
    if(!active||closed||!active.candidate.base.text)throw Error('ORIGINAL_MISSING');
    const {base,patches,decisions}=active.candidate;
    return JSON.stringify({format:'local.plan/1',projectId:project.projectId,environmentId:project.environmentId,
      base,patches,decisions});
  }
  async function reopenLocalPlan(text:string,choice:Selection,update?:{base:Base;patches:Patch[]},signal?:Signal){
    try{
      const plan=readJson(text);
      if(!record(plan)||plan.format!=='local.plan/1'||plan.projectId!==project.projectId||
        plan.environmentId!==project.environmentId||!record(plan.base)||!Array.isArray(plan.patches)||
        !record(plan.decisions)||!record(plan.decisions.basis))throw Error('LOCAL_PLAN_INVALID');
      // Replacement packages must explicitly target the new base. Never rewrite a package digest.
      return prepare(update?.base??plan.base as Base,update?.patches??plan.patches,choice,plan.decisions,signal);
    }catch(error){return preview(()=>{throw error;},signal);}
  }
  const api={prepare,exportLocalPlan,reopenLocalPlan,prepareVerified,inspect,activate,explain,resolveSettings,
    diff:(before:Settings|undefined,after:Settings)=>result('settings.diff',()=>diffSettings(active&&plans.get(active.candidate)!.plan,before,after)),
    get current(){return active;},get generation(){return context.generation;},
    invalidate(){epoch++;},
    /** Sync dispatch. Declared async handlers are not started here. */
    invoke(operation:string,input:unknown):Result<unknown>{
      return dispatch(operation,input,false);
    },
    async invokeAsync(operation:string,input:unknown):Promise<Result<unknown>>{
      return dispatch(operation,input,true);
    },
    subscribe(listener:Listener){if(closed)throw Error('CONTEXT_DISPOSED');listeners.add(listener);return ()=>listeners.delete(listener);},
    dispose(){if(!closed){closed=true;listeners.clear();active=undefined;context.dispose();}},
  };
  return api;
}
