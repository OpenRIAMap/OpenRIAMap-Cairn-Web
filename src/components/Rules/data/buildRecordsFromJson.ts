import {buildFeatureMeta,type FeatureRecord,type GeoType} from '../rendering/renderPrimitives';
import {firstMultipartCoordinate,flattenMultipartCoordinates,geometryTypeFromFeatureType,readMultipartGeometry} from '@/core/geometry/multipartGeometry';
function detectGeoType(featureInfo: any): GeoType | null {
  const t = String((featureInfo as any)?.Type ?? "").trim();
  if (t === "Points" || t === "Polyline" || t === "Polygon")
    return t as GeoType;
  // 兜底：按字段猜
  if (Array.isArray((featureInfo as any)?.CoordP) || (featureInfo as any)?.coordinate) return "Points";
  if (
    Array.isArray((featureInfo as any)?.CoordL) ||
    Array.isArray((featureInfo as any)?.PLpoints) ||
    Array.isArray((featureInfo as any)?.Linepoints)
  )
    return "Polyline";
  if (
    Array.isArray((featureInfo as any)?.CoordG) ||
    Array.isArray((featureInfo as any)?.Conpoints) ||
    Array.isArray((featureInfo as any)?.Flrpoints)
  )
    return "Polygon";
  return null;
}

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

    const geometryType = geometryTypeFromFeatureType(type);
    if (!geometryType) continue;
    const geometryRead = readMultipartGeometry(item, geometryType);
    if (!geometryRead.geometry) {
      if (geometryRead.error) console.warn('[multipart-geometry]', geometryRead.error, sourceFile, item);
      continue;
    }
    r.multipartGeometry = geometryRead.geometry;
    const representative = firstMultipartCoordinate(geometryRead.geometry);
    if (!representative) continue;
    if (type === "Points") {
      r.p3 = representative;
    } else if (type === "Polyline") {
      const allParts = geometryRead.geometry.type === 'LineString' ? geometryRead.geometry.parts : [];
      if (!allParts.length || allParts.some((part) => part.length < 2)) continue;
      r.coords3 = flattenMultipartCoordinates(geometryRead.geometry);
    } else if (type === "Polygon") {
      const allParts = geometryRead.geometry.type === 'Polygon' ? geometryRead.geometry.parts : [];
      if (!allParts.length || allParts.some((part) => (part[0]?.length ?? 0) < 3)) continue;
      r.coords3 = flattenMultipartCoordinates(geometryRead.geometry);
    }

    out.push(r);
  }
  return out;
}
