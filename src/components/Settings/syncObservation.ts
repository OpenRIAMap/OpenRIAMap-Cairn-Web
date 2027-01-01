import type {DataSyncStatus} from './dataSnapshotSync';

export interface ReadIssue {
  order:number;
  task?:string;
  at:number;
  diagnosticId?:string;
  message:string;
  status?:number;
  transient:boolean;
}
export interface Observation {
  snapshot?:DataSyncStatus;
  received?:number;
  issue?:ReadIssue;
  history:ReadIssue[];
}
function scope(s:DataSyncStatus) {
  const {owner,repository,branch,projectId,authorityGroupId}=s.scope;
  return JSON.stringify([owner,repository,branch,projectId,authorityGroupId]);
}
function contains(s:DataSyncStatus,id:string) {
  return s.current?.jobId===id || s.lastSuccess?.jobId===id ||
    s.waiting.some(j=>j.jobId===id)||s.recent.some(j=>j.jobId===id);
}

/** One instance per signed-in source. The read clock is separate from the
 * server queue revision, job attempt count and unresolved write identities. */
export class SyncObservation {
  private order=0;
  private state:Observation={history:[]};
  begin(){return ++this.order;}
  cancel(){++this.order;}
  latest(order:number){return this.order===order;}
  success(order:number,value:DataSyncStatus,at=Date.now()) {
    if(!this.latest(order))return;
    const {snapshot,issue,history}=this.state;
    if(!value || value.schemaVersion!=='openriamap.data-snapshot-sync-status.v1' || !value.scope ||
       !Array.isArray(value.waiting) || !Array.isArray(value.recent) ||
       !Number.isSafeInteger(value.stateVersion) || value.stateVersion<0)throw Error('invalid-sync-status');
    if(snapshot && scope(snapshot)!==scope(value))throw Error('data-sync-scope-changed');
    if(snapshot && value.stateVersion<snapshot.stateVersion)return;
    const matched=issue && (!issue.task || contains(value,issue.task));
    const retain=issue && (!matched || !issue.transient) ? issue:undefined;
    this.state={snapshot:value,received:at,issue:retain,history};
    return this.state;
  }
  failure(order:number,error:unknown,at=Date.now()) {
    if(!this.latest(order))return;
    const row=error as {status?:number;diagnostic?:{id?:string}};
    const status=row?.status;
    if(status===401||status===403){
      this.state={history:[]};this.cancel();
      return this.state;
    }
    const problem:ReadIssue={order,at,status,diagnosticId:row?.diagnostic?.id,
      task:this.state.snapshot?.current?.jobId,
      message:error instanceof Error?error.message:String(error),
      transient:!status||status>=500||status===408};
    this.state={...this.state,issue:problem,history:[problem,...this.state.history].slice(0,6)};
    return this.state;
  }
  /** A new explicit open is allowed after rate limiting. Never replay a write. */
  reopen() {
    if(this.state.issue?.status===429)this.state={...this.state,issue:undefined};
    return this.state;
  }
}
