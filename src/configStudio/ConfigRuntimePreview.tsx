import {webMessage} from '../i18n/web';
import {usePreviewRuntime} from './usePreviewRuntime';
import { resolveNodeFieldSettings } from './nodeFieldSettings';
import type { ResolvedApplicationWorld } from '../core/project/applicationTypes';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type * as L from 'leaflet';
import { MapContainer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { createDynmapCRS, DynmapProjection } from '@/lib/DynmapProjection';
import { createDynmapTileLayer } from '@/lib/DynmapTileLayer';
import RuleDrivenLayer from '@/components/Rules/core/RuleDrivenLayer';
import { resolveGeometryProfile } from './runtime';
import { toLeafletZoom, toZoomLevel } from '@/lib/mapZoom';
import type { CategoryNode, ConfigPackageV3, GeometryKind, PreviewScenario } from './types';

export const PREVIEW_SCENARIOS: Array<{ id: PreviewScenario; label: string; geometry: GeometryKind; multipart: boolean; zoom: number }> = [
  { id: 'singlePoint', label: webMessage('web.ConfigRuntimePreview.2251eaf725bf'), geometry: 'Point', multipart: false, zoom: 6 },
  { id: 'multiPoint', label: webMessage('web.ConfigRuntimePreview.4900dc1c24cb'), geometry: 'Point', multipart: true, zoom: 6 },
  { id: 'largePolygon', label: webMessage('web.ConfigRuntimePreview.6fbcf0625ad9'), geometry: 'Polygon', multipart: false, zoom: 2 },
  { id: 'mediumPolygon', label: webMessage('web.ConfigRuntimePreview.c105bb8cd48b'), geometry: 'Polygon', multipart: false, zoom: 4 },
  { id: 'smallPolygon', label: webMessage('web.ConfigRuntimePreview.890d63ca8cbd'), geometry: 'Polygon', multipart: false, zoom: 6 },
  { id: 'tinyPolygon', label: webMessage('web.ConfigRuntimePreview.e093e7950fe7'), geometry: 'Polygon', multipart: false, zoom: 8 },
  { id: 'multiMediumPolygon', label: webMessage('web.ConfigRuntimePreview.9e203fe40781'), geometry: 'Polygon', multipart: true, zoom: 4 },
  { id: 'multiSmallPolygon', label: webMessage('web.ConfigRuntimePreview.d61adbc166c9'), geometry: 'Polygon', multipart: true, zoom: 6 },
  { id: 'singleLine', label: webMessage('web.ConfigRuntimePreview.5cec891513ce'), geometry: 'LineString', multipart: false, zoom: 6 },
  { id: 'multiLine', label: webMessage('web.ConfigRuntimePreview.373d6aee1a1e'), geometry: 'LineString', multipart: true, zoom: 6 },
];

const t = (x: number, z: number): [number, number, number] => [x, -64, z];

function coordinatesFor(scenario: PreviewScenario): Record<string, unknown> {
  const scale = scenario === 'largePolygon' ? 520 : scenario === 'mediumPolygon' || scenario === 'multiMediumPolygon' ? 160 : scenario === 'smallPolygon' || scenario === 'multiSmallPolygon' ? 58 : scenario === 'tinyPolygon' ? 16 : 42;
  const z = -32;
  if (scenario === 'singlePoint') return { CoordP: [t(0, z)] };
  if (scenario === 'multiPoint') return { CoordP: [t(-28, z - 14), t(0, z), t(28, z + 14)] };
  if (scenario === 'singleLine') return { CoordL: [[t(-scale, z + scale / 2), t(-scale / 3, z - scale / 3), t(scale / 3, z + scale / 4), t(scale, z - scale / 2)]] };
  if (scenario === 'multiLine') return { CoordL: [[t(-scale, z + scale / 2), t(-scale / 4, z - scale / 3), t(scale / 2, z + scale / 4)], [t(-scale / 2, z - scale / 2), t(scale / 4, z + scale / 3), t(scale, z - scale / 4)]] };
  const outer = [t(-scale, z - scale), t(scale, z - scale * 0.8), t(scale * 0.8, z + scale), t(-scale * 0.9, z + scale * 0.75)];
  if (scenario === 'multiMediumPolygon' || scenario === 'multiSmallPolygon') {
    // Three independent exterior rings: this is deliberate multipart geometry,
    // not an outer polygon plus a hole masquerading as a multipolygon.
    const a = [t(-scale * 1.35, z - scale * 0.65), t(-scale * 0.45, z - scale * 0.55), t(-scale * 0.58, z + scale * 0.25), t(-scale * 1.18, z + scale * 0.45)];
    const b = [t(-scale * 0.12, z - scale * 0.38), t(scale * 0.62, z - scale * 0.25), t(scale * 0.52, z + scale * 0.38), t(-scale * 0.22, z + scale * 0.22)];
    const c = [t(scale * 0.78, z - scale * 0.66), t(scale * 1.35, z - scale * 0.45), t(scale * 1.22, z + scale * 0.04), t(scale * 0.7, z - scale * 0.08)];
    return { CoordG: [[a], [b], [c]] };
  }
  return { CoordG: [[outer]] };
}

function scenarioType(scenario: PreviewScenario): 'Points' | 'Polyline' | 'Polygon' {
  return PREVIEW_SCENARIOS.find((item) => item.id === scenario)?.geometry === 'Point' ? 'Points' : PREVIEW_SCENARIOS.find((item) => item.id === scenario)?.geometry === 'LineString' ? 'Polyline' : 'Polygon';
}

function samePath(left: CategoryNode['path'], right: CategoryNode['path']): boolean {
  return left.class === right.class
    && (left.kind ?? '') === (right.kind ?? '')
    && (left.skind ?? '') === (right.skind ?? '')
    && (left.skind2 ?? '') === (right.skind2 ?? '');
}

function fixtureFor(
  path: CategoryNode['path'],
  type: 'Points' | 'Polyline' | 'Polygon',
  coordinates: Record<string, unknown>,
  id: string,
  name: string,
  extra: Record<string, unknown> = {},
) {
  return {
    ID: id,
    Name: name,
    World: 'zth',
    Class: path.class,
    ...(path.kind ? { Kind: path.kind } : {}),
    ...(path.skind ? { SKind: path.skind } : {}),
    ...(path.skind2 ? { SKind2: path.skind2 } : {}),
    Type: type,
    ...coordinates,
    ...extra,
  };
}

function typeForPath(config: ConfigPackageV3, path: CategoryNode['path']): 'Points' | 'Polyline' | 'Polygon' {
  const geometry = (['Point', 'LineString', 'Polygon'] as GeometryKind[]).find((candidate) => resolveGeometryProfile(config, path, candidate)?.enabled);
  return geometry === 'Point' ? 'Points' : geometry === 'LineString' ? 'Polyline' : 'Polygon';
}

/** A selected member needs a visibly larger external host. It is intentionally
 * not derived from the member's scenario size: equal-sized fixtures made the
 * host/member relation impossible to review visually. */
function coordinatesForExternalHost(type: 'Points' | 'Polyline' | 'Polygon'): Record<string, unknown> {
  if (type === 'Points') return { CoordP: [t(0, -32)] };
  if (type === 'Polyline') return { CoordL: [[t(-240, -32), t(0, -32), t(240, -32)]] };
  const host = [t(-230, -255), t(245, -215), t(220, 205), t(-245, 225)];
  return { CoordG: [[host]] };
}

export function makeConfigPreviewFixture(config: ConfigPackageV3, node: CategoryNode, scenario: PreviewScenario): { features: Record<string, unknown>[] } {
  const selectedType = scenarioType(scenario);
  const path = node.path;
  const selected = fixtureFor(path, selectedType, coordinatesFor(scenario), `config-preview-${scenario}`, [path.class, path.kind, path.skind, path.skind2].filter(Boolean).join('/') || path.class);
  if(config.contractRevision>=10){
    const role=resolveNodeFieldSettings(config,node.path).value.structure;
    if(role?.enabled&&role.role==='member'){
      const host=config.nodes.find(candidate=>!candidate.path.kind&&resolveNodeFieldSettings(config,candidate.path).value.structure?.enabled&&resolveNodeFieldSettings(config,candidate.path).value.structure?.role==='main');
      if(!host)return {features:[selected]};
      const id='config-preview-context-host',type=typeForPath(config,host.path),peer=fixtureFor(host.path,type,coordinatesForExternalHost(type),id,'预览主结构');
      return {features:[peer,{...selected,[role.hostField!]:id,[role.selectorField!]:'1'}]};
    }
    return {features:[selected]};
  }
  const binding = (config.contextBindings ?? []).find((candidate) => candidate.enabled && (samePath(candidate.host.classification, path) || samePath(candidate.member.classification, path)));
  if (!binding) return { features: [selected] };

  const hostId = 'config-preview-context-host';
  const selectedIsHost = samePath(binding.host.classification, path);
  const selectedWithRelation = {
    ...selected,
    ...(selectedIsHost ? { [binding.host.referenceField]: hostId } : { [binding.member.referenceField]: hostId }),
    ...(selectedIsHost ? {} : { [binding.memberSelectorField || 'ID']: '1' }),
  };
  // A host is reviewed by itself. Only a selected member receives an external
  // host fixture and its embedded floor context panel.
  if (selectedIsHost) return { features: [selectedWithRelation] };
  const peerPath = binding.host.classification;
  const peerType = typeForPath(config, peerPath);
  const peer = fixtureFor(
    peerPath,
    peerType,
    coordinatesForExternalHost(peerType),
    hostId,
    '预览主结构',
    { [binding.host.referenceField]: hostId },
  );
  return { features: [peer, selectedWithRelation] };
}

function TileLayer({ tiles, offset, onError }: { tiles: ResolvedApplicationWorld['tiles']; offset: number; onError: (message: string) => void }) {
  const map = useMap();
  useEffect(() => {
    const layer = createDynmapTileLayer('', tiles.prefix, {minZoom:offset, maxZoom:offset + 8, maxRetries:1}, tiles);
    layer.on('tileerror', () => onError('部分底图瓦片加载失败，请检查当前瓦片源。'));
    layer.on('loading', () => onError(''));
    layer.addTo(map);
    return () => { layer.remove(); };
  }, [map, tiles, offset, onError]);
  return null;
}

// The map, layer, resize observer and pending frame all have one lifetime.
// A replacement must never recover a removed Leaflet map by matching its settings.
function LockedViewport({zoom,focus,onReady,onZoom,onRuntimeError,children}: {
  zoom:number;
  focus:[number,number];
  onReady?:(map:L.Map)=>void;
  onZoom:(zoom:number)=>void;
  onRuntimeError?:(error:Error)=>void;
  children:(map:L.Map)=>ReactNode;
}) {
  const map = useMap();
  useEffect(() => { onReady?.(map); }, [map, onReady]);
  useLayoutEffect(() => {
    try {
      map.setView(focus, zoom, {animate:false});
      map.invalidateSize({pan:false, debounceMoveend:true});
    } catch (error) {
      onRuntimeError?.(error instanceof Error ? error : new Error(webMessage('web.ConfigRuntimePreview.1084f2db8440')));
    }
  }, [map, zoom, onRuntimeError, focus]);
  useLayoutEffect(() => {
    let frame = 0;
    let live = true;
    function invalidate() {
      if (!live) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!live) return;
        map.invalidateSize({pan:false, debounceMoveend:true});
        map.setView(focus, map.getZoom(), {animate:false});
      });
    }
    const observer = new ResizeObserver(invalidate);
    observer.observe(map.getContainer());
    invalidate();
    return () => {
      live = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [map, focus]);
  useEffect(() => {
    // Leaflet's native wheel zoom anchors at the cursor, which is exactly the
    // behaviour a fixed-centre rule preview must not inherit.  Own the wheel
    // event and always issue a centre-preserving setView instead.
    const container = map.getContainer();
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const delta = event.deltaY < 0 ? 1 : -1;
      const next = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), map.getZoom() + delta));
      if (next !== map.getZoom()) map.setView(focus, next, { animate: false });
    };
    const normalizeCenter = () => {
      const center = map.getCenter();
      if (Math.abs(center.lat-focus[0]) > 0.000001 || Math.abs(center.lng-focus[1]) > 0.000001) map.setView(focus, map.getZoom(), { animate: false });
      onZoom(map.getZoom());
    };
    container.addEventListener('wheel', onWheel, { passive: false });
    map.on('zoomend', normalizeCenter);
    return () => {
      container.removeEventListener('wheel', onWheel);
      map.off('zoomend', normalizeCenter);
    };
  }, [map, onZoom, focus]);
  return <>{children(map)}</>;
}

export function previewScenarioCompatible(config: ConfigPackageV3, node: CategoryNode, scenario: PreviewScenario): boolean {
  const definition = PREVIEW_SCENARIOS.find((item) => item.id === scenario);
  if (!definition) return false;
  const profile = resolveGeometryProfile(config, node.path, definition.geometry);
  return Boolean(profile?.enabled && (!definition.multipart || profile.allowMultipleParts));
}

type NeighborStatus={id:string;text:string;gapPx:number;reason?:string;pending:boolean;executionOrder:string[];outcome?:import('../components/Rules/rendering/labelLayout').PointNeighborPlacement;hidden?:boolean;candidate?:string};
const NeighborReceiver=createContext<((rows:NeighborStatus[])=>void)|undefined>(undefined);
/** The listener stays inside Leaflet; the visible diagnostics do not. */
function PointNeighborStatusListener(){
  const map=useMap(),receive=useContext(NeighborReceiver);
  useEffect(()=>{
    if(!receive)return;
    let active=true;
    const container=map.getContainer(),listener=(event:Event)=>{if(active)receive((event as CustomEvent<NeighborStatus[]>).detail);};
    receive([]);container.addEventListener('ria:point-neighbor-status',listener);
    return()=>{active=false;container.removeEventListener('ria:point-neighbor-status',listener);};
  },[map,receive]);
  return null;
}
function PointNeighborDetails({rows}:{rows:NeighborStatus[]}){
  const [open,setOpen]=useState(false);
  return rows.length?<details data-fold-transient open={open} onToggle={event=>setOpen(event.currentTarget.open)} className="my-2 min-w-0 rounded border bg-white/95 p-2 text-xs [overflow-wrap:anywhere]" aria-label={webMessage('web.ConfigRuntimePreview.641bc854f2f2')}>
    <summary className="cursor-pointer font-semibold">{webMessage('web.ConfigRuntimePreview.641bc854f2f2')}</summary>
    <div className="mt-2" aria-label={webMessage('web.ConfigRuntimePreview.6e12cd7ed0cb')}><p>{webMessage('web.ConfigRuntimePreview.21873bf77c2e')}</p>{rows.slice(0,3).map(row=>{
    const primary=row.outcome?.attempts[0],failed=primary&&!primary.accepted;
    return <p key={row.id}>{row.text}：{row.pending?webMessage('web.ConfigRuntimePreview.42a5fb4123b9'):`${row.gapPx.toFixed(2)} px`}{webMessage('web.ConfigRuntimePreview.e13f4b9835a6')}{row.executionOrder.join(' → ')} · {row.pending?webMessage('web.ConfigRuntimePreview.7237c5e5712d'):row.hidden?webMessage('web.ConfigRuntimePreview.1f76f6477e58'):primary?.accepted?webMessage('web.ConfigRuntimePreview.cc521ac05302'):webMessage('web.ConfigRuntimePreview.1523615f6897',{value0:String(row.candidate??'—')})}{failed?webMessage('web.ConfigRuntimePreview.14a3d4f2e414',{value0:String(primary.reason??'未通过约束')}):row.reason?` · ${row.reason}`:''}</p>;
  })}</div></details>:null;
}
function PointNeighborDiagnostics({scope,children}:{scope:string;children:ReactNode}){
  const [status,setStatus]=useState<{scope:string;rows:NeighborStatus[]}>({scope,rows:[]});
  const receive=useCallback((rows:NeighborStatus[])=>setStatus({scope,rows}),[scope]);
  // Keep the map children stable while records or the fold change. Its full
  // height is independent of the diagnostics, which use the scroll area below.
  return <NeighborReceiver.Provider value={receive}><div className="h-full min-h-0 min-w-0 overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-gutter:stable]" data-preview-diagnostics-viewport>
    {children}
    <PointNeighborDetails key={scope} rows={status.scope===scope?status.rows:[]}/>
  </div></NeighborReceiver.Provider>;
}

export function ConfigRuntimePreview({ config, node, scenario, position, grid=false, onRuntimeError, onMapReady, fixture, zoomRequest, onZoomChange }: { config: ConfigPackageV3; node: CategoryNode; scenario: PreviewScenario; position?:{world:string;x:number;y:number;z:number}; grid?:boolean; onRuntimeError?: (error: Error) => void; onMapReady?: (map: L.Map) => void; fixture?:{features:unknown[]}; zoomRequest?: {value:number;token:number}; onZoomChange?:(zoom:number)=>void }) {
  const preview=usePreviewRuntime(config,node.nodeId+':'+scenario+':'+(position?.world??''),position?.world),activeConfig=preview.runtime;
  const world = preview.viewport?.world;
  const offset = preview.viewport?.offset ?? 0;
  const mapKey = JSON.stringify([world?.id, world?.projection, offset]);
  // Editing a text field must not reload the base layer.
  const tileKey = JSON.stringify(world?.tiles);
  const tiles = useMemo(() => world?.tiles, [tileKey]);
  const [tileError, setTileError] = useState('');
  const scenarioDefinition = PREVIEW_SCENARIOS.find((item) => item.id === scenario) ?? PREVIEW_SCENARIOS[0];
  const renderConfig=activeConfig??config,renderNode=activeConfig?.nodes.find(item=>item.nodeId===node.nodeId)??node;
  const selectedBinding = (renderConfig.contextBindings ?? []).find((candidate) => candidate.enabled && samePath(candidate.member.classification, renderNode.path));
  const dataset = useMemo(() => {
    if (fixture) return fixture;
    const sample = makeConfigPreviewFixture(config, node, scenario);
    return world ? {...sample, features:sample.features.map(item => ({...item, World:world.id}))} : sample;
  }, [config, node, scenario, fixture, world?.id]);
  const previousFrame=useRef<{runtime:ConfigPackageV3;dataset:typeof dataset}>();
  const renderedDataset=preview.validatedConfig===config?dataset:activeConfig&&previousFrame.current?.runtime===activeConfig?previousFrame.current.dataset:{features:[]};
  useLayoutEffect(()=>{if(activeConfig&&preview.validatedConfig===config)previousFrame.current={runtime:activeConfig,dataset};},[activeConfig,preview.validatedConfig,config,dataset]);
  const projection = useMemo(() => world && new DynmapProjection(world.projection), [mapKey]);
  const focus=useMemo<[number,number]>(()=>{
    if(!position||!projection)return [0,0];
    const point=projection.locationToLatLng(position.x,position.y,position.z);
    return [point.lat,point.lng];
  },[position,projection]);
  const [zoom, setZoom] = useState(scenarioDefinition.zoom);
  useEffect(() => setZoom(scenarioDefinition.zoom), [scenarioDefinition.zoom]);
  useEffect(() => { if (zoomRequest) setZoom(zoomRequest.value); }, [zoomRequest?.token]);
  useEffect(() => { onZoomChange?.(zoom); }, [zoom, onZoomChange]);
  const leafletZoom = toLeafletZoom(zoom, offset);
  return <PointNeighborDiagnostics scope={node.nodeId+':'+scenario}><div className="relative h-full min-h-[300px] w-full min-w-0 overflow-hidden rounded-xl border border-slate-300 bg-slate-950">
    {world && projection && tiles ? <MapContainer key={mapKey} center={focus} zoom={leafletZoom} minZoom={offset} maxZoom={offset + 8} zoomControl={false} attributionControl crs={createDynmapCRS(world.projection)} className="absolute inset-0 h-full min-h-[300px] w-full" dragging={false} touchZoom={false} doubleClickZoom={false} boxZoom={false} keyboard={false} scrollWheelZoom={false} zoomSnap={1} zoomDelta={1}>
      {!grid&&<TileLayer tiles={tiles} offset={offset} onError={setTileError} />}
      <PointNeighborStatusListener />
      <LockedViewport focus={focus} zoom={leafletZoom} onReady={onMapReady} onRuntimeError={onRuntimeError} onZoom={(value) => setZoom(toZoomLevel(value, offset))}>
        {map => activeConfig ? <RuleDrivenLayer mapReady map={map} projection={projection} worldId={world.id} visible activeButtonIds={[]} bypassButtonFilter runtimeDataset={renderedDataset} disableTransientSources manageWorldLoading={false} configRuntime={activeConfig} floorPanelMode={selectedBinding||renderConfig.contractRevision>=10&&resolveNodeFieldSettings(renderConfig,renderNode.path).value.structure?.role==='member'?'embedded':'hidden'} /> : null}
      </LockedViewport>
    </MapContainer> : null}
    {preview.pending&&activeConfig?<p role="status" className="absolute bottom-3 left-3 z-[1100] rounded bg-white/95 p-2 text-xs">{webMessage('web.ConfigRuntimePreview.1fd0e6fe2431')}</p>:null}
    {tileError&&!grid ? <p role="alert" className="absolute bottom-3 left-3 right-3 z-[1100] rounded bg-rose-50/95 p-2 text-xs text-rose-800">{tileError}</p> : null}
    {!activeConfig ? <p role="status" className="absolute bottom-3 left-3 right-3 z-[1100] rounded bg-amber-50 p-2 text-xs text-amber-900">{preview.pending?webMessage('web.ConfigRuntimePreview.f89fa4e38dd0'):preview.error??'当前草稿尚未通过核验，完善条件或引用后恢复原生预览。'}</p> : null}
    <div className="absolute left-3 top-3 z-[1100] flex overflow-hidden rounded border border-slate-300 bg-white/95 shadow">
      <button type="button" className="px-3 py-1 text-lg hover:bg-slate-100" aria-label={webMessage('web.ConfigRuntimePreview.f041227eda87')} onClick={() => setZoom((value) => Math.max(0, value - 1))}>−</button>
      <span aria-live="polite" className="min-w-20 border-x px-2 py-1 text-center text-xs leading-6">{webMessage('web.ConfigRuntimePreview.f748ef84fbd3')}{zoom}</span>
      <button type="button" className="px-3 py-1 text-lg hover:bg-slate-100" aria-label={webMessage('web.ConfigRuntimePreview.167357ad89d8')} onClick={() => setZoom((value) => Math.min(8, value + 1))}>＋</button>
    </div>
  </div></PointNeighborDiagnostics>;
}

export default ConfigRuntimePreview;
