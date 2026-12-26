import {pathHitStyle} from '../../../core/display/hit';
import L from 'leaflet';
import type {FeatureRecord} from './renderPrimitives';
export function createNativePathHitProxy(
  type: FeatureRecord['type'],
  lineLatLngs: L.LatLngExpression[],
  polygonLatLngs: L.LatLngExpression[],
  pane: string,
  visibleWeight: number,
  tolerance: number,
  targets?:{boundary?:boolean;interior?:boolean},
): L.Layer {
  const style: L.PathOptions = {
    pane,
    color: '#000000',
    ...pathHitStyle(type,visibleWeight,tolerance,targets),
    opacity: 0.001,
    fillColor: '#000000',
    fillOpacity: 0.001,
    interactive: true,
    className: 'ria-config-hit-proxy',
  };
  return type === 'Polyline'
    ? L.polyline(lineLatLngs, style)
    : L.polygon(polygonLatLngs, style);
}
