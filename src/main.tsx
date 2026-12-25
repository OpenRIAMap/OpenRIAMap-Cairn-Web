import {initializeInstallEvents} from './offline/pwaInstall';
import { installNestedScrollChaining } from './components/ui/nestedScroll';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import App from './App'
import { initializeAppearance } from './store/appearancePreferences'

import {getApplicationSettings,subscribeApplication} from './core/project/applicationRuntime';
import {defaultApplicationSettings} from './core/project/applicationDefaults';
import {setInterfaceLocale} from './i18n/web';

const projectLocale=defaultApplicationSettings().preferences.language;
const syncLocale=()=>setInterfaceLocale(getApplicationSettings().preferences.language,projectLocale);
syncLocale();
subscribeApplication(syncLocale);

initializeInstallEvents()
initializeAppearance()
installNestedScrollChaining()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
