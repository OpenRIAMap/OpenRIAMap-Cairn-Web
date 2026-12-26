import type {Purpose, Row, ViewIdentity} from './contract';
import {isViewIdentity, text} from './contract';

export type Changes<T> = {id:string; revision:number; groups:readonly (readonly T[])[];
  overrides:ReadonlySet<string>; deleted:ReadonlySet<string>};
export interface ViewSource {
  projectId:string; environmentId:string; contextRef:string; worldId:string;
  snapshotRef:string; worldVersion:number; sourceRef:string; coverageRef:string;
}

/** The host owns raw rows. All consumers get the same ordered selection and exclusion mask.
 * A deletion is never undone by an upsert in the same mounted revision.
 * Renames and recreation in an editing transaction use the separate original-ID rules below.
 */
export function selectRecords<T>(source:ViewSource,base:readonly T[],overlay:Changes<T>|undefined,
  purpose:Purpose,id:(row:T)=>string){
  const {contextRef,worldId,snapshotRef,worldVersion,coverageRef,sourceRef,projectId,environmentId}=source;
  const identity:ViewIdentity={format:'data.view/1',contextRef,worldId,snapshotRef,worldVersion,purpose,coverageRef,
    ...(overlay?{overlayId:overlay.id,overlayRevision:overlay.revision}:{overlayRevision:0})};
  if(!isViewIdentity(identity)||![sourceRef,projectId,environmentId].every(text)||overlay&&overlay.revision===0)
    throw Error('VIEW_INVALID');
  const excluded=new Set([...(overlay?.overrides??[]),...(overlay?.deleted??[])]);
  const groups=overlay?.groups.map(group=>group.filter(row=>!overlay.deleted.has(id(row))))??[];
  const records=excluded.size?base.filter(row=>!excluded.has(id(row))):base.slice();
  for(const group of groups)for(const row of group)records.push(row);
  // Local cache only. The exchange format deliberately excludes indices and host metadata.
  const key=JSON.stringify([projectId,environmentId,sourceRef,identity]);
  return {identity:Object.freeze(identity),key,records,excluded,groups};
}

type DeleteMark={worldId?:string; classCode?:string; ID:string};
export type CanonicalWorld=(raw:unknown)=>string;
export function recordIdentity(world:CanonicalWorld, record:Row):string {
  return JSON.stringify([world(record.World),record.ID]);
}
export function groupRecords(world:CanonicalWorld, records:readonly Row[]){
  const groups=new Map<string,Row[]>();
  for(const raw of records){
    const record=raw.featureInfo&&typeof raw.featureInfo==='object'?raw.featureInfo as Row:raw;
    const key=recordIdentity(world,record);
    const bucket=groups.get(key)??[];
    bucket.push(record);
    groups.set(key,bucket);
  }
  return groups;
}
/** Saved local edits replace their formal version, never genuine duplicates. */
export function selectEdits(canonical: CanonicalWorld, formal: readonly Row[], saved: readonly Row[], deletes: readonly DeleteMark[] = []): Row[] {
  const baseline = groupRecords(canonical, formal);
  for (const [key, rows] of baseline) {
    const remaining = rows.filter(record => !deletes.some(mark => Boolean(mark.worldId && mark.classCode)
      && canonical( mark.worldId) === canonical( record.World)
      && mark.classCode === record.Class && mark.ID === record.ID));
    if (remaining.length) baseline.set(key, remaining);
    else baseline.delete(key);
  }
  const savedGroups = groupRecords(canonical, saved);
  const originalKeys = new Map<string, string>();
  const claimedOriginals = new Map<string, number>();
  // Find OID matches against the same baseline, before an unnumbered draft can reuse an old ID.
  for (const [key, local] of savedGroups) {
    if(local.length===1&&local[0].OID!==undefined){
      const [record]=local,world=canonical(record.World);
      const originals=[...baseline.entries()].filter(([,items])=>items.some(row=>row.OID===record.OID&&canonical(row.World)===world));
      if(originals.length===1){
        const [originalKey,items]=originals[0];
        if(items.length===1){
          originalKeys.set(key, originalKey);
          claimedOriginals.set(originalKey, (claimedOriginals.get(originalKey) ?? 0) + 1);
        }
      }
    }
  }
  for (const originalKey of originalKeys.values()) {
    if (claimedOriginals.get(originalKey) === 1) baseline.delete(originalKey);
  }
  for (const [key, local] of savedGroups) {
    const current = baseline.get(key) ?? [];
    if (originalKeys.has(key)) {
      baseline.set(key, [...current, ...local]);
      continue;
    }
    // Keep ambiguity visible to the existing validators. A cross-Class write
    // is not a classification edit within one feature's Class.
    baseline.set(key, current.length <= 1 && local.length === 1 && (!current.length || current[0].Class === local[0].Class || current[0].OID!==undefined&&local[0].OID===undefined)
      ? local : [...current, ...local]);
  }
  return [...baseline.values()].flat();
}
