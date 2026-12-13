import {normalizeCssColor} from '@/configStudio/cssColor';

export const DEFAULT_DRAWING_COLOR='#ff0000';
/** Only the two integrated capture owners may take a new record's business
 * color. Normal capture keeps the user's drawing selection, even with color fields. */
export function workflowOutputColor(component:string|undefined,selected:unknown,recordColor?:unknown,explicit?:unknown){
  const integrated=component==='railwayWorkflow'||component==='stationWorkflow';
  return normalizeCssColor(explicit)??(integrated?normalizeCssColor(recordColor):undefined)??normalizeCssColor(selected)??DEFAULT_DRAWING_COLOR;
}
export function fixedDrawingColor(color:unknown,fallback:unknown=DEFAULT_DRAWING_COLOR){
  return normalizeCssColor(color)??normalizeCssColor(fallback)??DEFAULT_DRAWING_COLOR;
}
