/** One artifact name is shared by download, upload and saved revisions. */
export function relayPackageFilename(operator:string,worldId:string,timestamp=new Date()):string {
  const safe=(value:string,fallback:string)=>String(value||fallback).trim().replace(/[\\/:*?"<>|\s]+/g,'_').replace(/_+/g,'_').replace(/^_+|_+$/g,'').slice(0,48)||fallback;
  const time=timestamp.toISOString().replace(/\D/g,'').slice(0,14);
  return `${safe(worldId,'world')}_${safe(operator,'operator')}_${time}_SRP.zip`;
}
