/** A custom end-event policy can require two distinct state transitions.
 * Scan the immutable configuration once per renderer session, not per frame. */
export function canMergeViewEndRefreshes(configuration:unknown):boolean {
  const pending=[configuration],seen=new Set<object>();
  while(pending.length){
    const value=pending.pop();if(!value||typeof value!=='object'||seen.has(value))continue;
    seen.add(value);
    const row=value as Record<string,unknown>;
    if(row.enabled!==false&&(row.recomputeOnMoveEnd===false||row.recomputeOnZoomEnd===false))return false;
    pending.push(...Object.values(row));
  }
  return true;
}
/** Collapse only a synchronous Leaflet event burst, before the next paint.
 * React state refreshes/unmounts cancel it; custom end-event policies retain
 * both transitions in order. No timer debounce or geometry-only prepass. */
export function createViewRefreshBatch(refresh:(reason:'moveend'|'zoomend')=>void,mergeEndPolicies=true){
  type Reason='moveend'|'zoomend';
  let generation=0,pending:{key:string;reasons:Reason[];generation:number}|undefined;
  return {
    request(key:string,reason:Reason){
      if(pending?.key===key){
        if(!mergeEndPolicies)pending.reasons.push(reason);
        else if(reason==='zoomend')pending.reasons[0]=reason;
        return;
      }
      const batch={key,reasons:[reason],generation:++generation};pending=batch;
      queueMicrotask(()=>{
        if(pending!==batch||batch.generation!==generation)return;pending=undefined;
        for(const reason of batch.reasons){if(batch.generation!==generation)return;refresh(reason);}
      });
    },
    cancel(){generation++;pending=undefined;},
  };
}
