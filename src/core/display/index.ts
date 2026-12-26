import {createRules,type View} from './rules';
import {createLayout} from './layout';
import type {Binding} from './operation';

export type {Binding};
export * from './rules';
export * from './layout';
export * from './hit';
export * from './labelCollision';
export * from './solver';
export * from './eligibility';
export * from './roadDisplayPlan';
export * from './trade';
export * from './pointSymbolMetrics';
export * from './floorDisplayOrder';
export * from './displayRuleResolver';
export * from './displayTypes';

export function createDisplay(binding:Binding){
  return {rules:createRules(binding),layout:createLayout(binding)};
}

/** A compatible optional plan is a hint. A mount or an incomplete neighbourhood uses native data. */
export function displaySource(mode:View['mode'],source:'COS'|'GitHub',expected:string,
  available?:{signature:string;complete:boolean}){
  return mode==='browse'&&source==='COS'&&!!expected&&available?.signature===expected&&available.complete?'plan':'native';
}
