import type {Map,LatLngExpression} from 'leaflet';
/** Shared manual list/avatar focus. Search, share and route views have separate policies. */
export function panToManualPlayer(map:Map,position:LatLngExpression){
  map.stop();
  map.panTo(position);
}
