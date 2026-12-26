import {diagnostic, type OperationScope, type Result} from '../../core/foundation/diagnostics';

type Request = {
  requestId: string;
  scope: OperationScope;
} & ({effect:'read'} | {effect:'submit'; operationRef:string});

/** Adapt a delegated validation operation. RIA's native publication/status API
 * keeps its own response contract. Only explicit read-only work can cancel.
 * A thrown transport error after dispatch never implies a failed submission.
 */
export async function runRiaValidation<T extends {}>(
  request:Request,
  dispatch:()=>Promise<T>,
):Promise<Result<T>> {
  const {requestId,scope}=request;
  if(!requestId || scope.module!=='validation' || !scope.operation || !scope.contextRef ||
      (request.effect!=='submit' && request.effect!=='read') || (request.effect==='submit' && !request.operationRef)) throw Error('VALIDATION_REQUEST_INVALID');
  const base={format:'operation.result/1' as const,requestId,scope,allowedOperations:[]};
  try {
    const value=await dispatch();
    if(value!=null) return {...base,status:'ok',value,diagnostics:[]};
  } catch(error) {
    if(request.effect==='read' && error instanceof Error && error.name==='AbortError')
      return {...base,status:'cancelled',diagnostics:[diagnostic('READ_CANCELLED','','none')]};
  }
  if(request.effect==='submit') return {...base,status:'pending',operationRef:request.operationRef,
    diagnostics:[diagnostic('SUBMISSION_UNCONFIRMED','','observe')]};
  return {...base,status:'unavailable',diagnostics:[diagnostic('READ_FAILED','','retryRead')]};
}
