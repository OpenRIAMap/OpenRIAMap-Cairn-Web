import {webMessage} from '../../../i18n/web';
import {readConfiguredField} from '@/configStudio/featureRelations';
import type { ConfigPackageV3, ImageSource, ImageReference, ImagePresentation, GeometryKind, PointSymbol, ZoomPriorityRule } from '@/configStudio/types';
import { acceptableImageUrl } from '@/configStudio/pointSymbol';
import { imageSourceFormProblems } from '@/configStudio/imageLibrary';
import { resolveGeometryProfile, resolveZoomRule } from '@/configStudio/runtime';
import { renderRuleRange } from '@/configStudio/renderRuleConditions';
import type { FeatureRecord } from '../rendering/renderPrimitives';
import type { FeatureStore } from '../data/featureStore';
import { uniqueImageTarget } from './imageTargetIndex';

/** Shared classification aliases for paint and resource enumeration. */
export function symbolRecordPath(record: FeatureRecord) {
  const feature = record.featureInfo, tags = feature?.tags ?? feature?.Tags;
  const value = (key: string) => String(feature?.[key] ?? tags?.[key] ?? record.meta?.sig?.[key] ?? '').trim();
  const prefix = record.type === 'Polyline' ? 'PLine' : record.type === 'Polygon' ? 'PGon' : '';
  const kind = (prefix ? value(`${prefix}Kind`) : '') || value('Kind');
  const skind = (prefix ? value(`${prefix}SKind`) : '') || value('Skind') || value('SKind');
  const skind2 = (prefix ? value(`${prefix}SKind2`) : '') || value('Skind2') || value('SKind2');
  return { class: String(record.meta?.Class ?? value('Class')).trim(), ...(kind ? { kind } : {}), ...(skind ? { skind } : {}), ...(skind2 ? { skind2 } : {}) };
}

export function symbolField(record: FeatureRecord, source: string): unknown {
  if (source === 'ID') return record.meta?.idValue ?? record.featureInfo?.ID;
  return readConfiguredField(record,source,'auto',record.featureInfo);
}
export function resolveSymbolImage(source: ImageSource, record: FeatureRecord, store: FeatureStore | undefined, world: string, contract: number): { url?: string; presentation?: ImagePresentation; reason?: string } {
  let candidate: unknown, reference: ImageReference | undefined, presentation: ImagePresentation | undefined;
  if (source.mode === 'valueMap') {
    const hit = source.entries.find(row => row.value === symbolField(record, source.field));
    if (!hit) return { reason: '图片映射未命中当前字段保存值' };
    candidate = hit.url; reference = hit; presentation = hit.presentation;
  } else {
    presentation = source.presentation;
    if (source.mode === 'fixed') { reference = source; candidate = source.url; }
    else if (source.mode === 'fieldUrl') candidate = symbolField(record, source.field);
    else {
      const target = uniqueImageTarget(store, record, world, symbolField(record, source.targetIdField));
      if (!target) return { reason: '外部图片目标要素缺失或在当前来源／世界中不唯一' };
      candidate = symbolField(target, source.targetUrlField);
    }
  }
  const problems = reference ? imageSourceFormProblems(reference, contract) : [];
  if (problems.length) return { reason: problems.map(issue => issue.message).join('；') };
  return acceptableImageUrl(candidate) ? { url: candidate, presentation } : { reason: '图片来源为空或地址不合法' };
}
export type SymbolDemand = { kind: 'icon'; id: string } | { kind: 'image'; url: string };
export type CollectedSymbols = { resources: SymbolDemand[]; problems: string[]; fallbacks: string[] };
function paintSymbols(rule: ZoomPriorityRule): PointSymbol[] {
  const representations = new Set([rule.representation, ...(rule.conditionalOverrides ?? []).map(override => override.representation ?? rule.representation)]);
  if ([...representations].every(representation => representation === 'hidden' || representation === 'labelOnly')) return [];
  const styles = [rule.style, ...(rule.conditionalOverrides ?? []).map(override => ({ ...rule.style, ...override.style }))];
  return styles.flatMap(style => [
    ...([...representations].some(representation => representation !== 'geometryWithPoint' && representation !== 'hidden' && representation !== 'labelOnly') && style?.pointSymbol ? [style.pointSymbol] : []),
    ...(representations.has('geometryWithPoint') && style?.midpoint?.pointSymbol ? [style.midpoint.pointSymbol] : []),
  ]);
}
/** Enumerates authored paint branches, not card images, and never downloads another world. */
export function collectSymbolDemands(config: ConfigPackageV3, records: FeatureRecord[], world: string, store: FeatureStore): CollectedSymbols {
  const result: SymbolDemand[] = [], problems: string[] = [], fallbacks: string[] = [];
  const staticSymbol = (symbol: PointSymbol | undefined, at: string) => {
    if (symbol?.kind === 'icon') {
      for (const item of symbol.icon.mode === 'single' ? [symbol.icon.item] : symbol.icon.entries.map(row => row.item)) result.push({ kind: 'icon', id: item.id });
    } else if (symbol?.kind === 'externalImage' && ['fixed', 'valueMap'].includes(symbol.image.mode)) {
      const image = symbol.image;
      for (const reference of image.mode === 'fixed' ? [image] : image.mode === 'valueMap' ? image.entries : []) {
        const errors = imageSourceFormProblems(reference, config.contractRevision);
        if (errors.length || !acceptableImageUrl(reference.url)) problems.push(at + webMessage('web.symbolAssetSources.e2eb6fa5e19b'));
        else result.push({ kind: 'image', url: reference.url });
      }
    }
  };
  for (const node of config.nodes) for (const geometry of ['Point', 'LineString', 'Polygon'] as GeometryKind[]) {
    const profile = resolveGeometryProfile(config, node.path, geometry);
    if (!profile?.enabled) continue;
    for (const rule of profile.zoomPriority.rules) {
      for (const symbol of paintSymbols(rule)) staticSymbol(symbol, node.nodeId + '/' + rule.id);
    }
  }
  for (const record of records) {
    const path = symbolRecordPath(record);
    const geometry: GeometryKind = record.type === 'Points' ? 'Point' : record.type === 'Polyline' ? 'LineString' : 'Polygon';
    const profile = resolveGeometryProfile(config, path, geometry);
    if (!profile?.enabled) continue;
    // All supported zoom branches matter offline, but an authored rule that
    // never wins for this record must not turn its optional fields into errors.
    const edges = [...new Set([0, 8, ...profile.zoomPriority.rules.flatMap(rule => {
      const range = renderRuleRange(rule); return [range.min, range.max];
    })])].filter(value => value >= 0 && value <= 8).sort((a, b) => a - b);
    const zooms = [...edges, ...edges.slice(1).map((value, i) => (edges[i] + value) / 2)];
    const reachable = new Set(zooms.map(zoom => resolveZoomRule(profile, zoom, field => symbolField(record, field))).filter((rule): rule is ZoomPriorityRule => Boolean(rule)));
    for (const rule of reachable) {
      for (const symbol of paintSymbols(rule)) if (symbol.kind === 'externalImage' && ['fieldUrl', 'externalFieldUrl'].includes(symbol.image.mode)) {
        const image = resolveSymbolImage(symbol.image, record, store, world, config.contractRevision);
        if (image.url) result.push({ kind: 'image', url: image.url });
        else if (symbol.fallback) fallbacks.push(`${record.uid}/${rule.id}：${image.reason}；使用已配置的基础符号回退`);
        else problems.push(`${record.uid}/${rule.id}：${image.reason}`);
      }
    }
  }
  return { resources: result, problems: [...new Set(problems)], fallbacks: [...new Set(fallbacks)] };
}
