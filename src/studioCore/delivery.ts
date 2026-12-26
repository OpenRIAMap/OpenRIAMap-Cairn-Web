import {addressKey,type Address,type Workspace,type Candidate} from './model';
import {equal} from '../core/configuration/material';

export type Request=Address&{requestId:string;candidate:Candidate;baseline:string};
export type Job={jobId:string;requestId:string;state:string};
export type Connector={
  target:Address;
  checkBaseline():Promise<string>;
  submit(request:Request):Promise<Job>;
  /** Only a pure read can be bound to observe. A poll that advances deployment is a resume. */
  observe?:(job:Job)=>Promise<Job>;
  resume?:(job:Job)=>Promise<Job>;
};
export function receiptCurrent(generation:number,current:number,unfinished:boolean){
  return generation===current&&!unfinished;
}
export function createDelivery(connector:Connector){
  const target=addressKey(connector.target);
  const inFlight=new Set<string>();
  const pending=new Map<string,Request>();
  const known=new Map<string,string>();
  function verifyJob(job:Job){
    const id=known.get(job.requestId);
    if(id&&job.jobId!==id)throw Error('RECEIPT_MISMATCH');
  }
  function match(job:Job,next:Job){
    if(job.requestId!==next.requestId||!next.jobId||(job.jobId&&next.jobId!==job.jobId))throw Error('RECEIPT_MISMATCH');
    known.set(next.requestId,next.jobId);return next;
  }
  return {
    exportRelay(w:Workspace){
      if(target!==addressKey(w)||!w.frozenCandidate)throw Error('TARGET_MISMATCH');
      return w.frozenCandidate;
    },
    checkBaseline:()=>connector.checkBaseline(),
    async submit(w:Workspace,requestId:string,baseline:string,allow:boolean){
      if(!allow||!requestId||!baseline||addressKey(w)!==target||w.baseUnknown)throw Error('SUBMIT_FORBIDDEN');
      if(!w.frozenCandidate||!receiptCurrent(w.frozenCandidate.generation,w.generation,false)||
        !equal(w.config,w.frozenCandidate.config)||!equal(w.resources,w.frozenCandidate.resources)||
        Object.keys(w.buffers).length||w.session!=null)throw Error('CANDIDATE_STALE');
      if(inFlight.has(requestId)||pending.has(requestId))throw Error('OBSERVE_OR_RESUME');
      inFlight.add(requestId);
      try{
        if(await connector.checkBaseline()!==baseline)throw Error('BASELINE_CHANGED');
        const request={projectId:w.projectId,environmentId:w.environmentId,workspaceId:w.workspaceId,requestId,candidate:w.frozenCandidate,baseline};
        pending.set(requestId,request);
        const job=await connector.submit(request);
        return match({jobId:'',requestId,state:'pending'},job);
      }finally{inFlight.delete(requestId);}
    },
    async observe(job:Job){
      if(!pending.has(job.requestId)||!connector.observe)throw Error('OBSERVE_UNAVAILABLE');
      verifyJob(job);return match(job,await connector.observe(job));
    },
    async resume(job:Job,confirmed:boolean){
      if(!confirmed||!pending.has(job.requestId)||!connector.resume)throw Error('RESUME_FORBIDDEN');
      verifyJob(job);return match(job,await connector.resume(job));
    },
    accepts(w:Workspace,job:Job){
      const request=pending.get(job.requestId);
      return !!request&&!!job.jobId&&known.get(job.requestId)===job.jobId&&addressKey(w)===target&&receiptCurrent(request.candidate.generation,w.generation,
        w.session!=null||Object.keys(w.buffers).length>0)&&equal(request.candidate,w.frozenCandidate)&&equal(request.candidate.config,w.config);
    }
  };
}
