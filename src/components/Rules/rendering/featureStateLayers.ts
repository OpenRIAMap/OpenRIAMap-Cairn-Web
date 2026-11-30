import L from 'leaflet';

export type FeatureStateLayerRequest={key:string;signature:string;z:number;create:()=>L.Layer|null};
/** Retain unchanged state geometry; selection never owns the ordinary road layer. */
export class FeatureStateLayers{
  private layers=new Map<string,{signature:string;z:number;layer:L.Layer}>();
  constructor(private group:L.LayerGroup){}
  update(requests:FeatureStateLayerRequest[]){
    const retained=new Set(requests.map(request=>request.key));let changed=false;
    for(const [key,value]of this.layers)if(!retained.has(key)){this.group.removeLayer(value.layer);this.layers.delete(key);changed=true;}
    for(const request of requests){
      const previous=this.layers.get(request.key);
      if(previous?.signature===request.signature&&previous.z===request.z)continue;
      if(previous){this.group.removeLayer(previous.layer);this.layers.delete(request.key);changed=true;}
      const layer=request.create();if(layer){this.layers.set(request.key,{signature:request.signature,z:request.z,layer});this.group.addLayer(layer);changed=true;}
    }
    const raise=(layer:L.Layer)=>{if(layer instanceof L.Path)layer.bringToFront();else if(layer instanceof L.LayerGroup)layer.eachLayer(raise);};
    if(changed)for(const value of [...this.layers.values()].sort((a,b)=>a.z-b.z))raise(value.layer);
  }
  clear(){for(const value of this.layers.values())this.group.removeLayer(value.layer);this.layers.clear();}
}
