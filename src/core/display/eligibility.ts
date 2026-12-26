import type {Condition, RenderRuleExtensions, ZoomPriorityRule} from '../foundation/types';

export interface FloorMembership {
  hostId?: string;
  independent?: boolean;
  ambiguous?: boolean;
  enabled: boolean;
  allMembers: boolean;
  selector?: string;
}
export function floorVisible(member:FloorMembership, activeHost?:string, selector?:string) {
  if (!member.hostId) return member.independent === true && !member.ambiguous;
  return activeHost === member.hostId && member.enabled &&
    (member.allMembers || !selector || member.selector === selector);
}

type Inputs = {zoom:number; field:(name:string)=>unknown; area:()=>number};
function conditionMatches(input:Inputs, condition:Condition):boolean {
  if (condition.kind === 'always') return true;
  if (condition.kind === 'zoomRange') return (condition.min === undefined || input.zoom >= condition.min)
    && (condition.max === undefined || input.zoom <= condition.max);
  if (condition.kind === 'bboxArea') {
    const area = input.area();
    return (condition.min === undefined || area >= condition.min)
      && (condition.max === undefined || area <= condition.max);
  }
  const value = String(input.field(condition.field) ?? '').trim();
  if (condition.kind === 'fieldEquals') return value === condition.value;
  if (condition.kind === 'fieldIn') return condition.values.includes(value);
  return condition.present ? value.length > 0 : value.length === 0;
}

function mergeExtensions(base: RenderRuleExtensions | undefined, override: RenderRuleExtensions | undefined): RenderRuleExtensions | undefined {
  if (!base) return override;
  if (!override) return base;
  return {
    ...base,
    ...override,
    screenGate: override.screenGate ?? base.screenGate,
    labelText: { ...base.labelText, ...override.labelText },
    lineLabel: override.lineLabel ?? base.lineLabel,
    anchor: { ...base.anchor, ...override.anchor },
    polygonCandidates: { ...base.polygonCandidates, ...override.polygonCandidates },
    collision: { ...base.collision, ...override.collision },
    stability: { ...base.stability, ...override.stability },
    density: override.density ?? base.density,
    fallback: { ...base.fallback, ...override.fallback },
    visibility: override.visibility ?? base.visibility,
  };
}

/** Resolve typed field conditions after selecting the one inclusive Zoom rule.
 * This keeps Zoom intervals single and non-overlapping while retaining V1's
 * field-dependent visual branches. */
export function applyOverrides(selected:ZoomPriorityRule|undefined, input:Inputs, revision:number) {

  const base = selected?.when ? { ...selected, minZoom: selected.when.zoom.min, maxZoom: selected.when.zoom.max } : selected;
  if (!base) return undefined;
  let active: ZoomPriorityRule = base;
  for (const override of base.conditionalOverrides ?? []) {
    if (!override.when.every((condition) => conditionMatches(input, condition))) continue;
    active = {
      ...active,
      ...(override.representation !== undefined ? { representation: override.representation } : {}),
      ...(override.style ? { style: revision>=15?{...active.style,...override.style}:override.style } : {}),
      ...(override.label ? { label: override.label } : {}),
      ...(override.geometryStack ? { geometryStack: override.geometryStack } : {}),
      ...(override.priority ? { priority: override.priority } : {}),
      extensions: mergeExtensions(active.extensions, override.extensions),
      id: `${base.id}:${override.id}`,
      conditionalOverrides: undefined,
    };
  }
  return active;
}


export function screenVisible(gate:{minScreenAreaPx?:number;minScreenLengthPx?:number}, metrics:{areaPx:number;lengthPx:number}){
  if (gate.minScreenAreaPx !== undefined && metrics.areaPx < gate.minScreenAreaPx) return false;
  if (gate.minScreenLengthPx !== undefined && metrics.lengthPx < gate.minScreenLengthPx) return false;
  return true;
}
