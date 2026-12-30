import {check,components,consume,identity,validRef,type Ref,type Target} from '../../../hosts/ria/browseWire';
import {formalBytesSha256} from './formalObjectAccess';
import type {FormalReleaseSet} from './formalReleaseReader';

export type TargetEntry={format:'browse-current/2';target:Target;manifest:Ref};
export async function browseTargetPath(t:Target){
 const body=new TextEncoder().encode(JSON.stringify(['browse-target/2','browse/1',identity(t)]));
 return 'browse/v2/targets/'+await formalBytesSha256(body)+'.json';
}
export function assertEntry(value:TargetEntry,t:Target,ref?:Ref){
 check(value?.format==='browse-current/2'&&identity(value.target)===identity(t),'target');
 const m=validRef(value.manifest);
 if(ref)check(m.sha256===ref.sha256&&m.bytes===ref.bytes,'changed');
}
export type BrowseReport={format:string;operation:string;state:string;sequence:number;
 recovery?:'continuation'|'retry'|'checking'|'attention';nextAttemptAt?:string;
 worlds:Array<{target:Target;state:string;reused?:boolean;completed?:string[];counts?:Record<string,number>;output?:TargetEntry}>};

// A projection alone cannot prove that every world of the requested release
// was published. Compare its targets and visible entries against a live set.
export async function verifyPublished(report:BrowseReport,set:FormalReleaseSet,
 read:(key:string)=>Promise<TargetEntry>,readPart:(ref:Ref)=>Promise<unknown>){
 const bindings=set.worldBindings;
 check(report.format==='browse-job/1'&&Number.isSafeInteger(report.sequence)&&report.sequence>0
  &&report.operation===set.releaseId&&report.state==='verified'&&set.schemaVersion==='openriamap.current-release-set.v3'
  &&bindings?.length&&bindings.length===report.worlds.length&&set.worlds.length===bindings.length,'coverage');
 const seen=new Set<string>();
 for(const row of report.worlds){
  const t=row.target,b=bindings.find(x=>x.worldId===t.world);
  check(b&&row.state==='verified'&&row.output&&!seen.has(t.world)&&set.worlds.includes(t.world)
   &&b.dataReleaseId===t.release&&b.worldVersion===t.version&&b.bindingRevision===t.binding
   &&b.contentSha256===t.content,'target');
  seen.add(t.world);
  const first=report.worlds[0].target;
  check(['project','config','gallery','contract','revision','generator'].every(k=>t[k as keyof Target]===first[k as keyof Target]),'changed');
  check(components.every(k=>Number.isSafeInteger(row.counts?.[k])&&row.counts![k]>=0)
   &&row.counts?.map===t.count,'coverage');
  assertEntry(row.output,t);
  const path=await browseTargetPath(t);
  assertEntry(await read(path),t,row.output.manifest);
  const restored=await consume(t,row.output.manifest,readPart);
  check(restored.rows.length===t.count&&restored.search.size===row.counts?.search&&
    restored.network.rail.normal.graph.edgesFrom.size===row.counts?.rail&&
    restored.network.road.segIndex.length===row.counts?.road&&restored.network.teleport.points.length===row.counts?.teleport&&
    restored.network.links.ids.length===row.counts?.links,'coverage');
  assertEntry(await read(path),t,row.output.manifest);
 }
}
