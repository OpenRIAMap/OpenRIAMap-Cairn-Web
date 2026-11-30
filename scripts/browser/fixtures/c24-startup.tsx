import React,{useEffect,useSyncExternalStore} from 'react';
import {createRoot} from 'react-dom/client';
import {writeFormalCache} from '../../../src/configRuntime/formalCache';
import {receiptFor} from '../../../src/configRuntime/configurationVerification';
import {loadFormalConfiguration,getFormalConfiguration,subscribeFormalConfiguration,sha256Bytes} from '../../../src/configRuntime/formalConfiguration';
import LoadingOverlay from '../../../src/components/Loading/LoadingOverlay';
import DataSourceRecoveryHost from '../../../src/components/Settings/DataSourceRecoveryHost';
import {useLoadingStore} from '../../../src/store/loadingStore';
import {useRuleDataStore} from '../../../src/store/ruleDataStore';
import {createDataSourceSelectionFailure} from '../../../src/core/dataSourceSelection';
import '../../../src/styles/index.css';

const mode=new URLSearchParams(location.search).get('case')??'updated';
const attempt=Number(sessionStorage.getItem('c24-local-startup-attempt')??'0')+1;sessionStorage.setItem('c24-local-startup-attempt',String(attempt));
const originalFetch=window.fetch.bind(window),events:Array<{name:string;time:number;revision?:number}>=[];
const identity=await originalFetch('/configuration/current.json').then(r=>r.json());
const bytes=new Uint8Array(await originalFetch(identity.configUrl).then(r=>r.arrayBuffer()));
if(mode==='nocache')await new Promise<void>((resolve,reject)=>{const r=indexedDB.deleteDatabase('cairnmap-formal-configuration-v2');r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);});
else await writeFormalCache({identity,bytes,receipt:receiptFor(identity),savedAt:new Date().toISOString()});
const nextConfig={...JSON.parse(new TextDecoder().decode(bytes)),revision:identity.revision+1};
const nextBytes=new TextEncoder().encode(JSON.stringify(nextConfig)),hash=await sha256Bytes(nextBytes);
const target={...identity,revision:nextConfig.revision,releaseId:'local-startup-test',configSha256:hash,configUrl:`/configuration/releases/${hash}/config.json`};
if(mode==='storage'){
  const transaction=IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction=function(...args:Parameters<typeof transaction>){if(args[1]==='readwrite')throw Error('isolated cache write failure');return transaction.apply(this,args);};
}
window.fetch=async(input,init)=>{
  const url=String(input);
  if(url==='/configuration/current.json'){
    events.push({name:'identity-request',time:performance.now()});
    await new Promise(resolve=>setTimeout(resolve,500));
    if(mode==='offline'||mode==='nocache')throw Error('isolated cloud identity offline');
    return Response.json(mode==='same'?identity:mode==='unsupported'?{...target,contractRevision:99}:target);
  }
  if(url===target.configUrl){events.push({name:'configuration-download',time:performance.now()});return new Response(mode==='badHash'?'invalid bytes':nextBytes);}
  return originalFetch(input,init);
};
if(new URLSearchParams(location.search).has('dataFailure'))useRuleDataStore.setState({dataSourceFailure:createDataSourceSelectionFailure({sourceId:useRuleDataStore.getState().dataSource.sourceId,worldId:'zth',stage:'network',message:'isolated world data offline',retryAllowed:true})});
function Fixture(){
  const value=useSyncExternalStore(subscribeFormalConfiguration,getFormalConfiguration);
  useEffect(()=>{void loadFormalConfiguration();},[]);
  useEffect(()=>{
    if(!value)return;
    events.push({name:'configuration-activated',time:performance.now(),revision:value.identity.revision});
    useLoadingStore.getState().startLoading([{name:'fixture-world',label:'正在加载测试世界'}]);
    if(new URLSearchParams(location.search).has('dataFailure'))useRuleDataStore.setState({dataSourceFailure:createDataSourceSelectionFailure({sourceId:useRuleDataStore.getState().dataSource.sourceId,worldId:'zth',stage:'network',message:'isolated world data offline',retryAllowed:true})});
    if(!useRuleDataStore.getState().dataSourceFailure)setTimeout(()=>{events.push({name:'first-frame',time:performance.now(),revision:value.identity.revision});useLoadingStore.getState().finishLoading();},100);
  },[value]);
  return <>{value?<main data-map-mounted data-revision={value.identity.revision}>已启用配置 r{value.identity.revision}</main>:null}<LoadingOverlay/><DataSourceRecoveryHost configurationRequired/></>;
}
(window as any).startup={events,identity,target,attempt,snapshot:getFormalConfiguration};
createRoot(document.getElementById('root')!).render(<Fixture/>);
