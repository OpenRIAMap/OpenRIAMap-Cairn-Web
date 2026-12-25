import {webMessage} from '../i18n/web';
import {mapModeUrl,type MapApplicationMode} from './mode';
import {currentShellBuild,verifyApplicationShell} from './appShell';
import {reportOfflineIntegrityLoss} from './recovery';
export async function navigateMapMode(mode:MapApplicationMode){
  if(mode==='offline'){
    try{await verifyApplicationShell(currentShellBuild());}
    catch(error){reportOfflineIntegrityLoss(webMessage('web.navigation.d18636e9f29f')+String(error));return;}
  }
  // Normal browser navigation retains beforeunload protection for open editors.
  location.assign(mapModeUrl(mode));
}
