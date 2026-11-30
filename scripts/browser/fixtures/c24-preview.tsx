import React,{useState,useMemo} from 'react';
import {createRoot} from 'react-dom/client';
import {ConfigRuntimePreview} from '../../../src/configStudio/ConfigRuntimePreview';
import {readConfigPackageWithDiagnostics} from '../../../src/configStudio/package';
import type {ConfigPackageV3} from '../../../src/configStudio/types';
import '../../../src/styles/index.css';
function Fixture(){
 const [config,setConfig]=useState<ConfigPackageV3>(),[upper,setUpper]=useState(true),[enabled,setEnabled]=useState(true),[error,setError]=useState('');
 const runtime=useMemo(()=>config?{...config,application:{...config.application!,preferences:{...config.application!.preferences,roadContinuousRendering:enabled}}}:undefined,[config,enabled]);
 const node=runtime?.nodes.find(n=>n.path.class==='ROD'&&n.path.kind==='PRI');
 const fixture=useMemo(()=>({features:[{ID:'LOCAL_C24_LOW',Name:'本地下层道路',World:'zth',Class:'ROD',Kind:'PRI',Type:'Polyline',Level:0,CoordL:[[[-240,-64,0],[240,-64,0]]]},...(upper?[{ID:'LOCAL_C24_HIGH',Name:'本地上层道路',World:'zth',Class:'ROD',Kind:'PRI',Type:'Polyline',Level:1,CoordL:[[[0,-64,-240],[0,-64,240]]]}]:[])]}),[upper]);
 return <><header style={{height:80,display:'flex',gap:8,alignItems:'center'}}><input aria-label="验收配置包" type="file" onChange={e=>{const file=e.target.files?.[0];if(file)void readConfigPackageWithDiagnostics(file).then(value=>setConfig(value.config)).catch(e=>setError(String(e)));}}/><button onClick={()=>setUpper(v=>!v)}>{upper?'卸除上层测试来源':'恢复上层测试来源'}</button><button onClick={()=>setEnabled(v=>!v)}>{enabled?'关闭测试副本连续显示':'开启测试副本连续显示'}</button><output>{config?'c'+config.contractRevision+' 配置已读入':''}{error}</output></header><main style={{height:'calc(100% - 80px)'}}>{runtime&&node?<ConfigRuntimePreview config={runtime} node={node} scenario="singleLine" fixture={fixture} onRuntimeError={error=>setError(error.message)}/>:null}</main></>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
