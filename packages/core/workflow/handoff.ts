import {copy} from '../configuration/material';
import type {Session,Part} from './exchange';
import type {createSessions} from './session';
import type {Input} from './runtime';
import type {WorkflowDrawingCapture} from '../../../src/core/workflow/workflowDrawing';

export function partDrawing(part:Part,height?:(x:number,z:number)=>number):WorkflowDrawingCapture{
  // The dispatch authority already checked the axes and coordinate convention.
  // A block centre in the file is already a centre. Never apply the half block twice.
  const coordinates=part.points.map(row=>{
    if(row.length===3)return {x:row[0],y:row[1],z:row[2]};
    const y=height?.(row[0],row[1]);
    if(y===undefined||!Number.isFinite(y))throw Error('HEIGHT_REQUIRED');
    return {x:row[0],y,z:row[1]};
  });
  return coordinates.length===1?{point:coordinates[0],coordinates}:{coordinates};
}

// Restore only verified drawings. The host owns the mapping to the current form's drawing keys.
// The caller must still run workflow.complete for active steps, dependencies and record validation.
export function restoredInput(api:ReturnType<typeof createSessions>,session:Session,
  targets:ReadonlyMap<string,string>,base:Input):Input{
  if(session.pending.length||!session.parts.length||session.parts.length!==targets.size)throw Error('DEPENDENCY_MISSING');
  const input=copy(base),seen=new Set<string>();
  for(const item of session.parts){
    const result=api.confirmedPart(session,item.partId),key=targets.get(item.partId);
    if(result.status!=='ok'||!key||seen.has(key)||['constructor','__proto__','prototype'].includes(key))
      throw Error('PART_MISMATCH');
    seen.add(key);
    input.captures[key]=partDrawing(result.value);
  }
  for(const [key,field] of Object.entries(session.fields)){
    if(field.state==='unset')delete input.inputs[key];
    else input.inputs[key]=copy(field.value);
  }
  return input;
}
