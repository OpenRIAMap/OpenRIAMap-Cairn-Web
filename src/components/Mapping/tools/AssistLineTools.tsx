import {webMessage} from '../../../i18n/web';
import {mountAssistGrid,normalizeAssistGrid,snapAssistGrid,type AssistGridSettings} from './assistGrid';
import {AssistFeatureSearch,type AssistFeatureOption} from './AssistFeatureSearch';
import {readMultipartGeometry} from '#cairn/data';
import type {MultipartGeometry} from '#cairn/foundation';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';

import type { DynmapProjection } from '@/lib/DynmapProjection';
import type { FeatureRecord } from '@/components/Rules/rendering/renderPrimitives';
import { DraggablePanel } from '@/components/DraggablePanel/DraggablePanel';
import { Link, X } from 'lucide-react';
import AppButton from '@/components/ui/AppButton';

export type WorldPoint = { x: number; z: number };

type AssistLineMode = 'fixedLine' | 'coordSystem' | 'pickFeature' | 'fullGrid';
type FixedAxis = 'x' | 'z';

type GeometryRings = {
  rings: WorldPoint[][];
  closed: boolean[];
};

// ---- 0.5 四舍五入：支持负数对称（避免 0.5 边界在负数方向的偏差） ----
const round05 = (n: number) => {
  if (!Number.isFinite(n)) return n;
  const s = n < 0 ? -1 : 1;
  const a = Math.abs(n);
  return s * (Math.round((a + Number.EPSILON) * 2) / 2);
};

const fmt05 = (n: number) => {
  const v = round05(n);
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
};

type AssistLineTarget =
  | {kind:'fullGrid';grid:AssistGridSettings;label:string}
  | {
      kind: 'fixedLine';
      axis: FixedAxis;
      value: number; // 支持 0.5
      label: string;
    }
  | {
      kind: 'coordSystem';
      xRef: number; // 支持 0.5
      zRef: number; // 支持 0.5
      label: string;
    }
  | {
      kind: 'leafletFeature';
      label: string;
      geom: GeometryRings;
    };

export type AssistLineSnapResult = {
  point: WorldPoint;
  snapped: boolean;
  dist: number | null;
  targetLabel: string | null;
};

export type AssistLineToolsHandle = {
  /**
   * 通用“辅助线贴附”能力：用于绘制/编辑/控制点移动/控制点插入等。
   * 规则：当距离 <= 阈值时，返回修正后的点；否则原样返回，不拦截。
   */
  transformWorldPoint: (p: WorldPoint) => AssistLineSnapResult;

  /** 便于上层 UI/日志读取（可选用） */
  getThreshold: () => number;
  getTargetLabel: () => string | null;
  isEnabled: () => boolean;
};

type AssistLineToolsProps = {
  contextKey?:string;
  getMountedRecords?:()=>Record<string,unknown>[];
  mapReady: boolean;
  leafletMapRef: MutableRefObject<L.Map | null>;
  projectionRef: MutableRefObject<DynmapProjection | null>;

  /** 初始阈值（格）；默认 20 */
  defaultThreshold?: number;

  /** DraggablePanel 默认位置（桌面端） */
  defaultPanelPosition?: { x: number; y: number };
};

const Y_FOR_DISPLAY = -64;

// 固定直线参考线显示用：足够大的范围（仅用于可视化，不用于计算“无限”效果）
const VIS_EXTENT = 300000;

/* -------------------- 几何工具：最近点 -------------------- */

function clamp01(n: number) {
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function closestPointOnSegment(p: WorldPoint, a: WorldPoint, b: WorldPoint) {
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const apx = p.x - a.x;
  const apz = p.z - a.z;
  const denom = abx * abx + abz * abz;

  // 退化段
  if (!Number.isFinite(denom) || denom <= 1e-12) {
    const d = Math.hypot(p.x - a.x, p.z - a.z);
    return { point: { ...a }, t: 0, dist: d };
  }

  const t = clamp01((apx * abx + apz * abz) / denom);
  const q = { x: a.x + abx * t, z: a.z + abz * t };
  const d = Math.hypot(p.x - q.x, p.z - q.z);
  return { point: q, t, dist: d };
}

function closestPointOnRings(p: WorldPoint, geom: GeometryRings) {
  let best = {
    point: null as WorldPoint | null,
    dist: Number.POSITIVE_INFINITY,
  };

  for (let r = 0; r < geom.rings.length; r++) {
    const ring = geom.rings[r];
    const closed = geom.closed[r];
    if (!Array.isArray(ring) || ring.length < 2) continue;

    const n = ring.length;
    const lastSeg = closed ? n : n - 1;

    for (let i = 0; i < lastSeg; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % n];
      const cand = closestPointOnSegment(p, a, b);
      if (cand.dist < best.dist) {
        best = { point: cand.point, dist: cand.dist };
      }
    }
  }

  return best;
}

/* -------------------- Leaflet rings 解析（polyline/polygon 兼容嵌套结构） -------------------- */

function isLatLngLike(v: any): v is L.LatLng {
  return v && typeof v.lat === 'number' && typeof v.lng === 'number';
}

function collectLatLngArrays(input: any, out: L.LatLng[][]) {
  if (!Array.isArray(input) || input.length === 0) return;

  const first = input[0];
  if (isLatLngLike(first)) {
    out.push(input as L.LatLng[]);
    return;
  }

  for (const child of input) collectLatLngArrays(child, out);
}

function ringsFromLeafletPolyline(poly: L.Polyline): L.LatLng[][] {
  const raw = poly.getLatLngs() as any;
  const out: L.LatLng[][] = [];
  collectLatLngArrays(raw, out);
  return out;
}

function visitLayerDeep(layer: L.Layer, visitor: (layer: L.Layer) => void) {
  visitor(layer);
  const anyLayer = layer as any;
  if (typeof anyLayer.eachLayer === 'function') {
    anyLayer.eachLayer((child: L.Layer) => visitLayerDeep(child, visitor));
  }
}

function getLayerPixelDistance(map: L.Map, layer: L.Polyline, latlng: L.LatLng): number | null {
  const anyLayer = layer as any;
  const mapPoint = map.latLngToLayerPoint(latlng);
  const closest = typeof anyLayer.closestLayerPoint === 'function' ? anyLayer.closestLayerPoint(mapPoint) : null;
  if (!closest) return null;
  return Math.hypot(closest.x - mapPoint.x, closest.y - mapPoint.y);
}

function buildTargetLabelFromFeature(r: FeatureRecord): string {
  const fi = (r as any)?.featureInfo ?? {};
  const name = String(fi?.Name ?? fi?.name ?? '').trim();
  const id = String(fi?.ID ?? fi?.id ?? '').trim();
  const cls = String((r as any)?.meta?.Class ?? '').trim();
  const core = name || id || cls || 'Rules';
  return `Rules：${core}`;
}

function targetFromGeometry(geometry:MultipartGeometry,label:string):AssistLineTarget|null{
  if(geometry.type==='Point')return null;
  const rings=geometry.type==='Polygon'?geometry.parts.flat():geometry.parts;
  if(!rings.length||rings.some(ring=>ring.length<(geometry.type==='Polygon'?3:2)))return null;
  return {kind:'leafletFeature',label,geom:{rings:rings.map(ring=>ring.map(({x,z})=>({x,z}))),closed:rings.map(()=>geometry.type==='Polygon')}};
}
function buildTargetFromRuleFeature(r:FeatureRecord):AssistLineTarget|null{
  if(!r||(r.type!=='Polyline'&&r.type!=='Polygon'))return null;
  const geometry=r.multipartGeometry??readMultipartGeometry(r.featureInfo,r.type==='Polygon'?'Polygon':'LineString').geometry;
  if(geometry)return targetFromGeometry(geometry,buildTargetLabelFromFeature(r));
  const ring=(r.coords3??[]).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z));
  return ring.length>=2?{kind:'leafletFeature',label:buildTargetLabelFromFeature(r),geom:{rings:[ring],closed:[r.type==='Polygon']}}:null;
}

function buildTargetLabelFromLayer(layer: L.Polyline): string {
  const bound = (layer as any).__riaAssistRuleFeature as any;
  if (bound && typeof bound === 'object') {
    const fi = bound.featureInfo ?? {};
    const name = String(fi?.Name ?? fi?.name ?? '').trim();
    const id = String(fi?.ID ?? fi?.id ?? '').trim();
    const cls = String(bound?.meta?.Class ?? '').trim();
    const core = name || id || cls || `Rules#${L.Util.stamp(layer)}`;
    return `Rules：${core}`;
  }
  const isPolygon = layer instanceof L.Polygon;
  return `Leaflet#${L.Util.stamp(layer)}（${isPolygon ? '面' : '线'}）`;
}

/* -------------------- 组件 -------------------- */

export default forwardRef<AssistLineToolsHandle, AssistLineToolsProps>(function AssistLineTools(props, ref) {
  const {
    mapReady,
    contextKey,
    getMountedRecords,
    leafletMapRef,
    projectionRef,
    defaultThreshold = 20,
    defaultPanelPosition = { x: 16, y: 260 },
  } = props;

  const initThreshold = round05(defaultThreshold);

  const [enabled, setEnabled] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);

  // 阈值（格）
  const [threshold, setThreshold] = useState<number>(initThreshold);
  const [thresholdInput, setThresholdInput] = useState<string>(fmt05(initThreshold));

  // 模式
  const [mode, setMode] = useState<AssistLineMode>('pickFeature');
  const [gridX,setGridX]=useState('0'),[gridZ,setGridZ]=useState('0'),[gridSpacing,setGridSpacing]=useState('10');
  const [gridColor,setGridColor]=useState<AssistGridSettings['color']>('#ffffff');
  const [gridWidth,setGridWidth]=useState('1');
  const [gridDense,setGridDense]=useState(false);
  const contextRef=useRef(contextKey);


  // 固定直线参数
  const [fixedAxis, setFixedAxis] = useState<FixedAxis>('x');
  const [fixedValueInput, setFixedValueInput] = useState<string>('');

  // 参考坐标系参数：两条固定直线（x=... 与 z=...）
  const [csXInput, setCsXInput] = useState<string>('');
  const [csZInput, setCsZInput] = useState<string>('');

  // 目标与状态
  const [target, setTarget] = useState<AssistLineTarget | null>(null);
  const [picking, setPicking] = useState(false);
  const [statusText, setStatusText] = useState<string>('');

  // 高亮组
  const highlightGroupRef = useRef<L.LayerGroup | null>(null);

  // 选择模式：记录绑定的 click handler
  const pickLayersRef = useRef<L.Layer[]>([]);
  const pickHandlerRef = useRef<((e: any) => void) | null>(null);
  const rulePickEventHandlerRef = useRef<EventListener | null>(null);
  const assistPickModeOwnedRef = useRef(false);

  const setMapCursor = useCallback(
    (cursor: string | null) => {
      const map = leafletMapRef.current;
      if (!map) return;
      map.getContainer().style.cursor = cursor ?? '';
    },
    [leafletMapRef]
  );

  const toWorld = useCallback(
    (latlng: L.LatLng): WorldPoint | null => {
      const proj = projectionRef.current;
      if (!proj) return null;
      const loc = proj.latLngToLocation(latlng, Y_FOR_DISPLAY);
      return { x: loc.x, z: loc.z };
    },
    [projectionRef]
  );

  const toLatLng = useCallback(
    (p: WorldPoint): L.LatLng | null => {
      const proj = projectionRef.current;
      if (!proj) return null;
      return proj.locationToLatLng(p.x, Y_FOR_DISPLAY, p.z);
    },
    [projectionRef]
  );

  /* -------------------- Leaflet 容器挂载/卸载 -------------------- */
  useEffect(() => {
    if (!mapReady) return;
    const map = leafletMapRef.current;
    if (!map) return;

    if (!highlightGroupRef.current) highlightGroupRef.current = L.layerGroup();
    if (!map.hasLayer(highlightGroupRef.current)) highlightGroupRef.current.addTo(map);

    return () => {
      if (highlightGroupRef.current && map.hasLayer(highlightGroupRef.current)) {
        map.removeLayer(highlightGroupRef.current);
      }
    };
  }, [mapReady, leafletMapRef]);

  useEffect(()=>{
    const map=leafletMapRef.current,projection=projectionRef.current;
    if(!mapReady||!map||!projection||!enabled||target?.kind!=='fullGrid'){setGridDense(false);return;}
    return mountAssistGrid(map,projection,target.grid,setGridDense);
  },[mapReady,enabled,target,leafletMapRef,projectionRef,contextKey]);

  /* -------------------- 高亮渲染 -------------------- */
  useEffect(() => {
    const map = leafletMapRef.current;
    const proj = projectionRef.current;
    const hg = highlightGroupRef.current;
    if (!map || !proj || !hg) return;

    hg.clearLayers();
    if (!enabled || !target || target.kind==='fullGrid') return;

    if (target.kind === 'leafletFeature') {
      for (const ring of target.geom.rings) {
        if (!ring || ring.length < 2) continue;
        const latlngs = ring.map((p) => proj.locationToLatLng(p.x, Y_FOR_DISPLAY, p.z)).filter(Boolean) as L.LatLng[];
        if (latlngs.length < 2) continue;

        const hl = L.polyline(latlngs, {
          color: '#ffffff',
          weight: 4,
          dashArray: '4 8',
          opacity: 0.85,
          interactive: false,
        });
        (hl as any).__riaAssistIgnore = true;
        hl.addTo(hg);
      }
      return;
    }

    if (target.kind === 'fixedLine') {
      const a: WorldPoint =
        target.axis === 'x' ? { x: target.value, z: -VIS_EXTENT } : { x: -VIS_EXTENT, z: target.value };
      const b: WorldPoint =
        target.axis === 'x' ? { x: target.value, z: VIS_EXTENT } : { x: VIS_EXTENT, z: target.value };

      const lla = toLatLng(a);
      const llb = toLatLng(b);
      if (!lla || !llb) return;

      const hl = L.polyline([lla, llb], {
        color: '#ffffff',
        weight: 4,
        dashArray: '4 8',
        opacity: 0.85,
        interactive: false,
      });
      (hl as any).__riaAssistIgnore = true;
      hl.addTo(hg);

      return;
    }

    if (target.kind === 'coordSystem') {
      // x=常量（竖线）+ z=常量（横线）
      const ax: WorldPoint = { x: target.xRef, z: -VIS_EXTENT };
      const bx: WorldPoint = { x: target.xRef, z: VIS_EXTENT };
      const az: WorldPoint = { x: -VIS_EXTENT, z: target.zRef };
      const bz: WorldPoint = { x: VIS_EXTENT, z: target.zRef };

      const llax = toLatLng(ax);
      const llbx = toLatLng(bx);
      const llaz = toLatLng(az);
      const llbz = toLatLng(bz);
      if (!llax || !llbx || !llaz || !llbz) return;

      const hlx = L.polyline([llax, llbx], {
        color: '#ffffff',
        weight: 4,
        dashArray: '4 8',
        opacity: 0.85,
        interactive: false,
      });
      (hlx as any).__riaAssistIgnore = true;
      hlx.addTo(hg);

      const hlz = L.polyline([llaz, llbz], {
        color: '#ffffff',
        weight: 4,
        dashArray: '4 8',
        opacity: 0.85,
        interactive: false,
      });
      (hlz as any).__riaAssistIgnore = true;
      hlz.addTo(hg);

      return;
    }
  }, [enabled, target, leafletMapRef, projectionRef, toLatLng]);

  const setRuleAssistPickMode = useCallback((active: boolean) => {
    if (typeof window === 'undefined') return;
    if (assistPickModeOwnedRef.current === active) return;
    assistPickModeOwnedRef.current = active;
    window.dispatchEvent(new CustomEvent('ria:assist-pick-mode', { detail: { active } }));
  }, []);

  /* -------------------- 选择模式：取消/开始 -------------------- */
  const cancelPicking = useCallback(() => {
    setPicking(false);
    setMapCursor(null);

    const map = leafletMapRef.current;
    const handler = pickHandlerRef.current;
    if (map && handler) map.off('click', handler);

    if (typeof window !== 'undefined' && rulePickEventHandlerRef.current) {
      window.removeEventListener('ria:assist-pick-feature', rulePickEventHandlerRef.current);
    }

    pickLayersRef.current = [];
    pickHandlerRef.current = null;
    rulePickEventHandlerRef.current = null;
    setRuleAssistPickMode(false);
  }, [leafletMapRef, setMapCursor, setRuleAssistPickMode]);

  const beginPicking = useCallback(() => {
    if (!mapReady) return;
    if (!enabled) return;

    const map = leafletMapRef.current;
    if (!map) return;

    // 仅“选择要素”模式允许拾取
    if (mode !== 'pickFeature') return;

    cancelPicking();

    setPicking(true);
    setMapCursor('crosshair');
    setStatusText(webMessage('web.AssistLineTools.1154468bb79f'));
    setRuleAssistPickMode(true);

    const ruleCandidates: L.Polyline[] = [];
    const fallbackCandidates: L.Polyline[] = [];

    map.eachLayer((layer: L.Layer) => {
      visitLayerDeep(layer, (child) => {
        if (!(child instanceof L.Polyline)) return;
        if ((child as any).__riaAssistIgnore) return;
        if ((child as any).__riaAssistRuleFeature) {
          ruleCandidates.push(child);
          return;
        }
        const opt = (child as any).options ?? {};
        if (opt.interactive === false) return;
        fallbackCandidates.push(child);
      });
    });

    const allCandidates = [...ruleCandidates, ...fallbackCandidates];
    pickLayersRef.current = allCandidates;

    const buildTargetFromLayer = (layer: L.Polyline) => {
      const llRings = ringsFromLeafletPolyline(layer);
      const wRings: WorldPoint[][] = [];

      for (const rr of llRings) {
        const wr: WorldPoint[] = [];
        for (const ll of rr) {
          const w = toWorld(ll);
          if (w) wr.push(w);
        }
        if (wr.length >= 2) wRings.push(wr);
      }

      if (!wRings.length) return null;
      const isPolygon = layer instanceof L.Polygon;
      return {
        kind: 'leafletFeature' as const,
        label: buildTargetLabelFromLayer(layer),
        geom: { rings: wRings, closed: wRings.map(() => Boolean(isPolygon)) },
      };
    };

    const pickNearest = (candidates: L.Polyline[], latlng: L.LatLng) => {
      let bestLayer: L.Polyline | null = null;
      let bestDist = Number.POSITIVE_INFINITY;
      for (const layer of candidates) {
        const dist = getLayerPixelDistance(map, layer, latlng);
        if (!Number.isFinite(dist ?? NaN)) continue;
        if ((dist as number) < bestDist) {
          bestDist = dist as number;
          bestLayer = layer;
        }
      }
      if (!bestLayer || bestDist > 18) return null;
      return bestLayer;
    };

    const ruleHandler: EventListener = (ev) => {
      const feature = (ev as CustomEvent<any>)?.detail?.feature as FeatureRecord | undefined;
      const nextTarget = feature ? buildTargetFromRuleFeature(feature) : null;
      if (!nextTarget) {
        setStatusText(webMessage('web.AssistLineTools.4e501ee1ecf6'));
        return;
      }

      setTarget(nextTarget);
      setStatusText(webMessage('web.AssistLineTools.357615345b43',{value0:String(nextTarget.label)}));
      cancelPicking();
    };

    rulePickEventHandlerRef.current = ruleHandler;
    if (typeof window !== 'undefined') {
      window.addEventListener('ria:assist-pick-feature', ruleHandler);
    }

    const handler = (e: L.LeafletMouseEvent) => {
      const ruleLayer = pickNearest(ruleCandidates, e.latlng);
      const chosen = ruleLayer ?? pickNearest(fallbackCandidates, e.latlng);
      if (!chosen) {
        setStatusText(webMessage('web.AssistLineTools.065f18803264'));
        return;
      }

      const nextTarget = buildTargetFromLayer(chosen);
      if (!nextTarget) {
        setStatusText(webMessage('web.AssistLineTools.543be580190d'));
        return;
      }

      setTarget(nextTarget);
      setStatusText(webMessage('web.AssistLineTools.357615345b43',{value0:String(nextTarget.label)}));
      cancelPicking();
    };

    pickHandlerRef.current = handler as any;
    map.on('click', handler);
  }, [mapReady, enabled, mode, leafletMapRef, toWorld, cancelPicking, setMapCursor, setRuleAssistPickMode]);

  const searchTargets=()=>{
    const options=new Map<string,{option:AssistFeatureOption;target:AssistLineTarget}>();
    for(const record of getMountedRecords?.()??[]){
      const type=record.Type==='Polygon'?'Polygon':record.Type==='Polyline'?'LineString':null;if(!type)continue;
      const geometry=readMultipartGeometry(record,type).geometry;if(!geometry)continue;
      const id=String(record.ID??''),name=String(record.Name??''),classification=[record.Class,record.Kind,record.SKind,record.SKind2].filter(Boolean).join('/');
      const key=JSON.stringify([record.World,record.Class,id]);
      const next=targetFromGeometry(geometry,`${id}（${name}）`);if(next)options.set(key,{option:{key,id,name,description:classification},target:next});
    }
    leafletMapRef.current?.eachLayer(layer=>visitLayerDeep(layer,child=>{
      if(!(child instanceof L.Polyline)||(child as any).__riaAssistIgnore||(child as any).__riaAssistRuleFeature||child.options.interactive===false)return;
      const key='layer-'+L.Util.stamp(child),rings=ringsFromLeafletPolyline(child).map(ring=>ring.map(toWorld).filter((point):point is WorldPoint=>Boolean(point)));
      if(!rings.length)return;const label=buildTargetLabelFromLayer(child);
      options.set(key,{option:{key,id:key,name:label,description:child instanceof L.Polygon?webMessage('web.AssistLineTools.e0ce2334b50c'):webMessage('web.AssistLineTools.83ee4811d833')},target:{kind:'leafletFeature',label,geom:{rings,closed:rings.map(()=>child instanceof L.Polygon)}}});
    }));return options;
  };
  useEffect(()=>{if(contextRef.current!==contextKey){contextRef.current=contextKey;cancelPicking();setEnabled(false);setTarget(null);setStatusText('');}},[contextKey,cancelPicking]);

  // 面板关闭、禁用、或切走模式：自动退出拾取
  useEffect(() => {
    if (!enabled || !panelOpen || mode !== 'pickFeature') {
      if (picking) cancelPicking();
    }
  }, [enabled, panelOpen, mode, picking, cancelPicking]);

  // 组件卸载时保证清理
  useEffect(() => cancelPicking, [cancelPicking]);

  /* -------------------- 阈值应用 -------------------- */
  const applyThreshold = useCallback(() => {
    const v = Number(thresholdInput);
    if (!Number.isFinite(v) || v < 0) {
      setStatusText(webMessage('web.AssistLineTools.44e81da1fe96'));
      return;
    }
    const r = round05(v);
    setThreshold(r);
    setThresholdInput(fmt05(r));
    setStatusText(webMessage('web.AssistLineTools.935b859ad7db',{value0:String(fmt05(r))}));
  }, [thresholdInput]);

  /* -------------------- 固定直线应用 -------------------- */
  const applyFixedLine = useCallback(() => {
    const raw = fixedValueInput.trim();
    const v = Number(raw);
    if (!Number.isFinite(v)) {
      setStatusText(webMessage('web.AssistLineTools.13f870a9dfff'));
      return;
    }
    const r = round05(v);

    setTarget({
      kind: 'fixedLine',
      axis: fixedAxis,
      value: r,
      label: webMessage('web.AssistLineTools.7970843c0e48',{value0:String(fixedAxis === 'x' ? 'x' : 'z'),value1:String(fmt05(r))}),
    });

    setStatusText(webMessage('web.AssistLineTools.ed5fdaa28b98',{value0:String(fixedAxis === 'x' ? 'x' : 'z'),value1:String(fmt05(r))}));
  }, [fixedAxis, fixedValueInput]);

  /* -------------------- 参考坐标系应用（两条固定直线） -------------------- */
  const applyCoordSystem = useCallback(() => {
    const x = Number(csXInput.trim());
    const z = Number(csZInput.trim());
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
      setStatusText(webMessage('web.AssistLineTools.6be387d6afe2'));
      return;
    }

    const xr = round05(x);
    const zr = round05(z);

    setTarget({
      kind: 'coordSystem',
      xRef: xr,
      zRef: zr,
      label: webMessage('web.AssistLineTools.2c5d79b4f287',{value0:String(fmt05(xr)),value1:String(fmt05(zr))}),
    });

    setStatusText(webMessage('web.AssistLineTools.89165231cae3',{value0:String(fmt05(xr)),value1:String(fmt05(zr))}));
  }, [csXInput, csZInput]);

  /* -------------------- 核心：贴附计算（通用能力，向外暴露） -------------------- */
  const transformWorldPoint = useCallback(
    (p: WorldPoint): AssistLineSnapResult => {
      if (!enabled || !target) {
        return { point: p, snapped: false, dist: null, targetLabel: null };
      }

      if(target.kind==='fullGrid')return {...snapAssistGrid(p,target.grid,threshold),targetLabel:target.label};

      // 固定直线：无限延伸（算法独立于可视化 extent）
      if (target.kind === 'fixedLine') {
        const d = target.axis === 'x' ? Math.abs(p.x - target.value) : Math.abs(p.z - target.value);
        if (d <= threshold) {
          const snappedPoint: WorldPoint =
            target.axis === 'x' ? { x: target.value, z: p.z } : { x: p.x, z: target.value };
          return { point: snappedPoint, snapped: true, dist: d, targetLabel: target.label };
        }
        return { point: p, snapped: false, dist: d, targetLabel: target.label };
      }

      // 参考坐标系：两条固定直线（xRef 与 zRef）；若距离相同且都在阈值内，优先 x
      if (target.kind === 'coordSystem') {
        const dx = Math.abs(p.x - target.xRef);
        const dz = Math.abs(p.z - target.zRef);

        const xOk = dx <= threshold;
        const zOk = dz <= threshold;

        if (!xOk && !zOk) {
          return { point: p, snapped: false, dist: Math.min(dx, dz), targetLabel: target.label };
        }

        const snapToX = xOk && (!zOk || dx <= dz); // tie -> x

        if (snapToX) {
          return {
            point: { x: target.xRef, z: p.z },
            snapped: true,
            dist: dx,
            targetLabel: webMessage('web.AssistLineTools.493171714042',{value0:String(target.label)}),
          };
        }

        return {
          point: { x: p.x, z: target.zRef },
          snapped: true,
          dist: dz,
          targetLabel: webMessage('web.AssistLineTools.b5288ad11dcc',{value0:String(target.label)}),
        };
      }

      // 选择要素：最近点
      const best = closestPointOnRings(p, target.geom);
      const d = Number.isFinite(best.dist) ? best.dist : null;

      if (best.point && d !== null && d <= threshold) {
        return { point: best.point, snapped: true, dist: d, targetLabel: target.label };
      }

      return { point: p, snapped: false, dist: d, targetLabel: target.label };
    },
    [enabled, target, threshold]
  );

  useImperativeHandle(
    ref,
    () => ({
      transformWorldPoint,
      getThreshold: () => threshold,
      getTargetLabel: () => (target ? target.label : null),
      isEnabled: () => enabled,
    }),
    [transformWorldPoint, threshold, target, enabled]
  );

  /* -------------------- UI：模式按钮样式（对齐 MeasuringModule 点/线/面切换） -------------------- */
  const modeButtons = useMemo(
    () => [
      { key: 'fixedLine' as const, label: webMessage('web.AssistLineTools.f3824a785ce3') },
      { key: 'coordSystem' as const, label: webMessage('web.AssistLineTools.68d5fd70f8f6') },
      { key: 'pickFeature' as const, label: webMessage('web.AssistLineTools.e1a7f7fd1b7f') },
      {key:'fullGrid' as const,label:webMessage('web.AssistLineTools.77885d71f5a2')},
    ],
    []
  );

  return (
    <div className="mt-2">
      {/* “辅助线”按钮 */}
      <AppButton
        type="button"
        className={`w-full px-3 py-1.5 rounded text-sm border flex items-center gap-2 ${
          enabled ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-800 border-gray-300'
        }`}
        onClick={() => {
          setEnabled((v) => {
            const next = !v;
            if (next) {
              setPanelOpen(true);
              setStatusText('');
              return next;
            }

            // 关闭：清理目标与拾取
            setTarget(null);
            cancelPicking();
            setStatusText('');
            return next;
          });
        }}
        title={webMessage('web.AssistLineTools.be2e2e30f7d5')}
      >
        <Link size={16} />
        {enabled ? webMessage('web.AssistLineTools.a42c5b81f968',{value0:String(target?.label ?? '未选择')}) : webMessage('web.AssistLineTools.be2e2e30f7d5')}
      </AppButton>

      {/* 状态文本（可选） */}
      {statusText && <div className="mt-2 text-xs text-gray-700">{statusText}</div>}

      {/* 桌面端浮动面板（移动端 DraggablePanel 会返回 null） */}
      {enabled && panelOpen && (
        <DraggablePanel id="assist-line-panel" inWorkspaceSidebar defaultPosition={defaultPanelPosition}>
          <div className="bg-white border rounded shadow-md w-80">
            <div className="flex items-center justify-between px-3 py-2 border-b">
              <div className="text-sm font-semibold">{webMessage('web.AssistLineTools.be2e2e30f7d5')}</div>
              <AppButton
                type="button"
                className="p-1 rounded hover:bg-gray-100"
                onClick={() => {
                  setPanelOpen(false);
                  cancelPicking();
                }}
                title={webMessage('web.AssistLineTools.3fd47edce45b')}
              >
                <X size={16} />
              </AppButton>
            </div>

            <div className="p-3 space-y-3">
              {/* 说明 */}
              <div className="text-xs text-gray-600">{webMessage('web.AssistLineTools.83e0b0e12a7d')}<div className="mt-1">{webMessage('web.AssistLineTools.9635c3133169')}<span className="font-semibold">&le; 阈值</span>{webMessage('web.AssistLineTools.da7b0ff78ce9')}</div>
              </div>

              {/* 阈值输入 + 应用 */}
              <div className="flex items-center gap-2">
                <div className="text-xs text-gray-700 whitespace-nowrap">{webMessage('web.AssistLineTools.b308870aa450')}</div>
                <input
                  type="text"
                  value={thresholdInput}
                  onChange={(e) => setThresholdInput(e.target.value)}
                  className="flex-1 border rounded px-2 py-1 text-xs"
                  placeholder={webMessage('web.AssistLineTools.38e06c028d8b')}
                  inputMode="decimal"
                />
                <AppButton
                  type="button"
                  className="px-2 py-1 rounded text-xs border bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
                  onClick={applyThreshold}
                  title={webMessage('web.AssistLineTools.b564ec69b222')}
                >{webMessage('web.AssistLineTools.63c73c4730f4')}</AppButton>
              </div>

              {/* 模式切换（对齐点/线/面切换样式） */}
              <div>
                <div className="flex flex-wrap gap-2">
                  {modeButtons.map((m) => (
                    <AppButton
                      key={m.key}
                      type="button"
                      className={`flex-1 py-1 border text-sm ${mode === m.key ? 'bg-blue-300' : ''}`}
                      onClick={() => {
                        setMode(m.key);
                        setStatusText('');
                        // 切换非 pick 时直接退出拾取
                        if (m.key !== 'pickFeature') cancelPicking();
                      }}
                    >
                      {m.label}
                    </AppButton>
                  ))}
                </div>

                {/* 模式细节区 */}
                {mode === 'fixedLine' && (
                  <div className="mt-2 space-y-2">
                    <div className="text-xs text-gray-600">{webMessage('web.AssistLineTools.8c40aa441889')}</div>
                    <div className="flex items-center gap-2">
                      <select
                        value={fixedAxis}
                        onChange={(e) => setFixedAxis(e.target.value as FixedAxis)}
                        className="border rounded px-2 py-1 text-xs"
                      >
                        <option value="x">{webMessage('web.AssistLineTools.702486a70fd3')}</option>
                        <option value="z">{webMessage('web.AssistLineTools.d44b5bb69b0f')}</option>
                      </select>

                      <input
                        type="text"
                        value={fixedValueInput}
                        onChange={(e) => setFixedValueInput(e.target.value)}
                        className="flex-1 border rounded px-2 py-1 text-xs"
                        placeholder={webMessage('web.AssistLineTools.a74f4313a078')}
                        inputMode="decimal"
                      />

                      <AppButton
                        type="button"
                        className="px-2 py-1 rounded text-xs border bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
                        onClick={applyFixedLine}
                        title={webMessage('web.AssistLineTools.e4c2fea2e9ea')}
                      >{webMessage('web.AssistLineTools.63c73c4730f4')}</AppButton>
                    </div>
                  </div>
                )}

                {mode === 'coordSystem' && (
                  <div className="mt-2 space-y-2">
                    <div className="text-xs text-gray-600">{webMessage('web.AssistLineTools.7810b91885bf')}</div>

                    <div className="flex items-center gap-2">
                      <div className="text-xs text-gray-700 whitespace-nowrap">x</div>
                      <input
                        type="text"
                        value={csXInput}
                        onChange={(e) => setCsXInput(e.target.value)}
                        className="w-24 border rounded px-2 py-1 text-xs"
                        placeholder={webMessage('web.AssistLineTools.62a5bf90ab72')}
                        inputMode="decimal"
                      />

                      <div className="text-xs text-gray-700 whitespace-nowrap">z</div>
                      <input
                        type="text"
                        value={csZInput}
                        onChange={(e) => setCsZInput(e.target.value)}
                        className="w-24 border rounded px-2 py-1 text-xs"
                        placeholder={webMessage('web.AssistLineTools.b9458d500daf')}
                        inputMode="decimal"
                      />

                      <AppButton
                        type="button"
                        className="px-2 py-1 rounded text-xs border bg-white text-gray-800 border-gray-300 hover:bg-gray-50"
                        onClick={applyCoordSystem}
                        title={webMessage('web.AssistLineTools.435954e634b8')}
                      >{webMessage('web.AssistLineTools.63c73c4730f4')}</AppButton>
                    </div>
                  </div>
                )}

                {mode==='fullGrid'&&<div className="mt-2 space-y-2">
                  <div className="grid grid-cols-2 gap-2"><label className="text-xs">{webMessage('web.AssistLineTools.38f999266c3f')}<input aria-label={webMessage('web.AssistLineTools.23690fb4f985')} type="number" step="0.5" value={gridX} onChange={e=>setGridX(e.target.value)} className="w-full rounded border p-1"/></label><label className="text-xs">{webMessage('web.AssistLineTools.236897d6e0e4')}<input aria-label={webMessage('web.AssistLineTools.3b04c08cd750')} type="number" step="0.5" value={gridZ} onChange={e=>setGridZ(e.target.value)} className="w-full rounded border p-1"/></label></div>
                  <label className="block text-xs">{webMessage('web.AssistLineTools.13b7d58c17fa')}<input aria-label={webMessage('web.AssistLineTools.191a123948e0')} type="number" min="0.5" step="0.5" value={gridSpacing} onChange={e=>setGridSpacing(e.target.value)} className="mt-1 w-full rounded border p-1"/></label>
                  <label className="block text-xs">{webMessage('web.AssistLineTools.0dd8e40ab20f')}<select aria-label={webMessage('web.AssistLineTools.66cf33cdbe22')} value={gridColor} onChange={e=>setGridColor(e.target.value as AssistGridSettings['color'])} className="ml-2 rounded border p-1"><option value="#ffffff">{webMessage('web.AssistLineTools.5a71bb1219c4')}</option><option value="#000000">{webMessage('web.AssistLineTools.4a67686b3ef5')}</option></select></label><label className="block text-xs">{webMessage('web.AssistLineTools.bc4d1495c1ff')}<input aria-label={webMessage('web.AssistLineTools.b22d49f69bf9')} type="number" min="0" step="any" value={gridWidth} onChange={event=>setGridWidth(event.target.value)} className="mt-1 w-full rounded border p-1"/></label>
                  <AppButton type="button" className="rounded border px-3 py-1" onClick={()=>{try{const grid=normalizeAssistGrid(gridX,gridZ,gridSpacing,gridColor,gridWidth);setGridX(String(grid.x));setGridZ(String(grid.z));setGridSpacing(String(grid.spacing));setGridWidth(String(grid.widthPx??1));setTarget({kind:'fullGrid',grid,label:webMessage('web.AssistLineTools.b41c2bb79a47',{value0:String(grid.x),value1:String(grid.z),value2:String(grid.spacing)})});cancelPicking();setStatusText(webMessage('web.AssistLineTools.28423c9b2eb9'));}catch(error){setStatusText(error instanceof Error?error.message:String(error));}}}>{webMessage('web.AssistLineTools.63c73c4730f4')}</AppButton>
                  {gridDense?<p role="status" className="text-xs">{webMessage('web.AssistLineTools.7765bf011e88')}</p>:null}
                </div>}
                {mode === 'pickFeature' && (
                  <div className="mt-2 space-y-2">
                    <div className="text-xs text-gray-600">{webMessage('web.AssistLineTools.8d9222b50166')}</div><AssistFeatureSearch getOptions={()=>[...searchTargets().values()].map(item=>item.option)} onApply={key=>{const match=searchTargets().get(key);if(!match)return false;setTarget(match.target);cancelPicking();setStatusText(webMessage('web.AssistLineTools.40dc66c9497b')+match.target.label);return true;}}/>

                    <div className="flex items-center gap-2">
                      <AppButton
                        type="button"
                        className={`px-2 py-1 rounded text-xs border ${
                          picking ? 'bg-blue-600 text-white border-blue-700' : 'bg-white text-gray-800 border-gray-300'
                        }`}
                        onClick={beginPicking}
                        title={webMessage('web.AssistLineTools.780de848a418')}
                      >{webMessage('web.AssistLineTools.780de848a418')}</AppButton>
                      <div className="text-[11px] text-gray-500">{webMessage('web.AssistLineTools.ab2fd334aa7d')}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* 当前目标 */}
              <div className="text-xs">{webMessage('web.AssistLineTools.ee1eb742bec1')}<span className="font-semibold">{target ? target.label : webMessage('web.AssistLineTools.3c5045c728a5')}</span>
              </div>

              {/* 清除/退出：不受模式影响，置于当前目标和说明中间 */}
              <div className="flex items-center gap-2">
                <AppButton
                  type="button"
                  className="px-2 py-1 rounded text-xs bg-gray-200 text-gray-900"
                  onClick={() => {
                    setTarget(null);
                    cancelPicking();
                    setStatusText(webMessage('web.AssistLineTools.4225b013f07d'));
                  }}
                  title={webMessage('web.AssistLineTools.d4eeca487cf3')}
                >{webMessage('web.AssistLineTools.d4eeca487cf3')}</AppButton>

                <AppButton
                  type="button"
                  className={`px-2 py-1 rounded text-xs bg-gray-200 text-gray-900 ${
                    picking ? '' : 'opacity-50 cursor-not-allowed'
                  }`}
                  onClick={() => {
                    if (!picking) return;
                    cancelPicking();
                    setStatusText(webMessage('web.AssistLineTools.0edd3ea23ec8'));
                  }}
                  title={picking ? webMessage('web.AssistLineTools.dd730e396e86') : webMessage('web.AssistLineTools.264ccb4e0c5c')}
                >{webMessage('web.AssistLineTools.63de082c7269')}</AppButton>
              </div>

              {/* 说明 */}
              <div className="text-[11px] text-gray-500">{webMessage('web.AssistLineTools.3e633a204a63')}<ul className="list-disc pl-5 mt-1 space-y-1">
                  <li>{webMessage('web.AssistLineTools.a29af14d83a7')}</li>
                  <li>{webMessage('web.AssistLineTools.326a149a3a69')}</li>
                  <li>{webMessage('web.AssistLineTools.2ee2dee6978b')}</li>
                  <li>{webMessage('web.AssistLineTools.070061d6fbcd')}</li>
                </ul>
              </div>
            </div>
          </div>
        </DraggablePanel>
      )}
    </div>
  );
});
