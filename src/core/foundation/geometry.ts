export type MultipartGeometryKind = 'Point' | 'LineString' | 'Polygon';
export type MultipartCoord = { x: number; y: number; z: number };
export type MultipartPointGeometry = { type: 'Point'; parts: MultipartCoord[] };
export type MultipartLineGeometry = { type: 'LineString'; parts: MultipartCoord[][] };
export type MultipartPolygonGeometry = { type: 'Polygon'; parts: MultipartCoord[][][] };
export type MultipartGeometry = MultipartPointGeometry | MultipartLineGeometry | MultipartPolygonGeometry;

export function firstMultipartCoordinate(geometry: MultipartGeometry | null): MultipartCoord | null {
  if (!geometry) return null;
  if (geometry.type === 'Point') return geometry.parts[0] ?? null;
  if (geometry.type === 'LineString') return geometry.parts[0]?.[0] ?? null;
  return geometry.parts[0]?.[0]?.[0] ?? null;
}

export function flattenMultipartCoordinates(geometry: MultipartGeometry | null): MultipartCoord[] {
  if (!geometry) return [];
  if (geometry.type === 'Point') return geometry.parts;
  if (geometry.type === 'LineString') return geometry.parts.flat();
  return geometry.parts.flat(2);
}

/** Input coordinates are already in world units. No implicit block-centre or height conversion. */
export type WorldPoint = {x:number; z:number; y?:number};
export function worldPoint(axes: readonly string[], point: readonly number[]): WorldPoint {
  if (axes.length !== point.length || !Array.from(point).every(n =>
    Number.isFinite(n) && !Object.is(n,-0) && (!Number.isInteger(n) || Number.isSafeInteger(n))
  )) throw Error('COORDINATE_INVALID');
  if (axes.length === 2 && axes[0] === 'x' && axes[1] === 'z') return {x:point[0], z:point[1]};
  if (axes.length === 3 && axes[0] === 'x' && axes[1] === 'y' && axes[2] === 'z') {
    return {x:point[0], y:point[1], z:point[2]};
  }
  throw Error('AXES_UNSUPPORTED');
}

export function requireHeight(point: WorldPoint) {
  return point.y === undefined
    ? {status:'missing' as const, missing:['y']}
    : {status:'ok' as const, value:point.y};
}
