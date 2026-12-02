/** Collapse only a synchronous Leaflet event burst, before the next paint.
 * React state refreshes/unmounts cancel it; no time-based debounce or coarse pass. */
export function createViewRefreshBatch(refresh:(reason:'moveend'|'zoomend')=>void){
  let generation=0,pending:{key:string;reason:'moveend'|'zoomend';generation:number}|undefined;
  return {
    request(key:string,reason:'moveend'|'zoomend'){
      if(pending?.key===key){if(reason==='zoomend')pending.reason=reason;return;}
      const batch={key,reason,generation:++generation};pending=batch;
      queueMicrotask(()=>{if(pending!==batch||batch.generation!==generation)return;pending=undefined;refresh(batch.reason);});
    },
    cancel(){generation++;pending=undefined;},
  };
}
