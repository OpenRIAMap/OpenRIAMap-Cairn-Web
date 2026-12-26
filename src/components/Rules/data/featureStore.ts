import {snapshotForRecords,bindRelationReader} from '@/configStudio/featureRelations';
import type { FeatureRecord, SignatureEntry } from '@/components/Rules/rendering/renderPrimitives';
import {scopeRows} from '@/configStudio/classificationScope';
import type {RailwayRole,RailwaySelectors} from '@/core/project/navigationTypes';
import {defaultRailwaySelectors,matchesRaw} from '@/core/project/navigationDefinition';
import type {ClassificationPath,ConfigPackageV3} from '@/configStudio/types';
import {matchesClassificationReadScope} from '@/configRuntime/classificationReadScopes';
import {recordCategory} from '@/configStudio/multipartPolicy';

/**
 * 为“可读性优先”的规则表提供查询能力。
 *
 * 设计目标：
 * - 索引结构尽量直观（允许一定性能开销）。
 * - 支持：
 *   1) Class → idValue 的存在性判断（用于“若存在则不渲染/若不存在则渲染”）
 *   2) Class → signatureKey 的快速定位（用于你所说的 signature 索引体系）
 */

export type DuplicateKeyReport = {
  dupKey: string;
  className: string;
  idField: string;
  idValue: string;
  count: number;
  examples: Array<{ uid: string; source?: string }>;
};

export class FeatureStore {
  /** 全量记录（当前 world） */
  public readonly all: FeatureRecord[];

  /** Class -> records */
  public readonly byClass: Record<string, FeatureRecord[]> = {};

  /** Class -> idValue -> records */
  public readonly byClassId: Record<string, Record<string, FeatureRecord[]>> = {};

  /** signatureIndex: Class -> signatureKey -> entries[] */
  public readonly signatureIndex: Record<string, Record<string, SignatureEntry[]>> = {};

  /** 线颜色索引（按可用的 lineId 字段） */
  public readonly lineColorIndex: Record<string, string> = {};
  private readonly railway:Record<RailwayRole,FeatureRecord[]>={lines:[],platforms:[],stationAreas:[],stations:[],turnouts:[],displayLines:[],platformFootprints:[]};
  private readonly configuration?:ConfigPackageV3;
  get worlds() { return this.configuration?.application?.worlds; }

  constructor(records: FeatureRecord[], options?:{configuration?:ConfigPackageV3;railwaySelectors?:RailwaySelectors;railwayRecords?:FeatureRecord[]}) {
    this.all = records;
    this.configuration=options?.configuration;
    if(options?.configuration&&options.configuration.contractRevision>=26){
      const source=options.railwayRecords??records;
      const snapshot=snapshotForRecords(options.configuration,source.map(r=>r.featureInfo));
      for(const r of source){bindRelationReader(r,r.featureInfo,snapshot);bindRelationReader(r.featureInfo,r.featureInfo,snapshot);}
    }


    for (const r of records) {
      const cls = r.meta.Class || 'UNKNOWN';
      (this.byClass[cls] ??= []).push(r);

      if (r.meta.idValue) {
        const m = (this.byClassId[cls] ??= {});
        (m[r.meta.idValue] ??= []).push(r);
      }

      // signature index
      const c = (this.signatureIndex[cls] ??= {});
      (c[r.meta.signatureKey] ??= []).push({
        uid: r.uid,
        signatureKey: r.meta.signatureKey,
        sig: r.meta.sig,
        groups: r.meta.groups,
        source: r.meta.source,
      });

    }
    // Shared relationships include hidden map-button records and are independent
    // of the narrower navigation participation selectors.
    const selectors=options?.railwaySelectors??defaultRailwaySelectors();
    for(const r of options?.railwayRecords??records){
      const roles=(['lines','platforms','stationAreas','stations','turnouts','displayLines','platformFootprints'] as const).filter(role=>scopeRows(selectors[role]??[]).some(row=>row.condition==='include'&&row.path.class===r.meta.Class));
      const legacyLine=!options?.railwaySelectors&&['LINE','LIN','RMP_LINE'].includes(r.meta.Class);
      if(!roles.length&&!legacyLine)continue;
      // Read classification once, and never touch subtype fields on unrelated
      // geometry records. Repeated roles may share Class (RIL) but not Kind.
      const fi=r.featureInfo,path={Class:r.meta.Class,Kind:fi.Kind,SKind:fi.SKind??fi.Skind,SKind2:fi.SKind2??fi.Skind2};
      for(const role of roles)if(matchesRaw(selectors[role]??[],path))this.railway[role].push(r);
      if(legacyLine)this.railway.lines.push(r);
      if (this.railway.lines[this.railway.lines.length-1]===r) {
        const lineId = String((r.featureInfo as any)?.ID ?? (r.featureInfo as any)?.lineID ?? (r.featureInfo as any)?.ID ?? '').trim();
        const color = String((r.featureInfo as any)?.color ?? (r.featureInfo as any)?.Color ?? '').trim();
        if (lineId && color) this.lineColorIndex[lineId] = color;
      }
    }
  }

  railwayRecords(role:RailwayRole):readonly FeatureRecord[]{return this.railway[role];}
  matchesReadScope(record:FeatureRecord,scope:ClassificationPath):boolean{return matchesClassificationReadScope(this.configuration,recordCategory(record.featureInfo),scope);}
  railwayById(role:RailwayRole,id:string):FeatureRecord|undefined {
    const matches=this.railway[role].filter(r=>String(r.featureInfo?.ID??r.meta.idValue??'')===id);
    return matches.length===1?matches[0]:undefined;
  }

  hasClass(cls: string) {
    return (this.byClass[cls]?.length ?? 0) > 0;
  }

  hasSameIdInClass(targetClass: string, idValue: string) {
    if (!idValue) return false;
    return (this.byClassId[targetClass]?.[idValue]?.length ?? 0) > 0;
  }

  /**
   * 读取“关联线路颜色”：
   * - 优先从 groups.Lines / groups.lines 中找 color
   * - 其次从 featureInfo.ID / lineID 对应到全局线路索引
   */
  findRelatedLineColor(r: FeatureRecord): string | null {
    const g = r.meta.groups as any;
    const lines = (g?.Lines ?? g?.lines ?? g?.LINEs ?? null) as any[] | null;
    if (Array.isArray(lines) && lines.length > 0) {
      const c = String(lines[0]?.color ?? lines[0]?.Color ?? '').trim();
      if (c) return c;
    }

    const fid = String((r.featureInfo as any)?.LineID ?? (r.featureInfo as any)?.lineId ?? (r.featureInfo as any)?.lineID ?? (r.featureInfo as any)?.ID ?? '').trim();
    if (fid && this.lineColorIndex[fid]) return this.lineColorIndex[fid];

    // 兜底：在全量里线性扫一次（可读性优先）
    if (fid) {
      for (const x of this.railway.lines) {
        const id = String((x.featureInfo as any)?.ID ?? (x.featureInfo as any)?.lineID ?? (x.featureInfo as any)?.ID ?? '').trim();
        if (id === fid) {
          const c = String((x.featureInfo as any)?.color ?? (x.featureInfo as any)?.Color ?? '').trim();
          if (c) return c;
        }
      }
    }
    return null;
  }

  /**
   * 输出 Class + idField + idValue 级别的重复 key 报告（用于排查“同 key 导致渲染覆盖/堆叠异常”）。
   */
  buildDuplicateKeyReport(): DuplicateKeyReport[] {
    const acc: Record<string, DuplicateKeyReport> = {};
    for (const r of this.all) {
      const cls = r.meta.Class || 'UNKNOWN';
      const idField = r.meta.idField;
      const idValue = r.meta.idValue;
      if (!idField || !idValue) continue;
      const dupKey = `${cls}|${idField}=${idValue}`;
      const item = (acc[dupKey] ??= {
        dupKey,
        className: cls,
        idField,
        idValue,
        count: 0,
        examples: [],
      });
      item.count += 1;
      if (item.examples.length < 5) item.examples.push({ uid: r.uid, source: r.meta.source });
    }

    return Object.values(acc).filter(x => x.count > 1);
  }
}
