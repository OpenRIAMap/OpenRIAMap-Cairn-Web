import {copy,equal,record} from '../../core/configuration/material';
import type {ConfigPackageV3} from '../../core/foundation/types';
import {createExternal,type Implementation,type Request,type Support} from '../../core/workflow/external';
import type {Binding,RecordData,Task} from '../../core/workflow/operation';
import {confirmedTrades} from './workflowParts';
import {createTrpExternalEditSession,prepareTrpExternalEdit} from '../../configStudio/trpExternalEditing';
import {riaWorkflowRules} from './workflow';

export interface RiaHandoffPort {
  // Verified associated group or a private wizard draft. Never accept rows from request.input.
  group(request:Request):RecordData[];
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
    const levels:Support['levels']=trade?
      {send:['L0','L2'],receive:['L0'],takeover:['L2']}:
      {send:['L0','L1'],receive:['L0','L1']};
    const verify=(task:Task,state:RecordData)=>{
      if(!trade||!confirmedTrades(state.Trade)||!equal(state.task,task)||!port.confirmed(task,state))
        throw Error('CHECKPOINT_MISMATCH');
    };
    plugins.push({
      flowRef:flow.id,intent:edit?'edit':'create',implementationId:'ria/'+key,stateFormat:trade?'ria.trade/1':'ria.rail/1',levels,
      invoke(request){
        if(request.level==='L1')return {kind:'next',pending:port.pending(request.task)};
        if(request.level==='L2'){
          const state={task:request.task,Trade:request.input.Trade};
          verify(request.task,state);
          return {kind:'checkpoint',state};
        }
        return {kind:'candidate',records:port.group(request)};
      },
      resume(state,request){
        const {task}=request;
        verify(task,state);
        if(!edit){
          // Reconstruct the other fields and geometry from a trusted wizard draft.
          const rows=port.group(request);
          if(rows.length!==1||!record(rows[0])||rows[0].Class!=='TRP')throw Error('DEPENDENCY_MISSING');
          return {kind:'candidate',records:[{...rows[0],Trade:copy(state.Trade)}]};
        }
        const source=port.original(task);
        const session=createTrpExternalEditSession(config,flow,source.row);
        session.values.Trade=copy(state.Trade);
        const updated=prepareTrpExternalEdit(config,flow,session,session.originalGeometry,task.worldId,
          source.actor,source.others,riaWorkflowRules(config).date(task.evaluationTime));
        return {kind:'candidate',records:[updated]};
      }
    });
  }
  return createExternal(binding,plugins,(request,rows)=>port.validate(request,rows));
}
