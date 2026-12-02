import { useCallback, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as L from 'leaflet';
import { MapContainer, useMap } from 'react-leaflet';
import { createDynmapCRS, DynmapProjection, ZTH_FLAT_CONFIG } from '../../../src/lib/DynmapProjection';
import { MAP_ZOOM_BOUNDS, toLeafletZoom } from '../../../src/lib/mapZoom';
import RuleDrivenLayer from '../../../src/components/Rules/core/RuleDrivenLayer';
import { compileConfigRuntime } from '../../../src/configStudio/runtime';
import { editableGeometryProfile } from '../../../src/configStudio/renderRuleTemplates';
import { basePointFromLegacy, defaultSymbolPlacement } from '../../../src/configStudio/pointSymbol';
import { applyApplicationSettings } from '../../../src/core/project/applicationRuntime';
import type { ConfigPackageV3, ImagePresentation, ImageSource, GeometryKind } from '../../../src/configStudio/types';
import { MapSymbolCacheSettings } from '../../../src/components/Settings/MapSymbolCacheSettings';
import ReviewConfirmationHost from '../../../src/components/Review/ReviewConfirmationHost';
import * as symbols from '../../../src/components/Rules/rendering/symbolAssets';
import * as storage from '../../../src/components/Rules/rendering/symbolAssetStore';
import { symbolObjectUrlStats } from '../../../src/components/Rules/rendering/symbolObjectUrls';
import '../../../src/styles/index.css';
import 'leaflet/dist/leaflet.css';

const params = new URLSearchParams(location.search), server = params.get('server')!;
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(server)) throw Error('Local asset server required');
const identity = await fetch('/configuration/current.json').then(r => r.json());
const base: ConfigPackageV3 = await fetch(identity.configUrl).then(r => r.json());
const mode = params.get('mode') ?? 'basic';
const presentation: ImagePresentation = { sizePx: { width: 28, height: 22 }, placement: defaultSymbolPlacement(), behavior: { anchor: 'geometry', visibility: 'independent', offsetPx: { x: 0, y: 0 } }, halo: { enabled: mode!=='nohalo', widthPx: 2, color: { mode: 'fixed', color: '#ffffff' } } };
function add(config: ConfigPackageV3, cls: string, image: ImageSource, geometry: GeometryKind = 'Point', min = 0) {
  const profile = editableGeometryProfile(geometry, 24), rule = profile.zoomPriority.rules[0];
  rule.id = cls + '-rule'; rule.when = { zoom: { min, max: 8 } }; rule.representation = geometry === 'Polygon' ? 'geometryWithPoint' : 'point';
  rule.label!.visible = false;
  const symbol = { kind: 'externalImage' as const, image, fallback: basePointFromLegacy({}, 24) };
  rule.style = geometry === 'Polygon' ? { ...rule.style, midpoint: { pointSymbol: symbol } } : { ...rule.style, pointSymbol: symbol };
  profile.zoomPriority.rules = [rule];
  config.nodes.push({ nodeId: cls, path: { class: cls }, geometryType: geometry, children: [], geometryProfiles: { [geometry]: profile }, fields: [] });
}
const initial = structuredClone(base);
add(initial, 'CAFIX', { mode: 'fixed', sourceForm: 'library', url: '/image-library/N1.png', presentation });
add(initial, 'CAMAP', { mode: 'valueMap', field: 'Choice', entries: [
  { value: 'one', sourceForm: 'url', url: server + '/one.png', presentation },
  { value: 'future', sourceForm: 'url', url: server + '/future.png', presentation },
] });
add(initial, 'CAFIELD', { mode: 'fieldUrl', field: 'SymbolUrl', presentation });
add(initial, 'CAEXT', { mode: 'externalFieldUrl', targetIdField: 'Target', targetUrlField: 'SymbolUrl', presentation });
add(initial, 'CAPOLY', { mode: 'fixed', sourceForm: 'url', url: server + '/polygon.png', presentation }, 'Polygon');
add(initial, 'CAZOOM', { mode: 'fixed', sourceForm: 'url', url: server + '/zoom-eight.png', presentation }, 'Point', 8);
const iconProfile = editableGeometryProfile('Point', 24), iconRule = iconProfile.zoomPriority.rules[0];
iconRule.when = { zoom: { min: 0, max: 8 } }; iconRule.label!.visible = false;
iconRule.style = { pointSymbol: { kind: 'icon', icon: { mode: 'single', item: { library: 'pinhead', id: 'anchor', sizePx: 13, foreground: { mode: 'fixed', color: '#111111' }, foregroundOpacity: 1, placement: defaultSymbolPlacement(), behavior: presentation.behavior } }, fallback: basePointFromLegacy({}, 24) } };
initial.nodes.push({ nodeId: 'CAICON', path: { class: 'CAICON' }, geometryType: 'Point', children: [], geometryProfiles: { Point: iconProfile }, fields: [] });
if (mode === 'cors') add(initial, 'CANOCORS', { mode: 'fixed', sourceForm: 'url', url: server + '/no-cors.png', presentation });
if (mode === 'bad') add(initial, 'CABAD', { mode: 'fixed', sourceForm: 'url', url: server + '/bad.png', presentation });
if (mode === 'large') add(initial, 'CALARGE', { mode: 'fixed', sourceForm: 'url', url: server + '/large.png', presentation });
applyApplicationSettings(initial.application);
const projection = new DynmapProjection(ZTH_FLAT_CONFIG);
const point = (Class: string, i: number, extra = {}) => ({ ID: Class, Class, Type: 'Points', World: 'zth', Name: Class, CoordP: [[(i % 4) * 18 - 30, -64, Math.floor(i / 4) * 18 - 14]], ...extra });
const polygon = [[[[25, -64, 6], [37, -64, 6], [37, -64, 18], [25, -64, 18]]]];
const dataset = { features: [point('CAFIX', 0), point('CAMAP', 1, { Choice: 'one' }), point('CAFIELD', 2, { SymbolUrl: server + '/mutable.png' }), point('CAEXT', 3, { Target: 'CAFIELD' }), point('CAZOOM', 4), point('CAICON', 6),
  { ID: 'CAPOLY', Class: 'CAPOLY', Name: 'CAPOLY', World: 'zth', Type: 'Polygon', CoordG: polygon },
  ...(mode === 'cors' ? [point('CANOCORS', 5)] : []), ...(mode === 'bad' ? [point('CABAD', 5)] : []), ...(mode === 'large' ? [point('CALARGE', 5)] : []),
] };
function Ready({ ready }: { ready: (map: L.Map) => void }) { const map = useMap(); useEffect(() => ready(map), [map, ready]); return null; }
function Fixture() {
  const [config, setConfig] = useState(initial), [map, setMap] = useState<L.Map | null>(null), [visible, setVisible] = useState(true), [mounted, setMounted] = useState(true), [card, setCard] = useState(false);
  const ready = useCallback((m: L.Map) => setMap(m), []), runtime = useMemo(() => compileConfigRuntime(config, true), [config]);
  useEffect(() => { if (map) Object.assign(window, { symbolTest: { ...symbols, ...storage, symbolObjectUrlStats, map, config, dataset, replaceImage: () => {
    const next = structuredClone(config); const image = next.nodes.find(n => n.nodeId === 'CAFIELD')!;
    image.geometryProfiles.Point!.zoomPriority.rules[0].style!.pointSymbol = { kind: 'externalImage', image: { mode: 'fixed', sourceForm: 'url', url: server + '/replacement.png', presentation }, fallback: basePointFromLegacy({}, 24) };
    setConfig(next);
  }, touchConfiguration: () => {
    const next = structuredClone(config), rule = next.nodes.find(n => n.nodeId === 'CAFIELD')!.geometryProfiles.Point!.zoomPriority.rules[0];
    rule.priority.base = (rule.priority.base ?? 0) + 1; setConfig(next);
  }, zoom: (zoom: number) => { map.setZoom(toLeafletZoom(zoom), { animate: false }); } } }); }, [map, config]);
  return <><main style={{ position: 'fixed', inset: '0 380px 0 0' }}>
    <MapContainer style={{ width: '100%', height: '100%' }} center={projection.locationToLatLng(0, -64, 0)} zoom={toLeafletZoom(6)} {...MAP_ZOOM_BOUNDS} crs={createDynmapCRS(ZTH_FLAT_CONFIG)}>
      <Ready ready={ready}/>{map && mounted ? <RuleDrivenLayer mapReady map={map} projection={projection} worldId="zth" visible={visible} activeButtonIds={[]} bypassButtonFilter runtimeDataset={dataset} disableTransientSources configRuntime={runtime} floorPanelMode="hidden"/> : null}
    </MapContainer>
  </main><aside className="space-y-4 bg-white p-4 dark:bg-neutral-900 dark:text-white" style={{ position: 'fixed', right: 0, top: 0, bottom: 0, width: 380, overflow: 'auto' }}>
    <MapSymbolCacheSettings world="zth"/><button onClick={() => setVisible(v => !v)}>显示开关</button><button onClick={() => setMounted(v => !v)}>挂载开关</button>
    <button onClick={() => document.documentElement.classList.toggle('dark')}>切换主题</button>
    <button onClick={() => setCard(true)}>打开信息卡图片</button>{card ? <img src={server + '/card-only.png'} alt="信息卡照片"/> : null}
  </aside><ReviewConfirmationHost/></>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
