let epoch=0;
export const fontMeasurementEpoch=()=>epoch;
const listeners=new Set<()=>void>();
export const subscribeFontMeasurement=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener);};};
const invalidate=()=>{epoch++;for(const listener of listeners)listener();};
if(typeof document!=='undefined'&&document.fonts){
  document.fonts.addEventListener('loadingdone',invalidate);
  document.fonts.addEventListener('loadingerror',invalidate);
}
