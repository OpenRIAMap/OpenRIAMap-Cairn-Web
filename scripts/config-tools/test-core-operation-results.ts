import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createConfigurationRuntime, type Registration, type Scope, type ReturnKind, type Host} from '../../src/core/configuration';
import {diagnostic, type Result} from '../../src/core/foundation/diagnostics';
import {riaConfigurationChecks} from '../../src/hosts/ria/configuration';

const identity=JSON.parse(readFileSync('public/configuration/current.json','utf8'));
const text=readFileSync('public'+identity.configUrl,'utf8');
const base={...identity,text};
const cancelled={aborted:true};
const apiRange={minInclusive:'1.0.0',maxExclusive:'2.0.0'};
const clock={now:()=>0};
const sha256=async(s:string)=>createHash('sha256').update(s).digest('hex');
const operation='data.reader.read';
function reader(read:Registration['handlers'][string],kind:ReturnKind):Registration{
  return {manifest:{format:'module/1',key:'data.reader',implementationId:'local-reader',
    supportedOperations:['read'],implementationVersion:'1.0.0',apiRange,requires:[],optional:[]},
    handlers:{read},returns:{read:kind}};
}
const selection=['settings.resolveSettings','settings.diff','validation.inspect','configuration.prepare',
  'configuration.activate','context.resolveWorld','context.describeCapabilities','context.dispose',operation];
const project={projectId:base.projectId,environmentId:'isolated',locale:'zh',hostApiVersion:'1.0.0',selection};
const scope:Scope={mode:'whole',objects:{},operations:selection,worldIds:['zth'],requireCompleteData:false};
function value<T>(r:Result<T>):T{
  assert(r.status==='ok',JSON.stringify(r.diagnostics).slice(0,300));return r.value;
}
function fails(r:Result<unknown>,code:string){
  assert.equal(r.status,'unavailable',JSON.stringify(r.diagnostics));
  assert.deepEqual(r.allowedOperations,[]);
  assert.equal(r.diagnostics[0].code,code);
  assert(!('value' in r));
}
async function active(entry:Registration,options:Partial<Host>={}){
  const rt=createConfigurationRuntime(project,{clock,sha256,registrations:[entry],...riaConfigurationChecks,...options});
  const candidate=value(await rt.prepare(base));
  const report=value(rt.inspect(candidate,scope));
  value(rt.activate(candidate,report,0));
  return rt;
}
const evidence:Record<string,unknown>={};
const clone=(x:unknown)=>JSON.parse(JSON.stringify(x));
const delay=async()=>{await new Promise<void>(resolve=>setTimeout(resolve,1));};
async function run(){
  const plain=reader(i=>i,'value');
  let interrupt=()=>{};
  const rt=await active(plain,{resourceRef:undefined,verified:()=>{
    interrupt();return Object.freeze(JSON.parse(text));
  },check:()=>{interrupt();return []}});
  const before=rt.current!;
  const ready=value(await rt.prepare(base));
  const report=value(rt.inspect(ready,scope));
  const stopped={
    prepare:await rt.prepare(base,[],undefined,{},cancelled),
    inspect:rt.inspect(ready,scope,{},cancelled),
    activate:rt.activate(ready,report,rt.generation,cancelled),
    prepareVerified:rt.prepareVerified(identity,cancelled),
  };
  const ids=new Set<string>();
  for(const receipt of Object.values(stopped)){
    assert.equal(receipt.status,'cancelled');
    assert.equal(receipt.scope.contextRef,before.binding.contextRef);
    assert.equal(receipt.diagnostics[0]?.code,'CANCELLED');
    assert(!ids.has(receipt.requestId));ids.add(receipt.requestId);
    assert.deepEqual(receipt.allowedOperations,[]);assert.deepEqual(receipt,clone(receipt));
  }
  evidence.stopped=stopped;
  assert.equal(rt.current,before);
  const ctrl=new AbortController();
  const late=rt.prepare(base,[],undefined,{},ctrl.signal);ctrl.abort();
  assert.equal((await late).status,'cancelled');
  const inspecting=new AbortController();interrupt=()=>inspecting.abort();
  assert.equal(rt.inspect(ready,scope,{},inspecting.signal).status,'cancelled');
  const checking=new AbortController();interrupt=()=>checking.abort();
  assert.equal(rt.prepareVerified({...identity,configRef:'verified'},checking.signal).status,'cancelled');
  assert.equal(rt.current,before);interrupt=()=>{};
  const copied=clone(before.binding);
  fails(rt.resolveSettings(copied),'BINDING_INVALID');
  const invalid=rt.invoke('settings.resolveSettings',[copied]);
  fails(invalid,'BINDING_INVALID');
  evidence.invalid=invalid;
  assert.deepEqual(value(rt.invoke('settings.resolveSettings',[before.binding])),value(rt.resolveSettings(before.binding)));
  assert(value(rt.invoke('context.describeCapabilities',[])));
  assert.equal(rt.invoke('context.resolveWorld',[undefined,'write']).status,'missing');
  fails(rt.invoke('context.dispose',[]),'LOCAL_LIFECYCLE_REQUIRED');
  fails(rt.invoke('no.such.thing',null),'OPERATION_UNKNOWN');
  const custom={status:'cancelled',format:'business/1'};
  assert.deepEqual(value(rt.invoke(operation,custom)),custom);
  const wrong=[undefined,null,()=>{},before.context,before.binding,{payload:copied},NaN,new Date(),new Map(),[,,1],{v:undefined}];
  for(const item of wrong)fails(rt.invoke(operation,item),'IMPLEMENTATION_INVALID');
  const cyclic:any={};cyclic.field=cyclic;
  fails(rt.invoke(operation,cyclic),'IMPLEMENTATION_INVALID');
  fails(rt.invoke(operation,Promise.reject(Error('NOT_HANDLED'))),'ASYNC_HANDLER_INVALID');
  fails(rt.invoke('configuration.prepare',[base]),'ASYNC_REQUIRED');
  const next=value(await rt.invokeAsync('configuration.prepare',[base]));
  const check=value(rt.invoke('validation.inspect',[next,scope]));
  assert.deepEqual(value(rt.invoke('configuration.activate',[next,check,1])),
    {generation:2,contextRef:rt.current!.binding.contextRef});
  fails(rt.invoke('settings.resolveSettings',[before.binding]),'BINDING_INVALID');
  const stale=rt.prepare(base);rt.invalidate();
  fails(await stale,'STALE_GENERATION');
  fails(rt.invoke(operation,{}),'STALE_GENERATION');
  rt.dispose();rt.dispose();
  fails(rt.invoke(operation,{}),'CONTEXT_DISPOSED');

  let count=0,answer:unknown;
  const asyncReader=reader(async input=>{
    count++;await delay();
    if(input==='throw')throw Error('Do not expose transport or tokens');
    return answer;
  },'asyncResult');
  const readerRuntime=await active(asyncReader);
  function receipt(status:string){
    return {format:'operation.result/1',scope:{module:'data.reader',operation:'read',
      contextRef:readerRuntime.current!.binding.contextRef},requestId:'child-id',status,
      diagnostics:status==='ok'?[]:[diagnostic('READER','/data','supply')],allowedOperations:[],
      ...(status==='ok'||status==='limited'?{value:{items:[]}}:
        status==='missing'?{missing:['world']}:status==='pending'?{operationRef:'request-ref'}:{})};
  }
  fails(readerRuntime.invoke(operation,{}),'ASYNC_REQUIRED');assert.equal(count,0);
  for(const state of ['ok','limited','missing','pending','cancelled','unavailable']){
    answer=receipt(state);
    const returned=await readerRuntime.invokeAsync(operation,{});
    assert.deepEqual(returned,answer);assert.deepEqual(returned,clone(answer));evidence[state]=returned;
  }
  const good=receipt('ok');
  for(answer of [{...good,requestId:''},{...good,status:'pending'},{...good,extra:'unexpected'},
    {...good,scope:{...good.scope,contextRef:'stale'}},{...good,scope:{...good.scope,operation:'update'}},
    {...good,value:null},{...good,value:Promise.resolve('bad')},{...good,status:'limited'},
    {...receipt('missing'),missing:[]},{...receipt('unavailable'),value:1},
    {...good,diagnostics:[{}]},{...good,allowedOperations:['read','read']},
    {...good,value:readerRuntime.current!.context},null,undefined,'unknown']){
    fails(await readerRuntime.invokeAsync(operation,{}),'IMPLEMENTATION_INVALID');
  }
  fails(await readerRuntime.invokeAsync(operation,'throw'),'IMPLEMENTATION_REJECTED');
  answer=good;
  const deferred=readerRuntime.invokeAsync(operation,{});
  const second=value(await readerRuntime.prepare(base));
  value(readerRuntime.activate(second,value(readerRuntime.inspect(second,scope)),1));
  fails(await deferred,'STALE_GENERATION');
  const disposed=readerRuntime.invokeAsync(operation,{});readerRuntime.dispose();
  fails(await disposed,'CONTEXT_DISPOSED');

  const sync=await active(reader(x=>x,'result'));
  const limited={format:good.format,status:'unavailable',scope:{...good.scope,contextRef:sync.current!.binding.contextRef},
    diagnostics:[diagnostic('NO_DATA','','review')],requestId:'reader-denied',allowedOperations:[]};
  fails(sync.invoke(operation,limited),'NO_DATA');
  fails(sync.invoke(operation,{status:'ok'}),'IMPLEMENTATION_INVALID');
  sync.dispose();
  const asynchronous=await active(reader(async x=>x,'asyncValue'));
  assert.deepEqual(value(await asynchronous.invokeAsync(operation,custom)),custom);
  asynchronous.dispose();
  assert.throws(()=>createConfigurationRuntime(project,{clock,registrations:[{...plain,returns:{bad:'result'}}]}),/IMPLEMENTATION_INVALID/);

  const ctrl2=new AbortController();
  let rejecting=false;
  const stopping=createConfigurationRuntime(project,{clock,sha256,registrations:[plain],...riaConfigurationChecks,
    resourceRef:()=>{if(rejecting)ctrl2.abort();return 'asset-v1';}});
  const original=value(await stopping.prepare(base));
  value(stopping.activate(original,value(stopping.inspect(original,scope,{resourceRef:'asset-v1'})),0));
  const staged=value(await stopping.prepare(base));
  const inspected=value(stopping.inspect(staged,scope,{resourceRef:'asset-v1'}));
  rejecting=true;
  assert.equal(stopping.activate(staged,inspected,1,ctrl2.signal).status,'cancelled');
  assert.equal(stopping.generation,1);
  const committed=new AbortController();
  stopping.current!.context.onDispose(()=>committed.abort());
  assert.equal(value(stopping.activate(staged,inspected,1,committed.signal)).generation,2);
  assert(committed.signal.aborted);assert.equal(stopping.generation,2);stopping.dispose();
  console.log('operation receipts '+JSON.stringify(evidence));
}
run().catch(e=>{console.error(e);process.exitCode=1});
