import {geometryTypeFromFeatureType, readMultipartGeometry} from '../../../src/core/geometry/multipartGeometry';
import {firstMultipartCoordinate,flattenMultipartCoordinates} from '../../../src/core/foundation/geometry';

export function detectGeoType(featureInfo: Record<string,unknown>): 'Points' | 'Polyline' | 'Polygon' | null {
  const t = String(featureInfo?.Type ?? "").trim();
  if (t === "Points" || t === "Polyline" || t === "Polygon")
    return t;
  // 兜底：按字段猜
  if (Array.isArray(featureInfo?.CoordP) || featureInfo?.coordinate) return "Points";
  if (
    Array.isArray(featureInfo?.CoordL) ||
    Array.isArray(featureInfo?.PLpoints) ||
    Array.isArray(featureInfo?.Linepoints)
  )
    return "Polyline";
  if (
    Array.isArray(featureInfo?.CoordG) ||
    Array.isArray(featureInfo?.Conpoints) ||
    Array.isArray(featureInfo?.Flrpoints)
  )
    return "Polygon";
  return null;
}

export function normalizeGeometry(item:Record<string,unknown>,type:NonNullable<ReturnType<typeof detectGeoType>>){
  const kind=geometryTypeFromFeatureType(type);
  if(!kind)return {};
  const {geometry,error}=readMultipartGeometry(item,kind);
  if(!geometry)return {error};
  const point=firstMultipartCoordinate(geometry);
  if(!point)return {};
  if(geometry.type==='LineString'&&geometry.parts.some(part=>part.length<2))return {};
  if(geometry.type==='Polygon'&&geometry.parts.some(part=>(part[0]?.length??0)<3))return {};
  return {value:geometry.type==='Point'?{multipartGeometry:geometry,p3:point}
    :{multipartGeometry:geometry,coords3:flattenMultipartCoordinates(geometry)}};
}
