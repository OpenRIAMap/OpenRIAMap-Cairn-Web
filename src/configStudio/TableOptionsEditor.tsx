import {webMessage} from '../i18n/web';
import {HelpLabel} from './SettingHelp';
import { useState } from 'react';
import type { ClassificationPath, ConfigPackageV3 } from './types';
import { bindOptionsField, bindOptionsTable, effectiveOptionTable, localOptions, prefillOptionTable, type OptionsOwner } from './lookupTables';
import { ValueOptionsEditor } from './ValueOptionsEditor';
import { FieldPrefill } from './FieldPrefillDialog';
import { ConfigDialog } from './ConfigDialog';
import { ModuleHelp } from './ModuleHelp';

export function TableOptionsEditor({config,value,disabled=false,onChange,title,allowFieldBinding=true,initialPath}:{config:ConfigPackageV3;value:OptionsOwner;disabled?:boolean;onChange:(value:OptionsOwner)=>void;title?:string;allowFieldBinding?:boolean;initialPath?:ClassificationPath}){
  const [mode,setMode]=useState<'prefill'|'bind'>(),[tableId,setTableId]=useState(''),[error,setError]=useState('');
  const table=effectiveOptionTable(config,value),bound=Boolean(value.optionsTableId||value.optionsFieldRef);
  const source=value.optionsTableId?`公共表 ${value.optionsTableId}`:value.optionsFieldRef?`字段 ${value.optionsFieldRef.nodeId}/${value.optionsFieldRef.fieldId}`:'';
  const run=(action:()=>void)=>{try{action();setError('');}catch(reason){setError(String(reason));}};
  return <div data-table-options className="cm-subsection min-w-0">
    {config.contractRevision>=11?<HelpLabel context="TableOptionsEditor" className="mt-2 grid max-w-xs gap-1 text-xs">{webMessage('web.TableOptionsEditor.3c3f50092019')}<select aria-label={webMessage('web.TableOptionsEditor.3c3f50092019')} disabled={disabled||bound} value={table.valueType} onChange={event=>onChange(localOptions(config,value,{...table,valueType:event.target.value as typeof table.valueType}))}><option value="string">{webMessage('web.TableOptionsEditor.dd81861811e5')}</option><option value="number">{webMessage('web.TableOptionsEditor.c16ec9274e9d')}</option><option value="boolean">{webMessage('web.TableOptionsEditor.8e607148f445')}</option></select></HelpLabel>:null}
    <ValueOptionsEditor title={title} value={table.rows} disabled={disabled||bound} onChange={rows=>onChange(localOptions(config,value,{...table,rows}))}/>
    <div className="cm-reference-status cm-action-bar text-xs">
      <span className="inline-flex items-center">{webMessage('web.TableOptionsEditor.87b2126ba038')}<ModuleHelp title={webMessage('web.TableOptionsEditor.87b2126ba038')} text={webMessage('web.TableOptionsEditor.3e45f009288e')}/></span>
      {bound?<><span>{webMessage('web.TableOptionsEditor.a44a9e3457ec')}{table.rows.length}{webMessage('web.TableOptionsEditor.c0f0df55f151')}{source}</span><button type="button" disabled={disabled} className="rounded border px-2 py-1 text-rose-700" onClick={()=>run(()=>onChange(bindOptionsTable(config,value)))}>{webMessage('web.TableOptionsEditor.30933b9b69b6')}</button></>:<><button type="button" disabled={disabled} className="rounded border px-2 py-1" onClick={()=>{setMode('prefill');setTableId('');setError('');}}>{webMessage('web.TableOptionsEditor.f1f5b2ae6eb5')}</button><button type="button" disabled={disabled} className="rounded border px-2 py-1" onClick={()=>{setMode('bind');setTableId('');setError('');}}>{webMessage('web.TableOptionsEditor.3dd97f4d2766')}</button><button type="button" disabled={disabled} className="rounded border px-2 py-1" onClick={()=>onChange(localOptions(config,value,{...table,rows:[]}))}>{webMessage('web.TableOptionsEditor.bce2377283c2')}</button></>}
    </div>
    {mode?<ConfigDialog open title={mode==='bind'?webMessage('web.TableOptionsEditor.068b7bfd4b69'):webMessage('web.TableOptionsEditor.2fc5ea32dbb7')} onClose={()=>setMode(undefined)}>
      <p className="text-sm">{mode==='bind'?webMessage('web.TableOptionsEditor.5bf15edfe5d9'):webMessage('web.TableOptionsEditor.44cdd2109cb3')}</p>
      <HelpLabel context="TableOptionsEditor" className="grid min-w-0 gap-1 text-sm">{webMessage('web.TableOptionsEditor.e9ddb90d3478')}<select aria-label={webMessage('web.TableOptionsEditor.eba96950ab01')} value={tableId} onChange={event=>setTableId(event.target.value)}><option value="">{webMessage('web.TableOptionsEditor.f383fc3f532a')}</option>{config.lookupTables?.map(row=><option key={row.id} value={row.id}>{row.label.zh||row.label.en}（{row.id}）</option>)}</select></HelpLabel>
      <div className="flex flex-wrap items-baseline gap-3"><button type="button" disabled={!tableId||disabled} className="rounded bg-violet-600 px-3 py-1 text-white disabled:bg-slate-300" onClick={()=>run(()=>{const table=config.lookupTables?.find(row=>row.id===tableId);if(!table)throw Error(webMessage('web.TableOptionsEditor.a466a4f7acfd'));onChange(mode==='bind'?bindOptionsTable(config,value,table.id):prefillOptionTable(config,value,{valueType:table.valueType,rows:table.rows.map(({value,label})=>({value,label}))}));setMode(undefined);})}>{mode==='bind'?webMessage('web.TableOptionsEditor.a5dff8777d71'):webMessage('web.TableOptionsEditor.53c648f6b298')}</button>
      {mode==='bind'&&allowFieldBinding&&config.contractRevision>=11?<FieldPrefill config={config} initialPath={initialPath} purpose="bind-options" buttonLabel="绑定字段对照表" optionsOnly single onApply={(_field,_audit,ref)=>{if(!ref)return;onChange(bindOptionsField(config,value,ref));setMode(undefined);}}/>:null}</div>
      {error?<p role="alert" className="text-rose-700">{error}</p>:null}
    </ConfigDialog>:error?<p role="alert" className="text-xs text-rose-700">{error}</p>:null}
  </div>;
}
