import {buildFeatureMeta,type FeatureRecord} from '../rendering/renderPrimitives';
import {detectGeoType,normalizeGeometry} from '@/core/data/geometry';

export function buildRecordsFromJson(
  items: any[],
  sourceFile: string,
  opts?: { excludeIds?: Set<string> },
): FeatureRecord[] {
  const out: FeatureRecord[] = [];
  let uidSeq = 1;

  for (const item of items) {
    const cls = String((item as any)?.Class ?? "").trim();
    if (!cls) continue;
    const type = detectGeoType(item);
    if (!type) continue;

    const uid = `${sourceFile}#${uidSeq++}`;
    const meta = buildFeatureMeta(item, cls, type, sourceFile);

    // 若指定了 “excludeIds”，则屏蔽固定数据源中被覆盖的同 ID 要素
    if (
      opts?.excludeIds &&
      opts.excludeIds.has(String(meta.idValue ?? "").trim())
    ) {
      continue;
    }

    const r: FeatureRecord = {
      uid,
      meta,
      featureInfo: item,
      type,
    };

    const {value,error}=normalizeGeometry(item,type);
    if(!value){
      if(error)console.warn('[multipart-geometry]',error,sourceFile,item);
      continue;
    }
    Object.assign(r,value);
    out.push(r);
  }
  return out;
}
