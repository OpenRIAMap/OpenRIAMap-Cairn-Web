import {webMessage} from './i18n/web';
import {isOfflineMode,mapModeUrl} from './offline/mode';
import {OfflineRecoveryHost} from './offline/OfflineRecoveryHost';
import { lazy, Suspense, useEffect } from 'react';
import LoadingOverlay from './components/Loading/LoadingOverlay';
import FormalConfigurationHost from './configRuntime/FormalConfigurationHost';
import FeatureModuleLoadDialog from './components/Common/FeatureModuleLoadDialog'
import FeatureModuleLoadingOverlay from './components/Common/FeatureModuleLoadingOverlay'
import DataSourceRecoveryHost from './components/Settings/DataSourceRecoveryHost'
import { useFeatureModuleStore, type FeatureModuleKey } from './store/featureModuleStore';

const ConfigurationEntry = lazy(() => import('./entrypoints/configurationEntry'));
function closeWorkspace() {
  const params = new URLSearchParams(location.search);
  const back = params.get('workspace') === 'config-studio' ? sessionStorage.getItem('cairnmap-config-studio-return') : null;
  if (back) { sessionStorage.removeItem('cairnmap-config-studio-return'); location.assign(back); return; }
  const target=new URL(location.href);target.pathname='/';target.searchParams.delete('workspace');target.searchParams.delete('configMode');location.assign(target.href);
}
function AdmittedWorkspace({ workspace, moduleKey }: { workspace: string; moduleKey: FeatureModuleKey }) {
  const hydrated = useFeatureModuleStore(state => state.hydrated);
  const state = useFeatureModuleStore(state => state.modules[moduleKey]);
  useEffect(() => { if (hydrated) useFeatureModuleStore.getState().requestModuleActivation(moduleKey); }, [hydrated, moduleKey]);
  useEffect(() => { if (state.status === 'loaded' && moduleKey === 'legacy-v1') location.replace('/legacy-v1/runtime/index.html'); }, [state.status, moduleKey]);
  if (state.status !== 'loaded' || moduleKey === 'legacy-v1') return <main className="flex h-screen items-center justify-center bg-slate-100"><div className="space-y-3 rounded border bg-white p-6"><p>{webMessage('web.App.a89f9ac90072')}{moduleKey === 'configuration' ? webMessage('web.App.71f611dcaf19') : webMessage('web.App.c666eaa613f2')}。</p><button className="rounded border px-3 py-2" onClick={() => useFeatureModuleStore.getState().requestModuleActivation(moduleKey)}>{webMessage('web.App.a51d6c948a0f')}</button><button className="ml-3 rounded border px-3 py-2" onClick={closeWorkspace}>{webMessage('web.App.944fcac5b760')}</button></div></main>;
  return <Suspense fallback={<p role="status">{webMessage('web.App.d5f944e0aac4')}</p>}><ConfigurationEntry workspace={workspace} onClose={closeWorkspace} /></Suspense>;
}

function App() {
  const hydrateFeatureModules = useFeatureModuleStore((state) => state.hydrate)

  useEffect(() => {
    hydrateFeatureModules()
  }, [hydrateFeatureModules])

  const params = new URLSearchParams(window.location.search);
  const workspace = params.get('workspace');
  const legacy = location.pathname === '/legacy-v1/' || workspace === 'config-lab' && params.get('configMode') === 'v1';
  const isConfigStudio = workspace === 'config-studio'
  const isConfigLab = workspace === 'config-lab'||workspace==='config-lab-frame'
  const isWorkflowStudio = workspace === 'config-workflow'
  const entryModule=legacy?'legacy-v1':isConfigStudio||isConfigLab||isWorkflowStudio?'configuration':undefined;

  const workspaceContent = legacy&&isOfflineMode()?<main className="flex h-screen items-center justify-center"><div className="space-y-3 rounded border bg-white p-6"><p>{webMessage('web.App.0f524a20cdec')}</p><a className="underline" href={mapModeUrl('online')}>{webMessage('web.App.d1c5377ad2bb')}</a></div></main>:legacy ? <AdmittedWorkspace workspace="legacy-v1" moduleKey="legacy-v1" /> : isConfigStudio || isConfigLab || isWorkflowStudio ? <AdmittedWorkspace workspace={workspace!} moduleKey="configuration" /> : <FormalConfigurationHost />;

  return (
    <div className="app-root h-screen w-screen">
      {workspaceContent}
      <LoadingOverlay initial={!entryModule}/>
      <FeatureModuleLoadDialog onCancel={moduleKey=>{if(moduleKey===entryModule)closeWorkspace();}} />
      <FeatureModuleLoadingOverlay />
      <DataSourceRecoveryHost configurationRequired={!entryModule}/>
      <OfflineRecoveryHost/>
    </div>
  )
}

export default App
