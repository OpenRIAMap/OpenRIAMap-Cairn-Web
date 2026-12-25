import {initializeInstallEvents} from './offline/pwaInstall';
import { installNestedScrollChaining } from './components/ui/nestedScroll';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import App from './App'
import { initializeAppearance } from './store/appearancePreferences'

import {getApplicationSettings,subscribeApplication} from './core/project/applicationRuntime';
import {setInterfaceLocale} from './i18n/web';

const syncLocale=()=>setInterfaceLocale(getApplicationSettings().preferences.language);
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
