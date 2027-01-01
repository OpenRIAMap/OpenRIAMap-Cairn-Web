import {createRules,type View} from './rules';
import {createLayout} from './layout';
import type {Binding} from './operation';

export type {Binding};
export * from './rules';
export * from './layout';
export * from './hit';
export * from '../../../src/core/display/labelCollision';
export * from '../../../src/core/display/solver';
export * from '../../../src/core/display/eligibility';
export * from './roadDisplayPlan';
export * from './trade';
export * from '../../../src/core/display/pointSymbolMetrics';
export * from './floorDisplayOrder';
export * from './displayRuleResolver';
export * from '../../../src/core/display/displayTypes';

export function createDisplay(binding:Binding){
  return {rules:createRules(binding),layout:createLayout(binding)};
}

/** A compatible optional plan is a hint. A mount or an incomplete neighbourhood uses native data. */
export function chooseDisplaySource(mode:View['mode'],permitted:boolean,expected:string,
  available?:{signature:string;complete:boolean}){
  return mode==='browse'&&permitted&&!!expected&&available?.signature===expected&&available.complete?'plan':'native';
}

// Portable operations and host-facing types used by the existing specialist views.
export {getDisplayPlanSortKey} from './displayPriority';
export {DISPLAY_PROFILES} from './displayProfiles';
export {
  type LabelDensityReduceStep, DEFAULT_LABEL_DENSITY_REDUCE_ORDER,
} from '../../../src/core/display/labelDensity';
export {
  labelScreenOffset, type LabelPlacement, iconBoundsAtAnchor, visiblePointIconBox,
  type SymbolCollisionBounds, symbolRect, symbolLayoutBounds, unionScreenRects,
  labelPlacementTransform, POINT_NEIGHBOR_MODEL, pointNeighborOrder,
} from '../../../src/core/display/labelPlacement';
export {LabelPlacementCache} from '../../../src/core/display/labelPlacementCache';
export {formatMapLabelText, displayCharacters} from '../../../src/core/display/labelTextFormat';
