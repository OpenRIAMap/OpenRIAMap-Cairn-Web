import {webMessage} from '../../i18n/web';
import {useEffect,useState} from 'react';
import {datasetMatchesSource,retryWorldCacheSave} from '@/components/Rules/data/worldRuleDatasetLoader';
import {isOfflineMode} from '../../offline/mode';
import DataSourceRecoveryDialog from './DataSourceRecoveryDialog';
import { getRuleDataSourceSelectionController, getRuleDataSourceSelectionPolicy } from '@/components/Rules/data/formalDataSourceRuntime';
import { useRuleDataStore } from '@/store/ruleDataStore';
import {readStoredWorldRecovery} from '@/components/Rules/data/worldRuleCache';
import {getRuleDataSourceSnapshot} from '@/components/Rules/data/formalDataSourceRuntime';
import {useLoadingStore} from '@/store/loadingStore';

export default function DataSourceRecoveryHost({configurationRequired=false}:{configurationRequired?:boolean}) {
  const datasets=useRuleDataStore(state=>state.datasets);
  const [dismissed,setDismissed]=useState<unknown>(),[saving,setSaving]=useState(false);
  const unsaved=Object.values(datasets).find(row=>row.cachePersistence?.status==='memory-only'&&row.cachePersistence!==dismissed&&(()=>{try{return datasetMatchesSource(row,row.worldId,getRuleDataSourceSnapshot(row.worldId));}catch{return false;}})());
  const configurationReady=useLoadingStore(state=>state.configurationStatus==='ready');
  const source = useRuleDataStore((state) => state.dataSource);
  const failure = useRuleDataStore((state) => state.dataSourceFailure);
  const isApplying = useRuleDataStore((state) => state.dataSourceApplying);
  const applyDataSource = useRuleDataStore((state) => state.applyDataSource);
  const clearFailure = useRuleDataStore((state) => state.clearDataSourceFailure);
  const recoverLocal = useRuleDataStore((state) => state.recoverLocalWorld);
  const [backup,setBackup]=useState<Awaited<ReturnType<typeof readStoredWorldRecovery>>>();
  const [cached,setCached]=useState<Awaited<ReturnType<typeof readStoredWorldRecovery>>>();
  useEffect(() => {
    let current=true;
    setBackup(undefined);
    setCached(undefined);
    if(unsaved) void readStoredWorldRecovery(unsaved.worldId,getRuleDataSourceSnapshot(unsaved.worldId)).then(result=>{if(current)setBackup(result);});
    if(failure?.worldId) void readStoredWorldRecovery(failure.worldId,getRuleDataSourceSnapshot(failure.worldId)).then(result=>{if(current)setCached(result);});
    return () => {current=false;};
  }, [unsaved,failure,source]);
  const controller = getRuleDataSourceSelectionController(source.worldId);

  return (
    <>
    {unsaved&&!isOfflineMode()&&configurationReady?<aside role="status" className="fixed bottom-4 right-4 z-[28000] max-w-sm rounded-xl border bg-white p-3 text-sm text-gray-900 shadow-lg" aria-label={webMessage('web.DataSourceRecoveryHost.d487c598a0ad')}>
      <p>{unsaved.worldId}{webMessage('web.DataSourceRecoveryHost.b713354fd116')}{unsaved.cachePersistence?.status==='memory-only'?unsaved.cachePersistence.message:''}{webMessage('web.DataSourceRecoveryHost.cc2854f9c139')}{backup?webMessage('web.DataSourceRecoveryHost.3b5fa63605bc',{value0:String(backup.dataset.formalVersion??backup.dataset.mergeVersion)}):backup===undefined?webMessage('web.DataSourceRecoveryHost.494e4d8ee891'):webMessage('web.DataSourceRecoveryHost.dad42b6789a2')}</p>
      <div className="mt-2 flex gap-3"><button disabled={saving} className="underline disabled:opacity-50" onClick={async()=>{
        setSaving(true);try{const result=await retryWorldCacheSave(unsaved);useRuleDataStore.setState(state=>state.datasets[unsaved.worldId]===unsaved?{datasets:{...state.datasets,[unsaved.worldId]:{...unsaved,cachePersistence:result}}}:{});}catch{/* A source switch discards this stale notice. */}finally{setSaving(false);}
      }}>{saving?webMessage('web.DataSourceRecoveryHost.6bdb4435095e'):webMessage('web.DataSourceRecoveryHost.2aef1eaaf34c')}</button><button onClick={()=>setDismissed(unsaved.cachePersistence)}>{webMessage('web.DataSourceRecoveryHost.d301bc125833')}</button></div>
    </aside>:null}
    <DataSourceRecoveryDialog
      open={!!failure&&(!configurationRequired||configurationReady)}
      sources={controller.getSources()}
      policy={getRuleDataSourceSelectionPolicy(source.worldId)}
      appliedSourceId={source.sourceId}
      failure={failure}
      isApplying={isApplying}
      title={webMessage('web.DataSourceRecoveryHost.6e9fa3f895ad')}
      applyLabel="应用并重试"
      cancelLabel={cached ? webMessage('web.DataSourceRecoveryHost.2a5020fea904') : webMessage('web.DataSourceRecoveryHost.47402380923a')}
      recoveryDescription={cached ? webMessage('web.DataSourceRecoveryHost.00431c2bc077',{value0:String(cached.dataset.formalVersion ?? cached.dataset.mergeVersion),value1:String(new Date(cached.meta.cachedAt).toLocaleString())}) : cached===undefined ? webMessage('web.DataSourceRecoveryHost.494e4d8ee891') : webMessage('web.DataSourceRecoveryHost.45b179a8052a')}
      onClose={() => {void recoverLocal().then(restored=>{if(!restored&&useRuleDataStore.getState().dataSourceFailure===failure)clearFailure();});}}
      onApply={(sourceId) => {
        void applyDataSource(sourceId, 'failure').catch(() => undefined);
      }}
    />
    </>
  );
}
