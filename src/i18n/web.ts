import web from './CairnMap.Web.lang.json';
import {coreText,format,type Entry,type Values} from './core';
let locale='zh',projectLocale='zh';
export function setInterfaceLocale(value:string,fallback='zh'){
  projectLocale=fallback||'zh';
  locale=value||projectLocale;
}
const messages=web.messages as Record<string,Entry>;
const feedback=web.feedback as Record<string,Entry>;
export function text(code:string,params?:Values){
  const row=Object.prototype.hasOwnProperty.call(messages,code)?messages[code]:Object.prototype.hasOwnProperty.call(feedback,code)?feedback[code]:undefined;
  return format(row,locale,params,projectLocale);
}
export function serviceMessage(code:string){
  return Object.prototype.hasOwnProperty.call(feedback,code)?format(feedback[code],locale,{},projectLocale):undefined;
}
// Vite substitutes historical keys with the catalog entry at their call site.
// Tests, non-Vite clients and dynamic startup messages retain string-key lookup.
export function webMessage(code:string|Entry,params?:Values){
  return typeof code==='string'?text(code,params):format(code,locale,params,projectLocale);
}
export function coreMessage(code:string|Entry,params?:Values){
  return typeof code==='string'?coreText(code,locale,params,projectLocale):format(code,locale,params,projectLocale);
}
