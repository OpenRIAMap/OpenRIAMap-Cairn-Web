import {createRoot} from 'react-dom/client';
import {PwaSettings} from '../../../src/components/Settings/PwaSettings';

// Dedicated test origin/profile. No published configuration or full snapshot exists here.
localStorage.removeItem('cairn-pwa-online');localStorage.removeItem('cairn-pwa-offline');
localStorage.setItem('station-fixture-user-setting','retained');localStorage.setItem('station-fixture-draft','retained');
const calls:string[]=[],nativeFetch=window.fetch.bind(window);
window.fetch=(input,init)=>{calls.push(String(input));return nativeFetch(input,init);};
Object.assign(window,{pwaFixture:{calls}});
createRoot(document.querySelector('#root')!).render(<PwaSettings/>);
