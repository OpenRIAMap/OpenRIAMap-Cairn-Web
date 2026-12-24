/** Shared CSS, collision and hit-box origin. Screen X points right, Y down. */
export type LabelPlacement = 'center' | 'near' | 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW' | 'aboveLine' | 'belowLine';
const fractions: Record<LabelPlacement, [number, number]> = {
  center: [-.5, -.5], near: [-.5, -1.2], N: [-.5, -1], S: [-.5, 0], E: [0, -.5], W: [-1, -.5],
  NE: [0, -1], NW: [-1, -1], SE: [0, 0], SW: [-1, 0], aboveLine: [-.5, -1], belowLine: [-.5, 0],
};
export function labelPlacementTransform(placement: LabelPlacement): string {
  const [x, y] = fractions[placement];
  return `translate(${x * 100}%, ${y * 100}%)`;
}
export function labelScreenOffset(placement: LabelPlacement, offsetX = 0, offsetY = 0, screenOffsets = true): { x: number; y: number } {
  return screenOffsets ? { x: Number(offsetX) || 0, y: Number(offsetY) || 0 } : { x: 0, y: placement === 'near' ? -(Number(offsetY) || 0) : 0 };
}
export function placeLabel(anchor: { x: number; y: number }, size: { w: number; h: number }, placement: LabelPlacement, offsetX = 0, offsetY = 0, screenOffsets = true): { x: number; y: number; w: number; h: number } {
  const [x, y] = fractions[placement]; const offset = labelScreenOffset(placement, offsetX, offsetY, screenOffsets);
  return { x: anchor.x + size.w * x + offset.x, y: anchor.y + size.h * y + offset.y, w: size.w, h: size.h };
}
export function labelCandidateShift(candidate: 'C' | 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW', placement: LabelPlacement, size: { w: number; h: number }, gap: number): { dx: number; dy: number } {
  if (candidate === 'C') return { dx: 0, dy: 0 };
  const base = placeLabel({ x: 0, y: 0 }, size, placement);
  const next = placeLabel({ x: 0, y: 0 }, size, candidate);
  return { dx: next.x - base.x + (candidate.includes('E') ? gap : candidate.includes('W') ? -gap : 0), dy: next.y - base.y + (candidate.includes('N') ? -gap : candidate.includes('S') ? gap : 0) };
}

export function iconBoundsAtAnchor(anchor: { x: number; y: number }, size: [number, number], iconAnchor: [number, number], padding = 0): { x: number; y: number; w: number; h: number } {
  return { x: anchor.x - iconAnchor[0] - padding, y: anchor.y - iconAnchor[1] - padding, w: size[0] + padding * 2, h: size[1] + padding * 2 };
}

/** Shared visible ink box for fixed real-point symbols, not their hit proxy. */
export function visiblePointIconBox(anchor:{x:number;y:number},plan:{iconSize?:[number,number];iconAnchor?:[number,number];hitIconSize?:[number,number];hitIconAnchor?:[number,number];iconInkPaddingPx?:number;imageHalo?:{widthPx?:number}},alpha?:{x:number;y:number;w:number;h:number}|null) {
  if(plan.hitIconSize)return iconBoundsAtAnchor(anchor,plan.hitIconSize,plan.hitIconAnchor??[plan.hitIconSize[0]/2,plan.hitIconSize[1]/2],plan.iconInkPaddingPx??0);
  if(!alpha)return undefined;
  const size=plan.iconSize??[24,24],origin=plan.iconAnchor??[size[0]/2,size[1]/2],halo=plan.imageHalo?.widthPx??0;
  return {x:anchor.x-origin[0]+alpha.x*size[0]-halo,y:anchor.y-origin[1]+alpha.y*size[1]-halo,w:alpha.w*size[0]+2*halo,h:alpha.h*size[1]+2*halo};
}

export type SymbolCollisionBounds = { radius:number;offsetX:number;offsetY:number;box?:{x:number;y:number;w:number;h:number};anchorPx?:{x:number;y:number} };
export function symbolRect(anchor:{x:number;y:number},symbol:SymbolCollisionBounds) {
  const origin=symbol.anchorPx??anchor,box=symbol.box??{x:symbol.offsetX-symbol.radius,y:symbol.offsetY-symbol.radius,w:symbol.radius*2,h:symbol.radius*2};
  return {...box,x:origin.x+box.x,y:origin.y+box.y};
}
/** Only local symbol metrics belong to layout identity; anchorPx is reprojected each frame. */
export function symbolLayoutBounds(symbol?:SymbolCollisionBounds) {
  if(!symbol)return undefined;
  const {radius,offsetX,offsetY,box}=symbol;
  return {radius,offsetX,offsetY,box};
}
/** C preserves the authored placement. Compass shifts exclude offsets applied by placeLabel. */
export function aroundAnchorShift(candidate:Parameters<typeof labelCandidateShift>[0],placement:LabelPlacement,size:{w:number;h:number},gap:number,symbol?:SymbolCollisionBounds) {
  if(candidate==='C')return {dx:0,dy:0};
  const base=placeLabel({x:0,y:0},size,placement);
  const box=symbol?symbolRect({x:0,y:0},{...symbol,anchorPx:undefined}):{x:0,y:0,w:0,h:0};
  const x=candidate.includes('E')?box.x+box.w+gap:candidate.includes('W')?box.x-gap-size.w:box.x+(box.w-size.w)/2;
  const y=candidate.includes('N')?box.y-gap-size.h:candidate.includes('S')?box.y+box.h+gap:box.y+(box.h-size.h)/2;
  return {dx:x-base.x,dy:y-base.y};
}
export function labelOverlapsOwnSymbol(label:{x:number;y:number;w:number;h:number},anchor:{x:number;y:number},symbol?:SymbolCollisionBounds,gap=0) {
  if(!symbol)return false;
  const box=symbolRect(anchor,symbol);
  return label.x<box.x+box.w+gap&&label.x+label.w>box.x-gap&&label.y<box.y+box.h+gap&&label.y+label.h>box.y-gap;
}
/** Exact image rectangle; a geometry-anchored symbol stays fixed as Label candidates move. */
export function mergeLabelSymbolBounds(label:{x:number;y:number;w:number;h:number},anchor:{x:number;y:number},symbol:SymbolCollisionBounds) {
  const origin=symbol.anchorPx??anchor,box=symbol.box??{x:symbol.offsetX-symbol.radius,y:symbol.offsetY-symbol.radius,w:symbol.radius*2,h:symbol.radius*2};
  const x=Math.min(label.x,origin.x+box.x),y=Math.min(label.y,origin.y+box.y);
  return {x,y,w:Math.max(label.x+label.w,origin.x+box.x+box.w)-x,h:Math.max(label.y+label.h,origin.y+box.y+box.h)-y};
}

export function unionScreenRects(rects:Array<{x:number;y:number;w:number;h:number}>) {
  let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity;
  for(const rect of rects){x=Math.min(x,rect.x);y=Math.min(y,rect.y);right=Math.max(right,rect.x+rect.w);bottom=Math.max(bottom,rect.y+rect.h);}
  return {x,y,w:right-x,h:bottom-y};
}

export const POINT_NEIGHBOR_MODEL = 'primary-first-edge-gap-v2';
export const POINT_NEIGHBOR_MAX_GAP = 8;
export type CompassCandidate = 'N'|'S'|'E'|'W'|'NE'|'NW'|'SE'|'SW';
type ScreenRect = {x:number;y:number;w:number;h:number};
/** Primary is independent of the fallback allow-list; neither input is mutated. */
export function pointNeighborOrder(placement:LabelPlacement,names:readonly string[]) {
  const primary=placement==='near'||placement==='aboveLine'?'N':placement==='belowLine'?'S':placement;
  const isCompass=(name:string):name is CompassCandidate=>/^(N|S|E|W|NE|NW|SE|SW)$/.test(name);
  return isCompass(primary)?[...new Set([primary,...names.filter(isCompass)])].slice(0,8):[];
}
export function rectEdgeDistance(a:ScreenRect,b:ScreenRect):number {
  return Math.hypot(Math.max(0,a.x-b.x-b.w,b.x-a.x-a.w),Math.max(0,a.y-b.y-b.h,b.y-a.y-a.h));
}

/** One authored primary and at most seven alternatives. X/Y are never added twice. */
export function pointNeighborCandidates(args:{placement:LabelPlacement;size:{w:number;h:number};offsetX?:number;offsetY?:number;screenOffsets?:boolean;anchorOffset?:{x:number;y:number};symbol:SymbolCollisionBounds;names:readonly string[]}) {
  const {placement,size,symbol}=args;
  const box=symbolRect({x:0,y:0},{...symbol,anchorPx:undefined});
  const primary=placeLabel(args.anchorOffset??{x:0,y:0},size,placement,args.offsetX,args.offsetY,args.screenOffsets);
  const preferred=placement==='near'||placement==='aboveLine'?'N':placement==='belowLine'?'S':placement;
  const xGap=preferred.includes('E')?primary.x-box.x-box.w:preferred.includes('W')?box.x-primary.x-primary.w:0;
  const yGap=preferred.includes('N')?box.y-primary.y-primary.h:preferred.includes('S')?primary.y-box.y-box.h:0;
  const diagonal=preferred.length===2;
  const signedGap=diagonal?(xGap<0||yGap<0?-1:Math.hypot(xGap,yGap)):xGap||yGap;
  const gap=Math.max(0,signedGap);
  const outside=gap>POINT_NEIGHBOR_MAX_GAP;
  const primaryClear=signedGap>=0&&!labelOverlapsOwnSymbol(primary,{x:0,y:0},{...symbol,anchorPx:undefined})&&rectEdgeDistance(primary,box)<=POINT_NEIGHBOR_MAX_GAP;
  const names=pointNeighborOrder(placement,args.names);
  const seenRects=new Set<string>();
  const candidates=outside?[]:names.flatMap(name=>{
    if(name===preferred)return primaryClear?[{name,dx:args.anchorOffset?.x??0,dy:args.anchorOffset?.y??0}]:[];
    const d=name.length===2?gap/Math.SQRT2:gap;
    const x=name.includes('E')?box.x+box.w+d:name.includes('W')?box.x-d-size.w:box.x+(box.w-size.w)/2;
    const y=name.includes('N')?box.y-d-size.h:name.includes('S')?box.y+box.h+d:box.y+(box.h-size.h)/2;
    const base=placeLabel({x:0,y:0},size,placement,args.offsetX,args.offsetY,args.screenOffsets);
    return [{name,dx:x-base.x,dy:y-base.y}];
  }).filter(c=>{
    const rect=placeLabel({x:c.dx,y:c.dy},size,placement,args.offsetX,args.offsetY,args.screenOffsets);
    const key=[rect.x,rect.y,rect.w,rect.h].join(',');
    if(seenRects.has(key))return false;
    seenRects.add(key);return true;
  });
  return {candidates,primaryName:preferred,executionOrder:names,gapPx:gap,primaryRect:primary,symbolRect:box,reason:outside?'首选偏移不在贴邻范围':!primaryClear?'首选覆盖自身或不在贴邻范围':undefined};
}
