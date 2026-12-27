import type {Result} from '../../../src/core/foundation/diagnostics';
import {canUse, immutable, isSlice, receipts, sameSnapshot, text,
  type Binding, type Cancellation, type DataSlice, type Snapshot} from './contract';

/** The host closes over credentials, transport, abort controller and timer.
 * Only the exact grant object selects a source. Wire data cannot grant itself access. */
export interface ReaderPort {
  approvedSource:object;
  allows(expected:Readonly<Snapshot>):boolean;
  start(expected:Readonly<Snapshot>):{response:Promise<unknown>;abort():void};
  deadline(expire:()=>void):()=>void;
  isolate?(candidate:unknown):void;
}
export function createReader(input:Binding,port:ReaderPort){
  const binding={...input};
  const grant=port.approvedSource;
  const pending=new Set<()=>void>();
  let closed=false;
  function read(approvedSource:object,scope:string,expected:Snapshot,signal?:Cancellation):Promise<Result<DataSlice>>{
    const {context}=binding;
    const r=receipts(binding,'data.reader','read',expected?.worldId);
    const fail=(code:string)=>Promise.resolve(r.fail(code));
    if(signal?.aborted)return fail('CANCELLED');
    if(!expected||!text(scope)||scope!==expected.scope||expected.contextRef!==binding.contextRef||
      !text(expected.sourceRef)||!text(expected.snapshotRef)||!Number.isSafeInteger(expected.worldVersion)||
      expected.worldVersion<0||Object.is(expected.worldVersion,-0))return fail('SNAPSHOT_MISMATCH');
    const {contextRef,worldId,snapshotRef,worldVersion,sourceRef}=expected;
    const request=Object.freeze({contextRef,worldId,snapshotRef,worldVersion,sourceRef,scope});
    const permitted=()=>!closed&&!!grant&&approvedSource===grant&&grant===port.approvedSource&&
      canUse(binding,worldId,'data.reader.read')&&port.allows(request)===true;
    try{if(!permitted())return fail('SOURCE_DENIED');}catch{return fail('SOURCE_DENIED');}

    if(closed||context.disposed||signal?.aborted)return fail('CANCELLED');
    return new Promise(resolve=>{
      let done=false,stopTimer:(()=>void)|undefined,requestHandle:ReturnType<ReaderPort['start']>|undefined;
      const cancel=()=>finish(r.fail('CANCELLED'),true);
      const lease=context.begin(cancel);
      function finish(value:Result<DataSlice>,abort=false){
        if(done)return;
        done=true;
        pending.delete(cancel);
        signal?.removeEventListener('abort',cancel);
        lease.finish(()=>{});
        try{stopTimer?.();}catch{/* a host teardown failure cannot publish stale data */}
        try{if(abort)requestHandle?.abort();}catch{/* transport may already be closed */}
        resolve(value);
      }
      pending.add(cancel);
      signal?.addEventListener('abort',cancel);
      try{
        stopTimer=port.deadline(()=>finish(r.fail('READ_TIMEOUT'),true));
        if(done){stopTimer();return;}
        if(signal?.aborted||!lease.active)return cancel();
        if(!permitted())return finish(r.fail('SOURCE_DENIED'));
        if(done||!lease.active)return cancel();
        requestHandle=port.start(request);
        requestHandle.response.then(raw=>{
          if(done)return;
          if(!lease.active||signal?.aborted)return cancel();
          if(!permitted())return finish(r.fail('SOURCE_DENIED'));
          const candidate=immutable(raw);
          if(!isSlice(candidate)||!sameSnapshot(request,candidate)){
            try{port.isolate?.(candidate);}catch{/* no candidate is a fallback */}
            return finish(r.fail('SNAPSHOT_MISMATCH'));
          }
          finish(candidate.coverage==='complete'?r.ok(candidate):r.partial(candidate));
        }).catch(()=>finish(r.fail('READ_FAILED')));
        if(done)requestHandle.abort();
      }catch{finish(r.fail('READ_FAILED'),true);}
    });
  }
  return {read,dispose(){closed=true;for(const cancel of [...pending])cancel();}};
}
