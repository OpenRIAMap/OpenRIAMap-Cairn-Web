// Explicit local measurement only. No persistent identifiers or transport.
type Point={event:string;value:number;at:number};
const data:Point[]=[];
let active=false,intersections=0;
export function noteIntersection(){if(active)intersections++;}
export function recordMetric(event:string,value:number){
  if(!active)return;
  if(data.length>=8192)data.splice(0,1024);
  data.push({event,value,at:performance.now()});
}
export function measureLocal(){
  if(active)throw Error('measurement-already-running');
  active=true;data.length=0;intersections=0;
  const supported=typeof PerformanceObserver!=='undefined' && PerformanceObserver.supportedEntryTypes?.includes('longtask');
  const observer=supported?new PerformanceObserver(list=>{
    for(const entry of list.getEntries())recordMetric('longtask',entry.duration);
  }):null;
  observer?.observe({type:'longtask'});
  let last=0,frame=0;
  function tick(timestamp:number){
    if(last)recordMetric('frame',timestamp-last);
    last=timestamp;frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
  return ()=>{
    active=false;cancelAnimationFrame(frame);observer?.disconnect();
    const resources=performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    return {samples:[...data],intersections,longTasksSupported:!!supported,requests:resources.length,
      knownTransferBytes:resources.reduce((sum,resource)=>sum+resource.transferSize,0),
      unavailableOrCached:resources.filter(r=>!r.transferSize).length,
      marks:performance.getEntriesByType('mark').filter(m=>m.name.startsWith('cairn:')).map(m=>({name:m.name,at:m.startTime}))};
  };
}
