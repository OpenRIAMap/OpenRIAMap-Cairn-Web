import type {ConfigPackageV3, MountedFeatureRecord} from './types';
import type {MultipartGeometry} from '../core/geometry/multipartGeometry';
import {captureFieldSlot, captureId} from './railCaptureDefinition';

/** The preview and saved running line use the same endpoint decision. */
export function railLineEndpointSlots(values:Record<string, unknown>, direction:0|1, geometry?:MultipartGeometry, reference?:MultipartGeometry, referenceDirection:0|1=0) {
  let reverse=direction!==referenceDirection;
  if(geometry?.type==='LineString'&&reference?.type==='LineString') {
    const first=geometry.parts[0]?.[0], start=reference.parts[0]?.[0], lastPart=reference.parts[reference.parts.length-1], last=lastPart?.[lastPart.length-1];
    // Preserve the established geometric decision, including equal distances.
    reverse=Boolean(first&&start&&last&&((first.x-last.x)**2+(first.z-last.z)**2)<((first.x-start.x)**2+(first.z-start.z)**2));
  }
  const start=captureFieldSlot('startplf'), end=captureFieldSlot('endplf');
  return reverse?{[start]:values[end],[end]:values[start]}:{[start]:values[start],[end]:values[end]};
}

/** Read actual raw DPL fields; never enlarge its inheritance projection. */
export function stationDisplayLineParameters(config:ConfigPackageV3, world:string, record:MountedFeatureRecord) {
  const values:Record<string, unknown>={};
  for(const [key,slot] of [['bureau','CAP_BUREAU'],['line','CAP_LINE']]) {
    if(typeof record[key]==='string')values[slot]=record[key];
  }
  if(typeof values.CAP_BUREAU!=='string'||typeof values.CAP_LINE!=='string')return values;
  const ids=new Set(config.workflows.flatMap(w=>w.external?.roleBindings??[]).filter(b=>b.role==='displayLine').map(b=>b.captureWorkflowId));
  const sections=new Set<string>();
  for(const workflow of config.workflows.filter(w=>ids.has(w.id))) {
    const output=workflow.outputs[0];
    const explicit=output?.assignments.find(a=>a.expression==='CAP_SECTION'&&a.target!=='ID');
    if(explicit&&typeof record[explicit.target]==='string') {sections.add(record[explicit.target] as string);continue;}
    // Only invert the known, injective configured formula. Custom formulas
    // remain user-controlled instead of guessing an ID substring.
    if(output?.assignments.find(a=>a.target==='ID')?.expression!=='join("_",WorldPrefix+"R"+FIELD_BUREAU+FIELD_LINE,CAP_SECTION)')continue;
    const slots={FIELD_BUREAU:values.CAP_BUREAU,FIELD_LINE:values.CAP_LINE,CAP_SECTION:''};
    const prefix=captureId(config,workflow,slots,world), id=String(record.ID??'');
    const section=id===prefix?'':id.startsWith(prefix+'_')?id.slice(prefix.length+1):undefined;
    if(section!==undefined&&captureId(config,workflow,{...slots,CAP_SECTION:section},world)===id)sections.add(section);
  }
  if(sections.size===1)values.CAP_SECTION=[...sections][0];
  return values;
}

export type AreaParameterState={automatic:Record<string, unknown>;manual:string[]};
export function prefillStationParameters(previous:Record<string, unknown>, next:Record<string, unknown>, state:AreaParameterState, incoming?:Record<string, unknown>) {
  const keys=['CAP_BUREAU','CAP_LINE','CAP_SECTION'], manual=new Set(state.manual), value={...next};
  for(const key of keys)if(next[key]!==previous[key]) {
    if(Object.prototype.hasOwnProperty.call(state.automatic,key)&&next[key]===state.automatic[key])manual.delete(key);
    else manual.add(key);
  }
  if(incoming)for(const key of keys)if(!manual.has(key))value[key]=incoming[key]??'';
  return {value,state:{automatic:incoming??state.automatic,manual:[...manual]}};
}
