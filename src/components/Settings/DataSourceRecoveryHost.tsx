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
    {unsaved&&!isOfflineMode()&&configurationReady?<aside role="status" className="fixed bottom-4 right-4 z-[28000] max-w-sm rounded-xl border bg-white p-3 text-sm text-gray-900 shadow-lg" aria-label="世界缓存未保存">
      <p>{unsaved.worldId}：在线数据已核验并可正常显示。{unsaved.cachePersistence?.status==='memory-only'?unsaved.cachePersistence.message:''}，本版本尚未保存本地缓存。{backup?`已保留的世界缓存版本：${backup.dataset.formalVersion??backup.dataset.mergeVersion}。`:backup===undefined?'正在核对同来源世界缓存。':'本设备暂无可用的同来源世界缓存。'}</p>
      <div className="mt-2 flex gap-3"><button disabled={saving} className="underline disabled:opacity-50" onClick={async()=>{
        setSaving(true);try{const result=await retryWorldCacheSave(unsaved);useRuleDataStore.setState(state=>state.datasets[unsaved.worldId]===unsaved?{datasets:{...state.datasets,[unsaved.worldId]:{...unsaved,cachePersistence:result}}}:{});}catch{/* A source switch discards this stale notice. */}finally{setSaving(false);}
      }}>{saving?'正在保存…':'重试保存缓存'}</button><button onClick={()=>setDismissed(unsaved.cachePersistence)}>关闭提示</button></div>
    </aside>:null}
    <DataSourceRecoveryDialog
      open={!!failure&&(!configurationRequired||configurationReady)}
      sources={controller.getSources()}
      policy={getRuleDataSourceSelectionPolicy(source.worldId)}
      appliedSourceId={source.sourceId}
      failure={failure}
      isApplying={isApplying}
      title="运行数据读取失败"
      applyLabel="应用并重试"
      cancelLabel={cached ? '取消重试，使用本地版本' : '取消加载'}
      recoveryDescription={cached ? `本地完整版本 ${cached.dataset.formalVersion ?? cached.dataset.mergeVersion} · 缓存于 ${new Date(cached.meta.cachedAt).toLocaleString()}。远端状态尚未确认。` : cached===undefined ? '正在核对同来源世界缓存。' : '当前来源和世界没有可用的完整本地版本；取消后将停止此次加载。'}
      onClose={() => {void recoverLocal().then(restored=>{if(!restored&&useRuleDataStore.getState().dataSourceFailure===failure)clearFailure();});}}
      onApply={(sourceId) => {
        void applyDataSource(sourceId, 'failure').catch(() => undefined);
      }}
    />
    </>
  );
}
