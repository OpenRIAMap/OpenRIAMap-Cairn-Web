// Independent Moon host. Receives only named public modules plus this checked-in sample.
// The executable host owns its IO, widget callbacks and task store.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {setTimeout as later} from 'node:timers/promises';
const records=JSON.parse(readFileSync(new URL('./record-set.json',import.meta.url),'utf8'));
const world={id:'moon',enabled:true,default:true,numericCode:7,prefix:'M',label:{en:'Moon',zh:'月'}};
const clock={now:()=>0};
const sha=s=>createHash('sha256').update(s).digest('hex');
const config={
  schemaVersion:'cairnmap.config-package.v3',projectId:'sample',revision:1,contractRevision:27,
  packageId:'moon-local',registries:{},application:{worlds:[world],workflowAvailability:{moon:['mark']},
    modules:{items:[]},preferences:{language:'en',map:{dragging:true},toolbar:{}},
    buttons:{byWorld:{},fallback:[]},sources:{id:'local'}},
  nodes:[{nodeId:'landmark',path:{class:'landmark'},fields:[],geometryType:'Point',geometryProfiles:{Point:{enabled:true}}}],
  workflows:[{id:'mark',mode:'composed',
    steps:[{id:'pin',kind:'geometry',geometry:['Point'],outputId:'spot',controls:[]}],
    outputs:[{id:'spot',classification:{class:'landmark'},
      classificationGroup:{selectors:[{mode:'self',id:'mark',path:{class:'landmark'}}]},
      geometry:{selected:'Point'},assignments:[]}]}]
};
const text=JSON.stringify(config);
const base={packageId:config.packageId,projectId:config.projectId,contractRevision:27,revision:1,text,configSha256:sha(text)};
// Local acceptance is restricted to this exact sample. No arbitrary project is trusted.
const check=original=>JSON.stringify(original)===text?[]:[{code:'SAMPLE_MISMATCH',severity:'error',path:'/base',recoverability:'review'}];
const project={projectId:config.projectId,environmentId:'local',locale:'en',hostApiVersion:'1.0.0'};
const fail=(r,code)=>assert(r.status!=='ok'&&r.diagnostics.some(x=>x.code===code),JSON.stringify(r.diagnostics));
function ok(r){
  assert.equal(r?.status,'ok',JSON.stringify(r?.diagnostics));return r.value;
}
function contextFor(api,selection){
  const context=ok(api.createContext({...project,selection},{clock,worlds:[world],supportedOperations:selection}));
  return {context,worldId:'moon',contextRef:context.instanceId};
}
function close(binding){
  binding.context.dispose();
  assert(binding.context.disposed);
}
const query={mode:'road',worldId:'moon',start:{x:0,y:64,z:0},end:{x:100,y:64,z:0},estimates:false};
const workflowOps=['workflow.describe','workflow.evaluate','workflow.complete'];
const viewOps=['data.view.openView','data.view.query','data.view.lookup','data.view.close'];
const displayOps=['display.rules.describeLayer','display.rules.describeFeature','display.layout.layout','display.layout.hit'];
const params={native:true,settings:records.settings,shared:records.shared,tables:records.tables,language:'en',returns:[]};
const snapshot=contextRef=>({worldId:'moon',contextRef,scope:'all',sourceRef:'offline',worldVersion:1,snapshotRef:'s1'});
const slice=(ref,rows=records.records)=>({...snapshot(ref),format:'data.slice/1',records:rows,
  coverage:'complete',truncated:false,evidenceRefs:['local']});
const describe=(r,worldId)=>({worldId,id:r.ID});
function complete(name,result,register){
  const value=ok(result);
  assert.equal(result.scope.module+'.'+result.scope.operation,name);
  register?.(name,'ok');return value;
}

export async function formOnly(workflow,capture,register){
  const binding=contextFor(workflow,workflowOps);
  const assembler=workflow.createAssembler({
    now:clock.now,workflowWorld:()=>world,resolveWorkflowFields:(_,flow)=>flow,
    workflowClassificationGroup:()=>({paths:[{class:'landmark'}]}),
    outputAcceptsClassification:(_,output,choice)=>choice.class===output.classification.class,
    recordClassificationEligible:(_,choice,type)=>choice.class==='landmark'&&type==='Point',
    finalizeV3WorkflowRecord:(_,output,record,{geometry})=>({...record,ID:output.id,Type:'Points',
      CoordP:geometry.parts.map(p=>[p.x,p.y,p.z])})
  });
  const form=workflow.createWorkflow(binding,config,{resolve:x=>x,fields:()=>[],records:()=>[],date:x=>new Date(x),
    allowsParts:()=>false,assemble:assembler.assemble,prepare:(_,rows)=>rows.map(row=>row.record)});
  const task={worldId:'moon',contextRef:binding.contextRef,intent:'create',taskId:'t1',flowRef:'mark',
    locale:'en',evaluationTime:new Date(0).toISOString()};
  const input={inputs:{},captures:{},classifications:{}};
  try{
    assert.equal(complete('workflow.describe',form.describe('mark','create'),register).steps[0].id,'pin');
    if(capture)input.captures.spot={coordinates:[await capture()]};
    if(capture)complete('workflow.evaluate',form.evaluate(task,input),register);
    else fail(form.evaluate(task,input),'DEPENDENCY_MISSING');
    const response=form.complete(task,input);
    if(!capture){fail(response,'DEPENDENCY_MISSING');return response;}
    const row=complete('workflow.complete',response,register).records[0];
    assert.equal(row.World,'moon');assert.equal(row.Class,'landmark');return row;
  }finally{close(binding);}
}

export function showOnly(foundation,display,record,register){
  const binding=contextFor(foundation,displayOps);
  try{
    const {rules,layout}=display.createDisplay(binding);
    const layer=complete('display.rules.describeLayer',rules.describeLayer({worldId:'moon',
      layers:[{id:'places',order:3,visible:true,interactive:true}]},'places'),register);
    const state={viewRef:'s1',galleryRef:'symbols',zoom:8,mode:'browse',layer};
    const [x,y,z]=record.CoordP[0],anchor={x:128,y:128};
    const plan=complete('display.rules.describeFeature',rules.describeFeature({
      uid:record.ID,worldId:record.World,type:'Points',meta:{Class:record.Class},geometry:{x,y,z},
      rule:{name:'spot',display:{symbol:{enabled:true},label:{enabled:true},visibility:{minZoom:6},
        collision:{priority:500,role:'optional',allowHide:true,hidePolicy:'hide',allowOverlap:false,collideWith:['optionalLabel'],blocks:['optionalLabel']}}},
      label:{text:'Pin',placement:'E',offset:{x:2,y:0},candidatePlacement:'aroundAnchor'},
      symbol:{key:'marker',anchor:[8,8],size:[16,16],status:'ready'},card:{title:'Pin'}
    },state),register);
    assert(plan.visible&&plan.interactive);
    const frame=complete('display.layout.layout',layout.layout([plan],{...state,fontRef:'local',projectionRef:'flat',
      viewport:{x:256,y:256},items:[{uid:record.ID,anchor,glyphs:[{text:'Pin',size:{w:32,h:18}}]}]}),register);
    const picked=complete('display.layout.hit',layout.hit(frame,anchor),register);
    assert(JSON.stringify(picked).includes(record.ID));return {id:record.ID,point:{x,y,z}};
  }finally{close(binding);}
}

async function readSnapshot(binding,data,register){
  const grant={};
  let finish;
  const reader=data.createReader(binding,{approvedSource:grant,allows:s=>s.sourceRef==='offline',
    start:()=>({response:new Promise(resolve=>{finish=resolve;}),abort:()=>{}}),
    deadline:f=>{const timer=setTimeout(f,2000);return ()=>clearTimeout(timer);}});
  try{
    const expected=snapshot(binding.contextRef);
    const denied=await reader.read({},'all',expected);
    assert.equal(denied.status,'unavailable');assert(!finish);
    const pending=reader.read(grant,'all',expected);
    await later(1);
    assert.equal(typeof finish,'function');
    finish(slice(binding.contextRef));
    return complete('data.reader.read',await pending,register);
  }finally{reader.dispose();}
}
export async function routeOnly(foundation,data,navigation,start=query.start,register){
  const operations=register?['data.reader.read',...viewOps,...navigation.operations]:
    [...viewOps,'navigation.plan','navigation.road.buildRoad','navigation.road.routeRoad'];
  const binding=contextFor(foundation,operations);
  const views=data.createViews(binding,describe);
  const nav=navigation.createNavigation(binding,params);
  try{
    const source=register?await readSnapshot(binding,data,register):slice(binding.contextRef);
    const view=complete('data.view.openView',views.openView(source,undefined,'formal'),register);
    assert.equal(complete('data.view.lookup',view.lookup({id:'road-main'}),register).record.ID,'road-main');
    assert(complete('data.view.query',view.query({limit:1}),register).records.length===1);
    const route=complete('navigation.plan',await nav.plan({...query,start,travelMode:'WALK'},view),register);
    assert.equal(route.totalDistance,100);
    if(register){
      complete('navigation.explain',nav.explain(route.routeRef),register);
      const road=complete('navigation.road.buildRoad',nav.road.buildRoad(view),register);
      complete('navigation.road.routeRoad',await nav.road.routeRoad(road,'WALK',query),register);
      const rail=complete('navigation.rail.buildRail',nav.rail.buildRail(view),register);
      complete('navigation.rail.routeRail',await nav.rail.routeRail(rail,{...query,mode:'rail',
        start:{buildingId:'building-a'},end:{buildingId:'building-b'}},{auxiliaryRoad:true}),register);
      const tp=complete('navigation.teleport.buildTeleport',nav.teleport.buildTeleport(view),register);
      complete('navigation.teleport.routeTeleport',await nav.teleport.routeTeleport(tp,{...query,mode:'teleport',
        end:{x:1000,y:64,z:0}}),register);
    }
    view.close();assert(view.closed);register?.('data.view.close','closed');
    return route.totalDistance;
  }finally{nav.dispose();close(binding);}
}

function taskFiles(foundation,workflow,register){
  const selection=['workflow.session.save','workflow.session.resume','workflow.session.acceptPart',
    'workflow.external.describeSupport','workflow.external.invoke','workflow.external.resume'];
  const binding=contextFor(foundation,selection);
  const {contextRef}=binding;
  const task={contextRef,worldId:'moon',taskId:'demo-rail',flowRef:'survey',intent:'create',
    locale:'en',evaluationTime:'2026-10-07T00:00:00.000Z'};
  const progress={sessionId:'map-17',fields:{flag:{state:'value',value:false}},
    parts:[{partId:'leg-up',role:'rail-up',state:'open'}],geometryRefs:[],referenceRefs:[],pending:['leg-up']};
  let stored,disposed=false;
  try{
    const session=workflow.createSessions(binding,{
      hostId:'moon-host',dimensionId:'overworld',unit:'block',sha256:sha,verify:()=>false,
      matches:t=>t.worldId==='moon'&&t.contextRef===contextRef,supports:s=>!s.external,resolves:()=>false,
      current:id=>stored?.session.sessionId===id?stored:undefined,previous:()=>undefined,
      commit(prior,next){if(stored!==prior)return false;stored=next;return true;},
      dispatch:(s,id)=>s.parts.some(p=>p.partId===id)?{role:'rail-up',dimensionId:'overworld',unit:'block',
        axes:['x','y','z'],source:'block-centre',fields:[],worldId:'moon',minPoints:2,maxPoints:32}:undefined,
    });
    const saved=complete('workflow.session.save',session.save(task,progress),register);
    const reopened=complete('workflow.session.resume',session.resume(JSON.stringify(saved),task,'continue'),register);
    assert.equal(reopened.mode,'continue');
    const raw=JSON.stringify({format:'workflow.part/1',contextRef,sessionId:progress.sessionId,partId:'leg-up',
      baseRevision:saved.revision,resultId:'sample-1',role:'rail-up',source:'block-centre',
      axes:['x','y','z'],points:[[1,0,1],[2,0,2]]});
    complete('workflow.session.acceptPart',session.acceptPart(saved,raw,saved.revision,'confirm'),register);
    assert.equal(stored.session.revision,1);
    const info={flowRef:task.flowRef,intent:'create',implementationId:'survey-tool',stateFormat:'sample/1'};
    const request={task,direction:'send',level:'L1',input:{}};
    const unsupported=workflow.createExternal(binding,[],()=>false);
    fail(unsupported.invoke(request),'EXTERNAL_STATE_UNSUPPORTED');
    const ext=workflow.createExternal(binding,[{
      ...info,levels:{send:['L1'],takeover:['L2']},
      invoke:()=>({kind:'checkpoint',state:{count:2}}),
      resume:state=>{assert.equal(state.count,2);return {kind:'next',pending:[]};},dispose(){disposed=true;}
    }],()=>false);
    complete('workflow.external.describeSupport',ext.describeSupport(task.flowRef,'create','send'),register);
    const hand=complete('workflow.external.invoke',ext.invoke(request),register);
    complete('workflow.external.resume',ext.resume({implementationId:info.implementationId,stateFormat:info.stateFormat,state:hand.state},{...request,direction:'takeover',level:'L2'}),register);
  }finally{close(binding);}
  assert(disposed);
}

export async function exercise({foundation,configuration,workflow,display,navigation,data}){
  const names=Object.entries(configuration.operations).flatMap(([module,ops])=>ops.map(op=>module+'.'+op));
  assert.equal(names.length,36);
  const register=(name,state)=>{
    assert(names.includes(name),name);
    assert(!proof[name].called,name);proof[name].called=state;
  };
  const proof={};
  const lacking=configuration.createConfigurationRuntime({...project,selection:['validation.inspect']},{clock,sha256:async s=>sha(s)});
  const minimal=ok(await lacking.prepare(base));
  fail(lacking.inspect(minimal,{mode:'whole',worldIds:['moon'],operations:['validation.inspect'],objects:{},requireCompleteData:false}),'VALIDATOR_MISSING');
  lacking.dispose();
  for(const name of names){
    const selection=[name];
    const runtime=configuration.createConfigurationRuntime({...project,selection},{clock,check,sha256:async text=>sha(text)});
    const prepared=await runtime.prepare(base);
    assert(['limited','ok'].includes(prepared.status),name+' '+JSON.stringify(prepared.diagnostics));
    const report=runtime.inspect(prepared.value,{mode:'whole',worldIds:['moon'],operations:selection,objects:{},requireCompleteData:false});
    const activated=runtime.activate(prepared.value,report.value,0);
    const local=/^(context|configuration|settings|validation)\./.test(name);
    if(local){ok(prepared);ok(report);ok(activated);}
    else{
      assert.equal(prepared.status,'limited');fail(prepared,'DEPENDENCY_MISSING');
      assert.equal(report.status,'limited');assert.equal(report.value.canActivate,false);
      assert.equal(activated.status,'unavailable');
    }
    proof[name]={read:true,prepared:prepared.status,checked:report.status,activated:activated.status,
      dependency:prepared.diagnostics[0]?.code??null};
    runtime.dispose();
  }
  const context=contextFor(foundation,['context.resolveWorld','context.describeCapabilities','context.dispose']);
  register('context.createContext','ok');
  complete('context.resolveWorld',context.context.resolveWorld({by:'id',value:world.id},'read'),register);
  complete('context.describeCapabilities',context.context.describeCapabilities(),register);
  close(context);register('context.dispose','closed');
  const selection=['configuration.prepare','configuration.activate','validation.inspect','validation.explain','settings.resolveSettings','settings.diff'];
  const runtime=configuration.createConfigurationRuntime({...project,selection},{clock,check,sha256:async s=>sha(s)});
  try{
    const prepared=complete('configuration.prepare',await runtime.prepare(base),register);
    const inspect=runtime.inspect(prepared,{mode:'whole',operations:selection,objects:{},worldIds:['moon'],requireCompleteData:false});
    const report=complete('validation.inspect',inspect,register);
    complete('validation.explain',runtime.explain(report,'/application'),register);
    const installed=complete('configuration.activate',runtime.activate(prepared,report,0),register);
    const local=complete('settings.resolveSettings',runtime.resolveSettings(installed,{language:'zh'}),register);
    assert(complete('settings.diff',runtime.diff(runtime.current.settings,local),register).includes('preferences'));
  }finally{runtime.dispose();}
  assert.equal((await formOnly(workflow)).status,'missing');
  const feature=await formOnly(workflow,async()=>{await later(1);return {...query.start};},register);
  const displayed=showOnly(foundation,display,feature,register);
  assert.equal(await routeOnly(foundation,data,navigation),100);
  const distance=await routeOnly(foundation,data,navigation,displayed.point,register);
  taskFiles(foundation,workflow,register);
  assert(Object.values(proof).every(p=>p.called));
  assert.equal(Object.values(proof).filter(p=>p.dependency==='DEPENDENCY_MISSING').length,26);
  return {project:project.projectId,world:world.id,contract:config.contractRevision,
    configSha256:base.configSha256,point:displayed.id,distance,proof};
}
