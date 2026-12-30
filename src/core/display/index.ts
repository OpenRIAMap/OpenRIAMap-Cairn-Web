export * from '../../../packages/core/display/index';
import {chooseDisplaySource} from '../../../packages/core/display';
import type {View} from './rules';

/** Only RIA's COS source may provide a prepared plan. */
export function displaySource(mode:View['mode'],source:'COS'|'GitHub',expected:string,
  available?:{signature:string;complete:boolean}){
  return chooseDisplaySource(mode,source==='COS',expected,available);
}
