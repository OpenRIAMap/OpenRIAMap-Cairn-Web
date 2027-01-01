/** Never infer history or pricing from the absence of a continuation. */
export function auditCompleteness(page:{
  nextCursor?:string|null; readComplete?:boolean;historyCovered?:boolean;
  priceComplete?:boolean;complete?:boolean;
}){
  const read=page.nextCursor===null && page.readComplete===true;
  const history=page.historyCovered===true;
  const prices=page.priceComplete===true;
  return {read,history,prices,estimate:read&&history&&prices&&page.complete===true};
}
