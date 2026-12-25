import core from './CairnMap.Core.lang.json';
export type Values=Record<string,string|number>;
export type Entry={zh:string;en:string;[locale:string]:string};
export function format(row:Entry|undefined,locale:string,params:Values={},fallback='zh',missing='—'){
  const template=row?.[locale]||row?.[fallback]||row?.zh||missing;
  return template.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g,(token,name:string)=>
    Object.prototype.hasOwnProperty.call(params,name)?String(params[name]):token);
}
export function coreText(code:string,locale:string,params?:Values,fallback="zh"){
  return format((core.messages as Record<string,Entry>)[code],locale,params,fallback);
}
