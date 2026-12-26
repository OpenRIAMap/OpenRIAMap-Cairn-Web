import L from 'leaflet';

// The two private hooks below are specific to Leaflet 1.9.4. Keep its factory,
// including custom panes, Canvas and explicitly supplied layer renderers.
type Svg = L.SVG & {
  _update(event?:L.LeafletEvent):void;
  _setPath(layer:L.Path,d:string):void;
  _center:L.LatLng;
  _zoom:number;
  _container:SVGSVGElement;
  _map:L.Map & {_animatingZoom?:boolean};
};
type Factory = (options?:L.RendererOptions)=>L.Renderer;
const installed=new WeakSet<L.Map>();

export function installSvgPanReuse(map:L.Map):void {
  if(installed.has(map)||L.version!=='1.9.4'||!L.Browser.svg)return;
  const owner=map as L.Map & {_createRenderer?:Factory};
  const create=owner._createRenderer;
  const updateBounds=(L.Renderer.prototype as L.Renderer & {_update?:()=>void})._update;
  if(!create||!updateBounds)return;
  installed.add(map);
  owner._createRenderer=function(options){
    return optimizeSvg(create.call(this,options),updateBounds);
  };
}

// A removed Path can retain its renderer. Do not capture the map in it.
function optimizeSvg(renderer:L.Renderer,updateBounds:()=>void):L.Renderer {
  if(!(renderer instanceof L.SVG)||renderer.constructor!==L.SVG)return renderer;
  const svg=renderer as Svg;
  if(typeof svg._setPath!=='function'||typeof svg._update!=='function')return renderer;
  const setPath=svg._setPath,update=svg._update;
  svg._setPath=function(layer,d){
    // An identical d still invalidates SVG masks and triggers halo observers.
    if(layer.getElement()?.getAttribute('d')!==d)setPath.call(this,layer,d);
  };

  // Leaflet's viewreset can change the CSS transform *after* SVG._update.
  // Fractional zoom offsets must be snapped by the next native moveend.
  let anchor:{size:L.Point;origin:L.Point;corner:L.Point;transform:string}|undefined;
  svg._update=function(event){
    const map=this._map;
    if(map._animatingZoom){anchor=undefined;return update.call(this,event);}
    const size=map.getSize(),origin=map.getPixelOrigin(),corner=map.containerPointToLayerPoint([0,0]);
    if(event?.type==='moveend'&&anchor&&map.getZoom()===this._zoom&&
      size.equals(anchor.size)&&origin.equals(anchor.origin)&&
      this._container.style.transform===anchor.transform){
      // Limit cumulative drift from the last actual SVG frame, not from the
      // previous pan. Keep at least half the native overscan on every edge.
      const limit=(this.options.padding??0)/2;
      const delta=corner.subtract(anchor.corner);
      if(limit>0&&Math.abs(delta.x)<=size.x*limit&&Math.abs(delta.y)<=size.y*limit){
        // The map pane already translates the SVG. Recompute native clipping,
        // simplification and path data, retaining the frame's zoom pivot.
        const pivot=this._center;
        updateBounds.call(this);
        this._center=pivot;
        this.fire('update');
        return;
      }
    }
    update.call(this,event);
    anchor={size,origin,corner,transform:this._container.style.transform};
  };
  return renderer;
}
