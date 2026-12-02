import {initializeInstallEvents} from './offline/pwaInstall';
import { installNestedScrollChaining } from './components/ui/nestedScroll';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import App from './App'
import { initializeAppearance } from './store/appearancePreferences'

initializeInstallEvents()
initializeAppearance()
installNestedScrollChaining()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
