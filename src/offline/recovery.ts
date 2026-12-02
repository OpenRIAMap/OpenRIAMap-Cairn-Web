export type OfflineFailure={stage:string;message:string};
let failure:OfflineFailure|undefined;
const listeners=new Set<()=>void>();
export const offlineFailure=()=>failure;
export const subscribeOfflineFailure=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};};
const notify=()=>listeners.forEach(fn=>fn());
export function waitForOfflineRetry(stage:string,error:unknown):Promise<void>{
  failure={stage,message:error instanceof Error?error.message:String(error)};notify();
  return new Promise<void>(()=>undefined);
}
export const retryOfflineCache=()=>location.reload();
export function reportOfflineIntegrityLoss(message:string){failure={stage:'地图符号',message};notify();}
