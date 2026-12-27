import core from './CairnMap.Core.lang.json';
import {format,type Entry,type Values} from '../../packages/core/format';
export * from '../../packages/core/format';
export function coreText(code:string,locale:string,params?:Values,fallback="zh"){
  return format((core.messages as Record<string,Entry>)[code],locale,params,fallback);
}
