import type {ConfigPackageV3} from '../../../src/core/foundation/types';
import {diagnostic,type Diagnostic} from '../../../src/core/foundation/diagnostics';
import type {Selection, Manifest} from './modules';
import {operationParts} from './modules';
import type {Base} from './material';
import {identifier} from './material';
import type {Conflict,Decisions,Patch} from './patches';
import {enabled} from '../foundation/workflowAvailability';
import {requiredDefinitions,type Graph} from './dependencies';

export interface Candidate {
  instanceId:string;candidateId:string;baseGeneration:number;
  base:Base;patchRefs:string[];patches:Patch[];decisions:Decisions;effectiveSha256:string;
  effective:ConfigPackageV3;selection:Selection;implementations:Manifest[];
  dependencies:Graph;moduleEdges:Record<string,string[]>;conflicts:Conflict[];
  provenance:Record<string,string[]>;problems:Diagnostic[];
}
export type Scope = {
  mode:'whole'|'partial';operations:string[];
  objects:Record<string,string[]>;worldIds:string[];requireCompleteData:boolean;
};
export type Evidence = {
  resourceRef?:string;
  data?:{operation:string;worldId:string;snapshotRef:string;complete:boolean;configSha256:string}[];
};
export type Capability = {
  operation:string; status:'available'|'unavailable'|'missing';
  requires:string[]; reasons:Diagnostic[];implementationVersion?:string;
};
export type Report = {
  reportRef:string;candidateId:string;scope:Scope;shared:Diagnostic[];outside:Diagnostic[];
  capabilities:Capability[];missing:string[];canActivate:boolean;formalAdmission:false;evidence:Evidence;
};
export type Checks = {
  /** Host validation runs for each material. Unknown impact is always shared. */
  check?:(config:ConfigPackageV3,scope:Scope)=>Diagnostic[];
  resourceRef?:()=>string;
};
export function inspectCandidate(candidate:Candidate,scope:Scope,evidence:Evidence,host:Checks,reportRef:string):Report{
  const {effective,dependencies:graph,problems}=candidate;
  const shared=[...problems,...(graph.faults.shared??[])],missing:string[]=[];
  const selected=new Set(candidate.selection.operations);
  if(!['whole','partial'].includes(scope.mode)||!scope.operations.length||
    scope.operations.length!==new Set(scope.operations).size||scope.operations.some(op=>!selected.has(op))||
    typeof scope.requireCompleteData!=='boolean'||!Array.isArray(scope.worldIds)||
    !scope.objects||Object.entries(scope.objects).some(([op,ids])=>!scope.operations.includes(op)||!Array.isArray(ids)||!ids.every(identifier)))
    throw Error('SCOPE_INVALID');
  if(candidate.conflicts.length)shared.push(diagnostic('PATCH_CONFLICT','/patches','review'));
  if(host.resourceRef&&host.resourceRef()!==evidence.resourceRef)shared.push(diagnostic('RESOURCE_CHANGED','/resources','rebind'));
  for(const world of scope.worldIds)if(!effective.application?.worlds.some(w=>w.enabled&&w.id===world))
    shared.push(diagnostic('WORLD_UNKNOWN','/worldIds','rebind'));
  // Core knows reference topology. Only the host knows its complete native shape.
  // Only private, already verified whole materials may reuse a worker proof.
  if(candidate.base.text&&!host.check)shared.push(diagnostic('VALIDATOR_MISSING','/base','supply'));
  const extra=host.check?.(effective,scope)??[];
  const reached=new Set(['shared']);
  const capabilities:Capability[]=scope.operations.map(operation=>{
    const [key]=operationParts(operation);
    const objects=scope.objects[operation]??[];
    const requires=requiredDefinitions(graph,operation,objects);
    const reasons:Diagnostic[]=[];
    for(const id of requires){
      reached.add(id);
      if(!graph.forward[id])reasons.push({...diagnostic('DEPENDENCY_MISSING','/objects','supply'),objectId:id});
      reasons.push(...graph.faults[id]??[]);
    }
    if(key==='workflow')for(const world of scope.worldIds){
      if(objects.some(id=>!enabled(effective,world,id)))reasons.push(diagnostic('WORKFLOW_DISABLED','/application/workflowAvailability','rebind'));
    }
    const evidenceRequired=scope.requireCompleteData;
    const incomplete=evidenceRequired&&(!scope.worldIds.length||scope.worldIds.some(worldId=>
      !evidence.data?.some(d=>d.operation===operation&&d.worldId===worldId&&identifier(d.snapshotRef)&&
        d.configSha256===candidate.effectiveSha256&&d.complete===true)));
    if(incomplete){missing.push(operation);reasons.push(diagnostic('EVIDENCE_INCOMPLETE','/data','supply'));}
    return {operation,status:reasons.length?(incomplete?'missing':'unavailable'):'available',requires,reasons,
      implementationVersion:candidate.implementations.find(m=>m.key===key)?.implementationVersion};
  });
  const outside:Diagnostic[]=[];
  for(const [key,items] of Object.entries(graph.faults))if(!reached.has(key))outside.push(...items);
  for(const problem of extra){
    if(problem.objectId&&graph.forward[problem.objectId]&&!reached.has(problem.objectId))outside.push(problem);
    else shared.push(problem);
  }
  if(scope.mode==='whole')shared.push(...outside.splice(0));
  const blockers=shared.filter(x=>x.severity==='error');
  if(blockers.length)for(const item of capabilities){
    item.status='unavailable';
    item.reasons.push(...blockers);
  }
  return {candidateId:candidate.candidateId,reportRef,scope,evidence,shared,outside,capabilities,missing,
    canActivate:capabilities.every(x=>x.status==='available'),formalAdmission:false};
}
