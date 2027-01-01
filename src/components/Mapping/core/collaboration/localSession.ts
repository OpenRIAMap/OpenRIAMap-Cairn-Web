import {
  createSessions,isSession,isPart,partDrawing,text,attachment,
  type Dispatch,type SessionPort,type Input,type Stored,type Task,type Session,type Fields,type Part,type Attachment,
} from '@/core/workflow/index';
import {multipartGeometryFromSinglePath} from '@/core/geometry/multipartGeometry';
import {record,equal,keys,digest} from '@/core/configuration/material';
import type {Receipt} from '@/hosts/ria/unfinished';
import {ensure,sha256,json,newId,verifySource,attachmentKey,type Evidence} from './evidence';
import {withContext,isTask,isInput,evaluate,sameTask,type Environment,type LocalDraft,type Target} from './candidate';
import {cell,change,choice,present,absent,picked,scalar,setCell,type Selections,type Change} from './changes';

export interface Order extends Dispatch { contextRef:string;key:string;partId:string }
export interface Sheet {format:'local.order/1';task:Task;input:Input;session:Session;order:Order}
type Issued={order:Order;input:Input;revision:number};
export interface Hosting {
  stored:Stored;issued:Issued[];
  /** Keys must already be on the host's allow list. An incoming result cannot grant its own scope. */
  expected?:Attachment[];
  assets?:Record<string,Evidence>;
  overrides?:Fields;undo?:{stored:Stored;input:Input;overrides?:Fields};
}
export interface Working extends LocalDraft {
  host?:Hosting;recheck?:string[];copies?:import('./derivation').CopyRecord[];
}
function fieldsFrom(input:Input):Fields{
  return Object.fromEntries(Object.entries(input.inputs).map(([k,value])=>[k,{state:'value',value}]));
}
function progress(session:Session,input:Input){
  const {sessionId,parts,pending,geometryRefs,referenceRefs}=session;
  return {sessionId,parts,pending,geometryRefs,referenceRefs,fields:fieldsFrom(input)};
}
export function isOrder(doc:unknown):doc is Sheet {
  if(!record(doc)||!keys(doc,['format','task','input','session','order'])||doc.format!=='local.order/1'||
    !isSession(doc.session)||!isTask(doc.task)||!isInput(doc.input)||!sameTask(doc.task,doc.session))return false;
  const {order:o,task:t,session:s}=doc;
  return record(o)&&keys(o,['contextRef','key','partId','role','worldId','unit','dimensionId','minPoints','maxPoints','axes','source','fields'])&&
    o.contextRef===t.contextRef&&o.worldId===t.worldId&&text(o.key)&&o.dimensionId==='minecraft:overworld'&&o.unit==='block'&&
    o.source==='world'&&equal(o.axes,['x','y','z'])&&Array.isArray(o.fields)&&o.fields.every(text)&&new Set(o.fields).size===o.fields.length&&
    Number.isSafeInteger(o.minPoints)&&Number.isSafeInteger(o.maxPoints)&&Number(o.minPoints)>=1&&Number(o.minPoints)<=Number(o.maxPoints)&&Number(o.maxPoints)<=10000&&
    s.parts.some(p=>p.partId===o.partId&&p.role===o.role&&p.state==='open'&&s.pending.includes(p.partId));
}
function orderFor(task:Task,target:Target,fields:string[],partId:string):Order{
  return {worldId:task.worldId,dimensionId:'minecraft:overworld',contextRef:task.contextRef,unit:'block',partId,
    role:fields.length?'single-feature':target.role,axes:['x','y','z'],key:target.key,source:'world',minPoints:target.min,maxPoints:target.max,fields};
}
function sheetFor(draft:Working,partId:string):Sheet {
  const host=draft.host;
  ensure(host,'请先在本机保存主持任务。');
  const {session}=host.stored;
  const issue=host.issued.find(r=>r.order.partId===partId);
  ensure(issue&&session.pending.includes(partId),'本分派已处理或不属于此任务。');
  ensure(issue.revision===session.revision,'STALE_PART · 原单已过期，请按最新版本重新分派。');
  return structuredClone({format:'local.order/1',task:draft.task,session,order:issue.order,input:issue.input});
}
export function exportOrder(env:Environment,draft:Working,id:string,hostId:string):Sheet{
  const item=sheetFor(draft,id);
  ensure(item.session.hostId===hostId,'主持权已变更。');
  validateIssued(env,item);
  return item;
}
export function validateIssued(env:Environment,doc:Sheet){
  ensure(isOrder(doc),'分派范围、世界、维度、轴、单位、角色或任务不符。');
  const ev=evaluate(env,doc.task,doc.input);
  const o=doc.order,target=ev.targets.find(t=>t.key===o.key);
  ensure(target&&o.fields.every(k=>ev.fields.includes(k))&&equal(o,orderFor(doc.task,target,o.fields,o.partId)),'分派范围与流程不符。');
}
export async function supply(host:Hosting,descriptor:Attachment,file:Evidence):Promise<Hosting>{
  ensure(attachment(descriptor)&&host.expected?.some(x=>equal(x,descriptor)),'请从原任务指定缺件槽。');
  ensure(file.size===descriptor.byteLength&&file.sha256===descriptor.sha256&&file.bytes.type===descriptor.mediaType,'附件类型、摘要或长度不符。');
  await verifySource(file);
  return {...host,assets:{...host.assets,[attachmentKey(descriptor.ref,file.sha256)]:file}};
}
async function sandbox<T>(env:Environment,draft:Working,hostId:string,raw:string,
  run:(api:ReturnType<typeof createSessions>,current:()=>Stored|undefined)=>T){
  const {host,task}=draft;
  const materials=new Map<string,string>();
  for(const data of new Set([raw,...Object.values(host?.stored.originals??{}),...Object.values(host?.undo?.stored.originals??{})]))
    materials.set(data,await sha256(data));
  for(const f of Object.values(host?.assets??{}))await verifySource(f);
  let state=host?.stored;
  return withContext(env,task,binding=>{
    const port:SessionPort={
      hostId,sha256:data=>materials.get(data)??'',
      current:id=>state?.session.sessionId===id?state:undefined,
      commit:(prior,next)=>{if(prior!==state)return false;state=next;return true},
      previous:()=>host?.undo?.stored,matches:s=>sameTask(task,s),
      dispatch:(_,id)=>host?.issued.find(o=>o.order.partId===id)?.order,
      dimensionId:'minecraft:overworld',unit:'block',
      verify:descriptor=>{
        const file=host?.assets?.[attachmentKey(descriptor.ref,descriptor.sha256)];
        return !!file&&host?.expected?.some(x=>equal(x,descriptor))===true&&file.sha256===descriptor.sha256&&
          file.size===descriptor.byteLength&&file.bytes.type===descriptor.mediaType;
      },
      resolves:()=>false,supports:s=>!s.external
    };
    return run(createSessions(binding,port),()=>state);
  });
}
export function sessionText(s:Session){return JSON.stringify(s,null,2)}
export async function resumeHost(env:Environment,draft:Working,hostId:string,raw:string,receipt?:Receipt):Promise<Working>{
  const s=json(raw);
  ensure(isSession(s)&&sameTask(draft.task,s)&&s.hostId===hostId,'请由原端提供有效的主持、让渡和原输入记录。');
  const host=draft.host;
  ensure(host&&host.issued.length===s.parts.length,'缺少本机分派记录，请回原端继续。');
  if(receipt){
    // Only a host-provided, verified transfer can replace a foreign journal. Never constructed from a file.
    ensure(receipt.released&&receipt.targetHost===hostId&&receipt.sourceHost===host.stored.session.hostId&&receipt.sourceHost!==hostId&&
      receipt.sessionId===s.sessionId&&receipt.priorRevision===host.stored.session.revision&&receipt.priorRevision+1===s.revision&&
      receipt.digest===await sha256(raw)&&equal(receipt.stored.session,s)&&equal(receipt.stored.originals,host.stored.originals)&&
      equal({...host.stored.session,hostId,revision:s.revision},s),'主持端让渡凭据不完整。');
  }else ensure(sessionText(host.stored.session)===raw,'本机保存的会话原文不符，请取回原版本。');
  const local=receipt?{...draft,host:{...host,stored:receipt.stored,undo:undefined}}:draft;
  return sandbox(env,local,hostId,raw,api=>{
    const result=api.resume(raw,local.task,'continue');
    ensure(result.status==='ok'&&result.value.mode==='continue',result.diagnostics[0]?.code??'主持记录不满足恢复条件。');
    const normalized=Object.fromEntries(Object.entries({...s.fields,...host.overrides}).filter(([,v])=>v.state!=='unset'));
    ensure(equal(normalized,fieldsFrom(local.input)),'本机输入与保存记录不符。');
    for(const item of s.parts){
      const issue=host.issued.find(i=>i.order.partId===item.partId);
      ensure(issue&&issue.order.role===item.role,'缺少原分派单。');
      if(item.state==='confirmed'){
        const ok=api.confirmedPart(s,item.partId);
        ensure(ok.status==='ok'&&equal(local.input.captures[issue.order.key],partDrawing(ok.value)),'已接收采集原文和当前轨迹不符。');
      }
    }
    evaluate(env,local.task,local.input);
    return local;
  });
}

export async function dispatch(env:Environment,draft:Working,hostId:string,requests:{key:string;fields:string[]}[],reissue=false):Promise<Working>{
  const {task,input,host}=draft;
  ensure(text(hostId)&&requests.length&&new Set(requests.map(r=>r.key)).size===requests.length,'请选择不重复的采集目标。');
  if(host)await resumeHost(env,draft,hostId,sessionText(host.stored.session));
  const ev=evaluate(env,task,input);
  const orders=requests.map(({key,fields})=>{
    const target=ev.targets.find(v=>v.key===key);
    ensure(target&&fields.every(k=>ev.fields.includes(k))&&new Set(fields).size===fields.length,'未获准的字段或采集槽。');
    const old=host?.issued.find(o=>o.order.key===key);
    ensure(!host||old&&host.stored.session.pending.includes(old.order.partId)&&equal(old.order.fields,fields),'不能变更原派单范围或覆盖已确认项。');
    return orderFor(task,target,fields,old?.order.partId??newId());
  });
  if(host&&!reissue){
    orders.forEach(o=>exportOrder(env,draft,o.partId,hostId));
    return draft;
  }
  return sandbox(env,draft,hostId,'',(api,get)=>{
    const s=host?.stored.session;
    const start={sessionId:task.taskId,fields:fieldsFrom(input),parts:orders.map(o=>({partId:o.partId,role:o.role,state:'open' as const})),
      pending:orders.map(o=>o.partId),geometryRefs:[],referenceRefs:[]};
    const pending=s?s.pending:start.pending;
    ensure(!host||orders.length===pending.length,'请按当前版本一起重派所有待办。');
    const ok=api.save(task,s?progress(s,input):start,undefined,s?.revision);
    ensure(ok.status==='ok'&&get(),ok.diagnostics[0]?.code??'分派保存失败。');
    const issued=[...host?.issued.filter(i=>!pending.includes(i.order.partId))??[],...orders.map(order=>({order,input:structuredClone(input),revision:ok.value.revision}))];
    return {...draft,host:{...host,stored:get()!,issued,undo:undefined,overrides:undefined}};
  });
}

export async function saveFields(env:Environment,draft:Working,hostId:string,input:Input):Promise<Working>{
  const {host}=draft;
  input=structuredClone(input);
  evaluate(env,draft.task,input);
  if(!host)return {...draft,input:structuredClone(input)};
  const s=host.stored.session;
  await resumeHost(env,draft,hostId,sessionText(s));
  for(const i of s.parts.filter(p=>p.state==='confirmed')){
    const key=host.issued.find(item=>item.order.partId===i.partId)!.order.key;
    const candidate=input.captures[key],prior=draft.input.captures[key];
    if(candidate?.geometry&&prior&&!prior.geometry&&equal(candidate.geometry,
      multipartGeometryFromSinglePath(candidate.geometry.type,prior.coordinates))&&equal(candidate.coordinates,prior.coordinates)){
      input.captures[key]=prior;
    }
    ensure(equal(input.captures[key],prior),'已确认的采集不可暗改，请先撤销回填，再重新分派。');
  }
  return sandbox(env,draft,hostId,'',(api,get)=>{
    const result=api.save(draft.task,progress(s,input),undefined,s.revision);
    ensure(result.status==='ok',result.diagnostics[0]?.code??'保存失败。');
    return {...draft,input:structuredClone(input),host:{...host,stored:get()!,overrides:undefined,undo:undefined}};
  });
}
export interface ReturnPlan {changes:Change[];replay:boolean;part:Part;digest:string}
function partChanges(draft:Working,p:Part,o:Order,base:Input):Change[]{
  const group=o.key+' · '+p.role;
  const rows:Change[]=[];
  const drawing=partDrawing(p);
  const prior=cell(draft.input.captures,o.key);
  rows.push(change(group,o.key,'geometry',prior,present(drawing),cell(base.captures,o.key),{
    proposal:!prior.present||equal(prior.value,drawing)?'B':undefined,note:'选择保留本地轨迹将保留待办，并要求重新分派。'}));
  for(const [key,value] of Object.entries(p.fields??{})){
    const a=cell(draft.input.inputs,key),b=value.state==='unset'?absent:present(value.value);
    rows.push(change(group,key,'field',a,b,cell(base.inputs,key),{manual:scalar(a)||scalar(b),
      proposal:equal(a,b)?'A':!a.present&&b.present?'B':undefined,note:value.state==='unset'?'回传明确要求清空':'原回执与本地选择分别保留'}));
  }
  return rows;
}
async function project(env:Environment,draft:Working,hostId:string,raw:string,selections?:Selections):Promise<{draft:Working;plan:ReturnPlan}>{
  const p=json(raw),host=draft.host;
  ensure(isPart(p)&&host&&p.sessionId===host.stored.session.sessionId,'分项无效或缺少该任务的本机主持记录。');
  const s=host.stored.session;
  await resumeHost(env,draft,hostId,sessionText(s));
  const hash=await sha256(raw),issue=host.issued.find(i=>i.order.partId===p.partId);
  ensure(issue&&digest(hash),'请取回对应分派记录。');
  const o=issue.order;
  const replay=s.accepted.find(r=>r.resultId===p.resultId);
  if(replay){
    ensure(replay.sha256===hash&&replay.partId===p.partId&&host.stored.originals[hash]===raw,'PART_CONFLICT · 同一结果号对应了不同原文。');
    return {draft,plan:{changes:[],part:p,replay:true,digest:hash}};
  }
  ensure(p.baseRevision===issue.revision&&s.revision===issue.revision,'STALE_PART · 保留原回传，按最新版本重新分派，请采集人复核后重交。');
  validateIssued(env,sheetFor(draft,p.partId));
  ensure((o.role==='single-feature')===!!Object.keys(p.fields??{}).length,'字段分派须回填获准字段，纯采集不接受夹带字段。');
  ensure(!p.attachments?.some(a=>!host.expected?.some(x=>equal(x,a))),'附件不在原分派范围。');
  ensure(new Set(p.attachments?.map(a=>a.ref)).size===(p.attachments??[]).length,'附件槽重复。');
  return sandbox(env,draft,hostId,raw,(api,get)=>{
    const result=api.acceptPart(s,raw,s.revision,'preview');
    ensure(result.status==='ok',result.diagnostics[0]?.code??'分派不匹配。');
    const changes=partChanges(draft,p,o,issue.input);
    const plan={changes,part:p,replay:false,digest:hash};
    const rawInput=structuredClone(draft.input);
    rawInput.captures[o.key]=partDrawing(p);
    for(const [key,value] of Object.entries(p.fields??{}))setCell(rawInput.inputs,key,value.state==='unset'?absent:present(value.value));
    evaluate(env,draft.task,rawInput);
    if(!selections)return {draft,plan};
    const input=structuredClone(rawInput);
    const overrides:Fields={...host.overrides};
    for(const row of changes){
      const chosen=picked(row,selections);
      if(row.kind==='geometry'){
        if(choice(row,selections)?.side==='A'&&!equal(row.a,row.b))
          throw Error('本地轨迹已保留。分项仍待办，请重新分派。');
      }else{
        setCell(input.inputs,row.field,chosen);
        if(!equal(chosen,row.b))overrides[row.field]=chosen.present?{state:'value',value:chosen.value}:{state:'unset'};
        else delete overrides[row.field];
      }
    }
    const recheck=evaluate(env,draft.task,input).pending;
    const accepted=api.acceptPart(s,raw,s.revision,'confirm');
    ensure(accepted.status==='ok'&&!accepted.value.replay,accepted.diagnostics[0]?.code??'回执冲突。');
    return {draft:{...draft,recheck,input,host:{...host,stored:get()!,overrides,
      undo:{stored:host.stored,input:draft.input,overrides:host.overrides}}},plan};
  });
}
export async function previewPart(env:Environment,draft:Working,hostId:string,raw:string){
  return (await project(env,draft,hostId,raw)).plan;
}
export async function acceptPart(env:Environment,draft:Working,hostId:string,raw:string,preview:ReturnPlan,decisions:Selections){
  const result=await project(env,draft,hostId,raw,decisions);
  ensure(equal(preview,result.plan)||result.plan.replay&&preview.digest===result.plan.digest,'预览已过期。');
  return result.draft;
}
export async function undoPart(env:Environment,draft:Working,hostId:string):Promise<Working>{
  const host=draft.host,undo=host?.undo;
  ensure(host&&undo,'没有可撤销的最近一次回填。');
  await resumeHost(env,draft,hostId,sessionText(host.stored.session));
  return sandbox(env,draft,hostId,'',(api,get)=>{
    const current=host.stored.session;
    const result=api.undoLast(current,current.revision,true);
    ensure(result.status==='ok',result.diagnostics[0]?.code??'无法复原。');
    return {...draft,input:undo.input,recheck:evaluate(env,draft.task,undo.input).pending,
      host:{...host,stored:get()!,undo:undefined,overrides:undo.overrides}};
  });
}
/** Original host only. The older OpenRiaMap order does not carry a Web capture key.
 * Never invent that key or pass the embedded session to the ordinary editor. */
export function externalOrder(env:Environment,doc:unknown){
  if(!record(doc)||doc.format!=='local.order/1'||!isTask(doc.task))return;
  const t=doc.task,flow=env.config.workflows.find(f=>f.id===t.flowRef);
  if(!flow?.external)return;
  ensure(keys(doc,['format','task','input','session','order'])&&isInput(doc.input)&&isSession(doc.session)&&
    sameTask(t,doc.session)&&record(doc.order),'专用分派单缺少原输入或会话。');
  const o=doc.order,s=doc.session;
  ensure(t.intent==='create'&&t.contextRef===env.contextRef&&t.worldId===env.worldId&&
    env.config.application?.workflowAvailability?.[t.worldId]?.includes(t.flowRef)&&
    (doc.input.inputs.World===undefined||doc.input.inputs.World===t.worldId)&&
    (flow.external.version??1)===1,'请按原配置、世界、编辑意图和专用组件打开分派单。');
  ensure(keys(o,['partId','role','axes','fields','unit','source','worldId','contextRef','dimensionId','minPoints','maxPoints'],['key'])&&
    s.parts.length===1&&s.parts[0].role===o.role&&s.parts[0].state==='open'&&s.parts[0].partId===o.partId&&
    s.pending.length===1&&s.pending[0]===o.partId&&o.contextRef===t.contextRef&&o.worldId===t.worldId&&o.source==='world'&&
    o.dimensionId==='minecraft:overworld'&&o.unit==='block'&&equal(o.axes,['x','y','z'])&&equal(o.fields,[]),
    '专用分派方向、角色、坐标或待办不匹配。');
  const key=flow.external.componentKey;
  if(key==='railwayWorkflow'){
    ensure((o.role==='up'||o.role==='down')&&o.minPoints===2&&o.maxPoints===10000&&s.sessionId===t.taskId,
      '上行、下行须按原分派分别采集。');
    return '铁路'+(o.role==='up'?'上行':'下行')+'轨迹 · '+String(o.partId)+' · 请在 OpenRiaMap 对应方向采集，交回 workflow.part/1。线路组仍由原端主持。';
  }
  if(key==='tradePointWorkflow'){
    ensure(o.role==='marker'&&o.minPoints===1&&o.maxPoints===1,'交易点只接受已分派的单点，不接受交易字段。');
    return '交易点 · 单点 · 请向原主持端交回 workflow.part/1。专用交易明细须在原端继续。';
  }
  throw Error('车站或专用组件缺少已核保存点，须在原应用按原分派继续。');
}
