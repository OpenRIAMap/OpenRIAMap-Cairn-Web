let epoch=0;
export const fontMeasurementEpoch=()=>epoch;
if(typeof document!=='undefined'&&document.fonts){
  document.fonts.addEventListener('loadingdone',()=>{epoch++;});
  document.fonts.addEventListener('loadingerror',()=>{epoch++;});
}
