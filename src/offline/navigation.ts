import {mapModeUrl,type MapApplicationMode} from './mode';
import {currentShellBuild,verifyApplicationShell} from './appShell';
import {reportOfflineIntegrityLoss} from './recovery';
export async function navigateMapMode(mode:MapApplicationMode){
  if(mode==='offline'){
    try{await verifyApplicationShell(currentShellBuild());}
    catch(error){reportOfflineIntegrityLoss('应用代码还没有完整缓存，当前页面保留。'+String(error));return;}
  }
  // Normal browser navigation retains beforeunload protection for open editors.
  location.assign(mapModeUrl(mode));
}
