type FocusPoint={x:number;y?:number;z:number};

/** Shared projection boundary for search bounds and layer pan-only focus. */
export function projectedFeaturePoints(points:readonly FocusPoint[],project:(point:FocusPoint)=>{lat:number;lng:number}){
  return points.filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)).map(project).filter(p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng));
}
export function projectedFeatureCenter(points:readonly FocusPoint[],project:(point:FocusPoint)=>{lat:number;lng:number}){
  const values=projectedFeaturePoints(points,project);if(!values.length)return null;
  let minLat=Infinity,maxLat=-Infinity,minLng=Infinity,maxLng=-Infinity;
  for(const p of values){minLat=Math.min(minLat,p.lat);maxLat=Math.max(maxLat,p.lat);minLng=Math.min(minLng,p.lng);maxLng=Math.max(maxLng,p.lng);}
  return {lat:(minLat+maxLat)/2,lng:(minLng+maxLng)/2};
}
