import {enabled} from '../../core/foundation/workflowAvailability';
import {isPart,type Session} from '../../core/workflow/exchange';
import type {createSessions} from '../../core/workflow/session';
import {copy,equal,record,readJson} from '../../core/configuration/material';
import type {ConfigPackageV3} from '../../core/foundation/types';
import {createExternal,type Implementation,type Request,type Support} from '../../core/workflow/external';
import type {Binding,RecordData,Task} from '../../core/workflow/operation';
import {confirmedTrades} from './workflowParts';
import {createTrpExternalEditSession,prepareTrpExternalEdit} from '../../configStudio/trpExternalEditing';
import {riaWorkflowRules} from './workflow';

export interface RiaHandoffPort {
  // Verified associated group or a private wizard draft. Never accept rows from request.input.
  group(request:Request):RecordData[];
  /** The single task owner resolves the journal. No caller-supplied session or raw record is trusted. */
  pointSession?(task:Task):{journal:ReturnType<typeof createSessions>;session:Session}|undefined;
  outputIds?(request:Request,rows:RecordData[]):string[];
  validate(request:Request,rows:RecordData[]):boolean;
  // The owner supplies pending roles only after checking the dispatched and received parts.
  pending(task:Task):string[];
  // Resolve against the trusted local task journal and the exact original (including OID and digest).
  confirmed(task:Task,state:RecordData):boolean;
  original(task:Task):{row:RecordData;others:RecordData[];actor:string};
}
export function createRiaHandoff(binding:Binding,config:ConfigPackageV3,port:RiaHandoffPort){
  if(binding.context.projectId!==config.projectId)throw Error('CONTEXT_MISMATCH');
  const plugins:Implementation[]=[];
  for(const flow of config.workflows){
    if(flow.mode!=='external'||!flow.external)continue;
    const key=flow.external.componentKey,edit=flow.external.purpose==='edit';
    const trade=key==='tradePointEditor'||key==='tradePointWorkflow';
    if(!trade&&key!=='railwayWorkflow'&&key!=='stationWorkflow')continue;
    if(edit!==(key==='tradePointEditor')||(flow.external.version??1)!==1)continue;
    if(!enabled(config,binding.worldId,flow.id,edit?'edit':'create'))continue;
    const levels:Support['levels']=trade?
      edit?{send:['L0','L2'],receive:['L0'],takeover:['L2']}:
      {send:['L0','L1','L2'],receive:['L0','L1'],takeover:['L2']}:
      {send:['L0','L1'],receive:['L0','L1']};
    function point(task:Task){
      if(!trade||edit)return;
      const bound=port.pointSession?.(task);
      if(!bound)return;
      const {session:s}=bound;
      if(s.taskId!==task.taskId||s.flowRef!==task.flowRef||s.contextRef!==task.contextRef||s.intent!==task.intent||
        s.worldId!==task.worldId||s.locale!==task.locale||s.evaluationTime!==task.evaluationTime||
        s.parts.length!==1||s.parts[0].role!=='marker')throw Error('POINT_BINDING_MISMATCH');
      return bound;
    }
    function group(request:Request){
      const rows=port.group(request);
      const owner=point(request.task);
      if(!owner)return rows;
      const {session,journal}=owner;
      const result=journal.confirmedPart(session,session.parts[0].partId);
      if(result.status!=='ok'||result.value.points.length!==1||result.value.axes.length!==3||
        session.pending.length||rows.length!==1||rows[0].Class!=='TRP')throw Error('POINT_REQUIRED');
      return [{...rows[0],CoordP:copy(result.value.points)}];
    }
    const verify=(task:Task,state:RecordData)=>{
      if(!trade||!confirmedTrades(state.Trade)||!equal(state.task,task)||!port.confirmed(task,state))
        throw Error('CHECKPOINT_MISMATCH');
    };
    plugins.push({
      flowRef:flow.id,intent:edit?'edit':'create',implementationId:'ria/'+key,stateFormat:trade?'ria.trade/1':'ria.rail/1',levels,
      invoke(request){
        if(trade&&request.level==='L1'){
          const owner=point(request.task);
          const {partText,decision}=request.input;
          if(!owner||typeof partText!=='string')throw Error('POINT_REQUIRED');
          const {session,journal}=owner;
          const part=readJson(partText);
          if(!isPart(part)||part.role!=='marker'||part.points.length!==1||part.axes.length!==3||
            part.partId!==session.parts[0].partId||Object.keys(part.fields??{}).length)throw Error('POINT_INVALID');
          const action=request.direction==='send'?'preview':decision;
          if(action!=='confirm'&&action!=='preview'&&action!=='cancel')throw Error('DECISION_REQUIRED');
          const result=journal.acceptPart(session,partText,session.revision,action);
          if(result.status!=='ok')throw Error(result.diagnostics[0]?.code??'POINT_INVALID');
          const next=result.value.session;
          return {kind:'next',pending:next.pending,revision:next.revision,replay:result.value.replay,
            ...(request.direction==='send'?{partText}:{})};
        }
        if(request.level==='L1')return {kind:'next',pending:port.pending(request.task)};
        if(request.level==='L2'){
          const state={task:request.task,Trade:request.input.Trade};
          verify(request.task,state);
          return {kind:'checkpoint',state};
        }
        const records=group(request);
        const outputIds=trade?['trp-point']:port.outputIds?.(request,records);
        return {kind:'candidate',records,...(outputIds?{outputIds}:{})};
      },
      resume(state,request){
        const {task}=request;
        verify(task,state);
        if(!edit){
          // Reconstruct the other fields and geometry from a trusted wizard draft.
          const rows=group(request);
          if(rows.length!==1||!record(rows[0])||rows[0].Class!=='TRP')throw Error('DEPENDENCY_MISSING');
          return {kind:'candidate',outputIds:['trp-point'],records:[{...rows[0],Trade:copy(state.Trade)}]};
        }
        const source=port.original(task);
        const session=createTrpExternalEditSession(config,flow,source.row);
        session.values.Trade=copy(state.Trade);
        const updated=prepareTrpExternalEdit(config,flow,session,session.originalGeometry,task.worldId,
          source.actor,source.others,riaWorkflowRules(config).date(task.evaluationTime));
        return {kind:'candidate',outputIds:['trp-point'],records:[updated]};
      }
    });
  }
  return createExternal(binding,plugins,(request,rows)=>port.validate(request,rows));
}
