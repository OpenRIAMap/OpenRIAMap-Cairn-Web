import {webMessage} from '../i18n/web';
import {isOfflineMode,mapModeUrl} from './mode';
interface InstallEvent extends Event {prompt():Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>}
let prompt:InstallEvent|undefined,installed=false;
const listeners=new Set<()=>void>();
const publish=()=>listeners.forEach(fn=>fn());
export const subscribeInstall=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};};
export const installState=()=>installed?'installed':prompt?'available':'unavailable';
export function initializeInstallEvents(){
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();prompt=event as InstallEvent;publish();});
  window.addEventListener('appinstalled',()=>{installed=true;prompt=undefined;publish();});
}
export async function installCurrentApplication(){
  const event=prompt;if(!event)throw Error(webMessage('web.pwaInstall.a1497f62df69'));
  // This function is called directly from a separate user click, never after
  // asynchronous cache preparation (which loses the native user gesture).
  await event.prompt();const result=await event.userChoice;prompt=undefined;publish();return result;
}
export function installPageUrl(mode:'online'|'offline'){
  const url=new URL(mapModeUrl(mode));url.pathname='/apps/map-'+mode+'/';url.searchParams.set('install',mode);return url.href;
}
export const currentInstallMode=()=>new URLSearchParams(location.search).get('install')===(isOfflineMode()?'offline':'online');
