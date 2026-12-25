import web from './CairnMap.Web.lang.json';
import {coreText,format,type Entry,type Values} from './core';
let locale='zh';
export function setInterfaceLocale(value:string){locale=value || 'zh';}
export function text(code:string,params?:Values){
  return format((web.messages as Record<string,Entry>)[code]??(web.feedback as Record<string,Entry>)[code],locale,params);
}
export const webMessage=text;
export const coreMessage=(code:string,params?:Values)=>coreText(code,locale,params);
