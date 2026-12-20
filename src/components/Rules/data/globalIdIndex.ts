import { loadRuleItemsForWorld } from '@/components/Rules/data/ruleDataSources';
import {indexFeatureIdentity,resolveFeatureIdentity} from '@/core/project/featureIdentity';
import { pickIdFieldValue } from '@/components/Rules/rendering/renderPrimitives';

export type GlobalDbIdHit = {
  file: string;
  id: string;
  name: string;
};

export type TempLayerIdCandidate = {
  /** 图层在图层管理中的展示名（用于报错提示里的“xx图层”） */
  title: string;
  /** 该图层主 ID 值（用于对比） */
  id: string;
  oid?: unknown;
  classCode?: string;
};

type CacheEntry = {
  builtAt: number;
  index: Map<string, GlobalDbIdHit>;
};

// 轻量缓存：避免用户反复点“临时挂载”时重复拉全库文件
const CACHE_TTL_MS = 60_000;
const cache: Record<string, CacheEntry | undefined> = {};

function pickAnyName(obj: any): string {
  if (!obj || typeof obj !== 'object') return '';
  const direct =
    obj.Name ??
    obj.name ??
    obj.StaName ??
    obj.StationName ??
    obj.Name ??
    obj.PlatformName ??
    obj.BuildingName;
  if (direct != null && String(direct).trim()) return String(direct).trim();

  // fallback: first key that ends with Name/name
  for (const k of Object.keys(obj)) {
    if (typeof k !== 'string') continue;
    if (k.endsWith('Name') || k.endsWith('name')) {
      const v = (obj as any)[k];
      if (v != null && String(v).trim()) return String(v).trim();
    }
  }
  return '';
}


async function buildGlobalDbIdIndex(worldId: string): Promise<Map<string, GlobalDbIdHit>> {
  const now = Date.now();
  const c = cache[worldId];
  if (c && now - c.builtAt < CACHE_TTL_MS) return c.index;

  const index = new Map<string, GlobalDbIdHit>();
  const items = await loadRuleItemsForWorld(worldId);
  for (const obj of items) {
    if (!obj || typeof obj !== 'object') continue;
    const cls = String((obj as any).Class ?? (obj as any).subType ?? (obj as any).Type ?? '');
    const { idValue } = pickIdFieldValue(obj, cls);
    const id = String(idValue ?? '').trim();
    if (!id || index.has(id)) continue;
    index.set(id, { file: '[world-dataset]', id, name: pickAnyName(obj) });
  }
  cache[worldId] = { builtAt: now, index };
  return index;
}

/**
 * 将“临时挂载候选图层”的 ID 与“全局数据库（RULE_DATA_SOURCES 全文件）”的 ID 做对比。
 * - 不依赖当前是否加载/显示
 * - 不改变任何现有载入/渲染模式（只做校验）
 */
export async function checkTempMountIdConflicts(params: {
  worldId: string;
  candidates: TempLayerIdCandidate[];
}): Promise<string[]> {
  const { worldId, candidates } = params;
  const messages: string[] = [];

  // 0) 先检查“当前测绘图层管理内部”的 ID 冲突（不需要读取全局库，反馈更及时）
  const seen = new Map<string, string>();
  for (const c of candidates) {
    const id = String(c.id ?? '').trim();
    if (!id) continue;
    const prevTitle = seen.get(id);
    if (prevTitle) {
      messages.push(`当前临时图层中的${c.title}，与 当前临时图层中的${prevTitle} 的ID ${id} 重合`);
      continue;
    }
    seen.set(id, c.title);
  }
  if (messages.length > 0) return messages;

  const index = await buildGlobalDbIdIndex(worldId);
  for (const c of candidates) {
    const id = String(c.id ?? '').trim();
    if (!id) continue;
    const hit = index.get(id);
    if (!hit) continue;
    messages.push(`当前临时图层中的${c.title}，与 ${hit.file} ${hit.id} ${hit.name} 重合`);
  }
  return messages;
}

export async function checkTempMountIdConflictsDetailed(params: {
  worldId: string;
  candidates: TempLayerIdCandidate[];
}): Promise<{ messages: string[]; conflictIds: string[]; internalConflict: boolean }> {
  const { worldId, candidates } = params;
  const messages: string[] = [];
  const conflictIds: string[] = [];

  // 0) 先检查“当前测绘图层管理内部”的 ID 冲突（此类冲突无法通过“更新挂载”解决）
  const seen = new Map<string, string>();
  let internalConflict = false;
  for (const c of candidates) {
    const id = String(c.id ?? '').trim();
    if (!id) continue;
    const prevTitle = seen.get(id);
    if (prevTitle) {
      internalConflict = true;
      messages.push(`当前临时图层中的${c.title}，与 当前临时图层中的${prevTitle} 的ID ${id} 重合`);
      conflictIds.push(id);
      continue;
    }
    seen.set(id, c.title);
  }
  if (messages.length > 0) {
    return { messages, conflictIds: Array.from(new Set(conflictIds)), internalConflict };
  }

  const items=await loadRuleItemsForWorld(worldId);
  if(items.some(row=>row.OID!==undefined)||candidates.some(row=>row.oid!==undefined)){
    const rows=items.map(row=>({worldId,classCode:String(row.Class??''),featureId:String(row.ID??''),oid:row.OID,name:pickAnyName(row)}));
    const index=indexFeatureIdentity(rows),replacementOids=new Set<unknown>(),releasedIds=new Set<string>();
    const withOid=candidates.filter(candidate=>candidate.oid!==undefined);
    const withoutOid=candidates.filter(candidate=>candidate.oid===undefined);
    // Resolve explicit renames against the formal snapshot before matching unnumbered drafts by ID.
    for(const candidate of [...withOid,...withoutOid]){
      if(candidate.oid===undefined&&releasedIds.has(candidate.id))continue;
      const result=resolveFeatureIdentity({worldId},index,{worldId,classCode:candidate.classCode??'',featureId:candidate.id,oid:candidate.oid},'write');
      if(result.kind==='conflict'){
        messages.push(candidate.title+'：正式身份核验失败（'+result.code+'）。');
        internalConflict=true;
      }else if(result.kind!=='create'){
        const target=result.target;
        if(replacementOids.has(target.oid)){
          messages.push('多条候选尝试覆盖同一 OID '+String(target.oid)+'。');
          internalConflict=true;
        }
        replacementOids.add(target.oid);
        conflictIds.push(target.featureId);
        if(result.kind==='update'&&target.featureId!==candidate.id&&index.byId.get(target.featureId)?.length===1){
          releasedIds.add(target.featureId);
        }
        if(result.kind==='same-id-replacement')messages.push('草稿无 OID，将按相同 ID 临时替换正式要素 '+target.name+'（'+target.classCode+' / '+target.featureId+' / '+String(target.oid)+'）。');
      }
    }
    for(const candidate of candidates){
      if((index.byId.get(candidate.id)??[]).some(row=>!replacementOids.has(row.oid))){
        messages.push('业务 ID '+candidate.id+' 已被其他正式要素占用。');
        internalConflict=true;
      }
    }
    return {messages,conflictIds,internalConflict};
  }
  const index = await buildGlobalDbIdIndex(worldId);
  for (const c of candidates) {
    const id = String(c.id ?? '').trim();
    if (!id) continue;
    const hit = index.get(id);
    if (!hit) continue;
    messages.push(`当前临时图层中的${c.title}，与 ${hit.file} ${hit.id} ${hit.name} 重合`);
    conflictIds.push(id);
  }
  return { messages, conflictIds: Array.from(new Set(conflictIds)), internalConflict: false };
}
