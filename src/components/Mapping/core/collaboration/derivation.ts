import {equal} from '@/core/configuration/material';
import type {Input} from '@/core/workflow/index';
import {change,cell,picked,scalar,setCell,type Change,type Selections} from './changes';
import {evaluate,isCandidate,sameTask,type Candidate,type Environment} from './candidate';
import {asText,ensure,identify,json,newId,verifySource,type Evidence} from './evidence';
import type {Working} from './localSession';

/** Local record only. Never add lineage, a receipt or host credentials to a v1 candidate. */
export interface CopyRecord {
  source:Evidence;
  parent:string;
  origin:string;
  ticket:string;
  used?:string;
}
type Section=keyof Input;
export interface DraftComparison {
  changes:Change[];
  sections:Section[];
  basis:string;
  same:string[];
}
async function original(d:Working) {
  await verifySource(d.origin);
  const received=json((await asText(d.origin.bytes)).trim());
  ensure(isCandidate(received)&&equal(received.input,d.initial)&&
    sameTask({...received.task,taskId:d.task.taskId},d.task),'本机原候选、首份输入或任务范围不符。');
  return received;
}

export async function branch(env:Environment,d:Working):Promise<Working>{
  ensure(!d.host,'主持中的任务请使用原分派。');
  await original(d);
  const ticket=newId();
  const outgoing:Candidate={format:'local.candidate/1',task:{...d.task,taskId:ticket},input:structuredClone(d.input)};
  evaluate(env,outgoing.task,outgoing.input);
  const source=await identify(new File([JSON.stringify(outgoing,null,2)],'copy-'+ticket+'.json',{type:'application/json'}));
  const copy={source,parent:d.task.taskId,origin:d.origin.sha256,ticket};
  return {...d,copies:[...d.copies??[],copy]};
}
export async function proposal(env:Environment,d:Working):Promise<Candidate>{
  ensure(!d.host,'请回填原分派，不得将主持记录转换为协作候选。');
  const received=await original(d);
  evaluate(env,received.task,d.input);
  return {format:'local.candidate/1',task:received.task,input:structuredClone(d.input)};
}
export async function compareDrafts(env:Environment,d:Working,b:Candidate):Promise<DraftComparison|undefined>{
  const issue=d.copies?.find(c=>c.ticket===b.task.taskId);
  if(!issue||d.host)return;
  ensure(!issue.used,'该副本已有接收记录。请另发一份最新副本。');
  await original(d);
  await verifySource(issue.source);
  const baseline=json(await asText(issue.source.bytes));
  ensure(!d.host&&issue.parent===d.task.taskId&&issue.origin===d.origin.sha256&&isCandidate(baseline)&&
    sameTask(baseline.task,b.task)&&sameTask({...b.task,taskId:d.task.taskId},d.task),'分发关系或原件不符，请重新导出。');
  for(const [task,input] of [[d.task,d.input],[b.task,b.input],[baseline.task,baseline.input]] as const)evaluate(env,task,input);
  const changes:Change[]=[],sections:Section[]=[],same:string[]=[];
  const groups:Record<Section,string>={inputs:'输入',captures:'采集',references:'引用',classifications:'分类'};
  for(const scope of Object.keys(groups) as Section[]){
    const basis=baseline.input[scope]??{},left=d.input[scope]??{},right=b.input[scope]??{};
    const keys=new Set([...Object.keys(basis),...Object.keys(left),...Object.keys(right)]);
    for(const key of keys){
      const a=cell(left,key),other=cell(right,key),base=cell(basis,key);
      if(equal(a,other)){
        if(!equal(a,base))same.push(groups[scope]+' · '+key);
        continue;
      }
      ensure(scope!=='inputs'||key!=='World','无法改变工作流所属世界。');
      const kind=scope==='inputs'?'field':scope==='captures'?'geometry':scope==='references'?'reference':'classification';
      const row=change(groups[scope],key,kind,a,other,base,{
        manual:kind==='field'&&key!=='actor'&&(scalar(a)||scalar(other)),
        note:'只采用本项内容，保留 A 的任务、来源和进度。'});
      // Missing data is not a deletion instruction. Branch-dependent changes need an explicit decision.
      if(!a.present||!other.present||kind==='classification'||kind==='reference'||key==='actor')delete row.proposal;
      changes.push(row);
      sections.push(scope);
    }
  }
  return {changes,sections,basis:issue.source.sha256,same};
}

export async function mergeDrafts(env:Environment,d:Working,b:Candidate,source:Evidence,shown:DraftComparison,selections:Selections):Promise<Working>{
  await verifySource(source);
  ensure(equal(json((await asText(source.bytes)).trim()),b),'建议内容与原文件不符。');
  const plan=await compareDrafts(env,d,b);
  ensure(plan&&equal(plan,shown)&&plan.changes.length,'候选或比较依据已变化，请重新预览。');
  const input=structuredClone(d.input);
  for(const [i,row] of plan.changes.entries()){
    const section=plan.sections[i];
    const group=input[section]??(input.references={});
    setCell(group,row.field,picked(row,selections));
  }
  const after=evaluate(env,d.task,input);
  return {...d,input,recheck:after.pending,copies:d.copies?.map(c=>c.ticket===b.task.taskId?{...c,used:source.sha256}:c)};
}
