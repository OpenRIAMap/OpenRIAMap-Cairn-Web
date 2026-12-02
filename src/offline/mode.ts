export type MapApplicationMode='online'|'offline';
export function modeFromUrl(href:string):MapApplicationMode{return new URL(href,'https://cairn.invalid').searchParams.get('mode')==='offline'?'offline':'online';}
// Parse before configuration/data requests; browser connectivity never changes
// an explicit application mode during a session.
const startupMode:MapApplicationMode=typeof location==='undefined'?'online':modeFromUrl(location.href);
export const isOfflineMode=()=>startupMode==='offline';
export function mapModeUrl(mode:MapApplicationMode,href=location.href):string{
  const url=new URL(href,typeof location==='undefined'?'https://cairn.invalid':location.href);
  if(mode==='offline')url.searchParams.set('mode','offline');else url.searchParams.delete('mode');
  return url.href;
}
export function assertOnlineOperation(operation:string):void{
  if(isOfflineMode())throw Error(`offline-operation-disabled:${operation}`);
}
