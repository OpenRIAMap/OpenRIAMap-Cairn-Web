import {noteIntersection} from '../../../feedback/performance';
import {fontMeasurementEpoch} from './label/measurementEpoch';
import {displayCharacters} from './label/labelTextFormat';
import { usesScriptAwareGlyphs } from './label/lineScriptMetrics';
import { customPillMetrics } from '../../../configStudio/customPill';
import {measureRenderedLabel,type LabelMeasurementStyle} from './labelStyles';
import * as L from "leaflet";
import {
  buildTextPathApproxMetrics,
  isMostlyCjkText,
} from "./label/labelTextPath";
import { buildCjkGlyphPathApproxMetricsResult } from "./label/labelGlyphPath";
import { buildLineTextRepositionCandidates } from "./label/labelLineChainageReposition";
import { resolveLineTextViewportRect } from "./label/labelLineViewportGate";
import {getDefaultLabelPlacementCache} from './label/labelPlacementCache';
import {
  createSolver, getFontSizePx, DEFAULT_LABEL_LAYOUT_PARAMS, type LabelLayoutParams,
  type SolverRequest, type SolverLabel, type Measured,
} from '#cairn/display';
export {
  getFontSizePx, createSolver, type LineLabelViewportFailureSubtype,
  type LineLabelViewportAttemptAudit, type PolygonLayoutCandidateAudit, type LabelLayoutParams,
  DEFAULT_LABEL_LAYOUT_PARAMS, type LabelCandidateName, type LabelCandidate,
  type LabelDeclutterStrategy, type LineLabelMode, type LineTextMode,
  type TextPathFallbackMode, type LabelDeclutterConfig, type SolverRequest,
  type LabelHiddenReason, type PointNeighborPlacement, type SolverLabel, type AvoidRectPx,
  type Rect, type Measured, type LineTextViewportRectSource, type LineTextViewportRectAudit,
  type XY, type Projection, type LayoutPorts,
} from '#cairn/display';
export type LabelRequest = SolverRequest<L.LatLng,L.Point,LabelMeasurementStyle>;
export type PlacedLabel = SolverLabel<L.LatLng>;

let _runtimeParams: LabelLayoutParams = { ...DEFAULT_LABEL_LAYOUT_PARAMS };

/**
 * 外部可调用：覆盖默认参数（例如你希望提高性能/更宽松/更严格）
 * - 建议在应用启动或 RuleDrivenLayer 初始化时调用一次即可
 */
export function setLabelLayoutParams(patch: Partial<LabelLayoutParams>) {
  _runtimeParams = { ..._runtimeParams, ...patch };
}

export function getLabelLayoutParams(): LabelLayoutParams {
  return { ..._runtimeParams };
}

// ---------------------------- 外部接口（规则层） ----------------------------
const _measureCache = new Map<string, Measured>();

function measureText(
  text: string,
  font: string,
  withDot: boolean,
  dotAnchorMode?: "inline" | "anchorRight",
  pill?: LabelRequest['customPill'],
  writingMode?:LabelRequest['writingMode'],
): Measured {
  if(writingMode==='vertical'){
    const columns=text.split('\n'),size=getFontSizePx(font);
    return {w:Math.ceil(columns.length*size*1.5)+12+(withDot?14:0),h:Math.ceil(Math.max(...columns.map(column=>displayCharacters(column).length))*size*1.35)+8};
  }
  const key = `${fontMeasurementEpoch()}|${font}|${withDot ? 1 : 0}|${dotAnchorMode ?? "inline"}|${text}|${pill ? JSON.stringify([pill.size,pill.settings.lineHeightRatio,pill.settings.paddingXRatio,pill.settings.paddingYRatio,pill.settings.radiusRatio,pill.settings.strokeWidth]) : ''}`;
  const hit = _measureCache.get(key);
  if (hit) return hit;

  if (pill) {
    const lines = text.split('\n');
    let width = Math.max(...lines.map(line => Array.from(line).length * pill.size * .7)), inkHeight = pill.size;
    if (typeof document !== 'undefined') {
      const canvas = (measureText as any).__pillCanvas ?? ((measureText as any).__pillCanvas = document.createElement('canvas'));
      const context = canvas.getContext('2d');
      if (context) {
        context.font = font;
        const metrics = lines.map(line => context.measureText(line));
        width = Math.max(0, ...metrics.map((metric: TextMetrics) => Math.max(metric.width, (metric.actualBoundingBoxLeft || 0) + (metric.actualBoundingBoxRight || 0))));
        inkHeight = Math.max(pill.size, ...metrics.map((metric: TextMetrics) => (metric.actualBoundingBoxAscent || 0) + (metric.actualBoundingBoxDescent || 0)));
      }
    }
    const box = customPillMetrics(pill.size, pill.settings, width, lines.length);
    const measured = { w: Math.ceil(box.width), h: Math.ceil(Math.max(box.height, inkHeight + Math.max(0,lines.length-1)*box.lineHeight + 2*(box.paddingY+box.strokeWidth))) };
    if (_measureCache.size >= 5000) _measureCache.delete(_measureCache.keys().next().value!);
    _measureCache.set(key, measured); return measured;
  }
  // SSR/构建环境兜底：用近似估计，避免 document 未定义导致 build 报错
  if (typeof document === "undefined") {
    const fontSize = getFontSizePx(font);
    const approx = {
      w: Math.ceil(Math.max(...text.split('\n').map(line=>Array.from(line).length)) * fontSize * 0.62) + 12 + (withDot ? 14 : 0),
      h: Math.ceil(fontSize * 1.35 * text.split('\n').length) + 8,
    };
    _measureCache.set(key, approx);
    return approx;
  }

  // canvas measureText
  const canvas =
    (measureText as any).__canvas ||
    ((measureText as any).__canvas = document.createElement("canvas"));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const fontSize = getFontSizePx(font);
    const approx = {
      w: Math.ceil(Math.max(...text.split('\n').map(line=>Array.from(line).length)) * fontSize * 0.62) + 12 + (withDot ? 14 : 0),
      h: Math.ceil(fontSize * 1.35 * text.split('\n').length) + 8,
    };
    _measureCache.set(key, approx);
    return approx;
  }

  ctx.font = font;
  const metrics = {width:Math.max(...text.split('\n').map(line=>ctx.measureText(line).width))};
  const fontSize = getFontSizePx(font);

  // 你的 label HTML 有 padding + border；这里按经验值加入余量
  const w = Math.ceil(metrics.width) + 12 + (withDot ? 14 : 0);
  const h = Math.ceil(fontSize * 1.35 * text.split('\n').length) + 8;

  const measured = { w, h };
  _measureCache.set(key, measured);

  // 简单上限，防止缓存无限增长
  if (_measureCache.size > 5000) {
    const it = _measureCache.keys().next();
    if (!it.done) _measureCache.delete(it.value);
  }

  return measured;
}

function measureRequest(req:LabelRequest,text=req.text):Measured {
  return req.measurementStyle&&measureRenderedLabel(text,req.measurementStyle,!!req.withDot,req.dotAnchorMode)||measureText(text,req.font??'12px system-ui, -apple-system, Segoe UI, Roboto, sans-serif',!!req.withDot,req.dotAnchorMode,req.customPill,req.writingMode);
}

export const {layoutLabelsOnMap, acceptsOwnLabelPlacement, pointNeighborDiagnostic, hasExplicitPointSymbolCollision, isPointNeighborRequest} = createSolver<L.LatLng,L.Point,L.Map,LabelMeasurementStyle>({
  point:(x,y)=>L.point(x,y),
  params:()=>_runtimeParams,
  noteIntersection, getDefaultLabelPlacementCache, measureRequest,
  usesScriptAwareGlyphs, isMostlyCjkText, buildTextPathApproxMetrics,
  buildCjkGlyphPathApproxMetricsResult, buildLineTextRepositionCandidates, resolveLineTextViewportRect,
});
