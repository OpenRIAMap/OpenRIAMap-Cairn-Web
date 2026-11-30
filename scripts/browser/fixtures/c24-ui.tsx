import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import RelayPackageExportPanel from '../../../src/components/Mapping/panels/RelayPackageExportPanel';
import {createEmptyRelayPackageDraft} from '../../../src/components/Mapping/core/relayPackageDraft';
import {ReviewConfirmationOverlay} from '../../../src/components/Review/ReviewConfirmationOverlay';
import {ReviewOperationOverlay} from '../../../src/components/Review/ReviewOperationOverlay';
import {ReviewReasonOverlay} from '../../../src/components/Review/ReviewReasonOverlay';
import FeatureModuleLoadDialog from '../../../src/components/Common/FeatureModuleLoadDialog';
import {useFeatureModuleStore} from '../../../src/store/featureModuleStore';
import '../../../src/styles/index.css';
let exported:Blob|undefined,uploaded:Blob|undefined,downloads=0;
const originalCreate=URL.createObjectURL.bind(URL);URL.createObjectURL=blob=>{downloads++;return originalCreate(blob);};
(window as any).uiMetrics=()=>({sameBlob:exported===uploaded,downloads});
function Fixture(){
 const [mode,setMode]=useState('export'),[longError,setLongError]=useState(true);
 const [draft]=useState(()=>{const draft=createEmptyRelayPackageDraft();draft.meta.operator='LOCAL_C24';draft.meta.note='本地验收备注';return draft;});
 const message='配置一致性核验报告：'+'x'.repeat(1000)+'\n'+('请核对配置版本和发布摘要。\n'.repeat(80));
 return <><button onClick={()=>{setLongError(true);setMode('export');}}>导出长错误</button><button onClick={()=>{setLongError(false);setMode('export');}}>正常导出</button>{['confirmation','operation','reason'].map(name=><button key={name} onClick={()=>setMode(name)}>{name}</button>)}<output>{mode}</output>
 <RelayPackageExportPanel open={mode==='export'} draft={draft} configuration={{revision:168,contractRevision:24}} featureCount={2} contentVersion="fixed" onClose={()=>setMode('closed')} onExport={async()=>{if(longError)throw Error(message);exported=new Blob(['local-test-package']);return {blob:exported,filename:'LOCAL_C24.zip'};}} onUploadToReview={async({blob})=>{uploaded=blob;return {submissionId:'local-only',revisionId:'local-1'};}}/>
 <ReviewConfirmationOverlay confirmation={mode==='confirmation'?{title:'长确认消息',message,detail:message}:null} onCancel={()=>setMode('closed')} onConfirm={()=>setMode('confirmed')}/>
 <ReviewOperationOverlay operation={mode==='operation'?{title:'长操作错误',message,detail:message,phase:'error'}:null} onClose={()=>setMode('closed')}/>
 <ReviewReasonOverlay request={mode==='reason'?{title:'长原因消息',message,submitLabel:'提交本地原因'}:null} onSubmit={()=>setMode('confirmed')} onCancel={()=>setMode('closed')}/>
 <button onClick={()=>{setMode('module');useFeatureModuleStore.setState({dialog:{isOpen:true,moduleKey:'measuring',title:'模块加载错误',description:'本地长错误验收',loading:false,error:message}});}}>模块长错误</button><FeatureModuleLoadDialog/>
 </>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
