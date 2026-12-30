import {webMessage} from '../i18n/web';
import {editVersionName} from './editAudit';
import {getWorkspaceState} from './workspaceController';
import {supportsContract} from './contract';
import {HelpControl,HelpLabel} from './SettingHelp';
import { useRef, useState } from 'react';
import type { ConfigPackageV3 } from './types';
import { createCategoryArtifact, categoryArtifactBlob } from './categoryArtifact';

export function CategoryFileControls({config,selectedId,editing,onImport}:{config:ConfigPackageV3;selectedId:string;editing:boolean;onImport:(file:File)=>void}) {
  const [effects,onlyEffects]=useState(false);
  const file=useRef<HTMLInputElement>(null),[kind,setKind]=useState<'node'|'classTree'>('node'),[message,setMessage]=useState('');
  return <div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><button type="button" disabled={editing} className="rounded border bg-white px-3 py-1.5 disabled:text-slate-400" onClick={()=>file.current?.click()}>{webMessage('web.CategoryFileControls.015c73021558')}</button><input ref={file} hidden type="file" accept=".json,.zip" onChange={event=>{const selected=event.target.files?.[0];if(selected)onImport(selected);event.target.value='';}}/><HelpControl context="CategoryFileControls"><select aria-label={webMessage('web.CategoryFileControls.3671f80a017a')} value={kind} onChange={event=>setKind(event.target.value as typeof kind)}><option value="node">{webMessage('web.CategoryFileControls.1ef6e71af905')}</option><option value="classTree">{webMessage('web.CategoryFileControls.3878765ec283')}</option></select></HelpControl><HelpLabel context="CategoryFileControls" hidden={config.contractRevision!==28}><input type="checkbox" checked={effects} onChange={e=>onlyEffects(e.target.checked)}/>仅导出效果副本</HelpLabel><button type="button" disabled={editing||!selectedId||!supportsContract('category',config.contractRevision)} className="rounded border bg-white px-3 py-1.5 disabled:text-slate-400" onClick={()=>void createCategoryArtifact(config,selectedId,kind,effects).then(async artifact=>{const url=URL.createObjectURL(await categoryArtifactBlob(artifact)),link=document.createElement('a');link.href=url;link.download=`${artifact.payload.classCode}-${kind}-${editVersionName(config,getWorkspaceState().editAudit?.checkpoints.slice(-1)[0]?.savedAt)}.cairn-category.zip`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage(webMessage('web.CategoryFileControls.49f03abfd68f'));}).catch(error=>setMessage(String(error)))}>{webMessage('web.CategoryFileControls.90cd85131169')}</button><span role="status">{message||'导入仅接受此处输出的单分类或 Class 树文件；受支持契约的分类核验保存后可导出。'}</span></div>;
}
