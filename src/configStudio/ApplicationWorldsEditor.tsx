import {HelpControl} from './SettingHelp';
import {webMessage} from '../i18n/web';
import type { ApplicationSources, ApplicationWorld } from '../core/project/applicationTypes';
import { isWorldGroups } from '../core/project/applicationResources';
import { SettingField } from './SettingField';
import { useRef } from 'react';
import { useModern } from './ModernStudio';
import { GripOrderControls } from './GripOrderControls';
const input='w-full min-w-0 rounded border bg-white px-2 py-1';
export function ApplicationWorldsEditor({worlds,sources,onChange,onSourcesChange,bindingsLocked=false}:{worlds:ApplicationWorld[];sources:ApplicationSources;onChange:(worlds:ApplicationWorld[])=>void;onSourcesChange:(sources:ApplicationSources,worlds?:ApplicationWorld[])=>void;bindingsLocked?:boolean}){
  const groups=isWorldGroups(sources)?sources:undefined;
  const update=(index:number,patch:Partial<ApplicationWorld>)=>onChange(worlds.map((world,i)=>i===index?{...world,...patch}:world));
  const modern=useModern();
  const dragged=useRef<number>();
  const list=useRef<HTMLDivElement>(null);
  const move=(from:number,to:number)=>{
    if(from===to||from<0||to<0||from>=worlds.length||to>=worlds.length)return;
    const next=[...worlds];
    next.splice(to,0,next.splice(from,1)[0]);
    onChange(next);
    requestAnimationFrame(()=>{
      const moved=list.current?.querySelectorAll<HTMLElement>('[data-world-row]')[to];
      moved?.scrollIntoView({block:'nearest'});
      moved?.querySelector<HTMLButtonElement>('[data-world-handle]')?.focus({preventScroll:true});
    });
  };
  return <div ref={list} className="space-y-3">{worlds.map((world,index)=><article key={index} className="cm-field-card"
    data-world-row={world.id} onDragOver={e=>{if(dragged.current!==undefined)e.preventDefault()}}
    onDrop={e=>{if(dragged.current!==undefined){e.preventDefault();move(dragged.current,index);dragged.current=undefined}}}>
    <header className="mb-3 flex flex-wrap items-center gap-2">
      {modern&&<button type="button" data-world-handle draggable title="拖动排序，或用上下方向键移动" aria-label={'移动世界 '+world.id}
        onDragStart={e=>{dragged.current=index;e.dataTransfer.setData('text/plain',world.id);e.dataTransfer.effectAllowed='move'}}
        onDragEnd={()=>{dragged.current=undefined}} onKeyDown={e=>{
          if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();move(index,index+(e.key==='ArrowUp'?-1:1))}
        }}>⠿</button>}
      <strong>{world.label.zh||world.label.en||world.id||'新世界'}</strong>
      {modern&&world.default&&<small>默认世界</small>}
      <GripOrderControls scope="application-worlds" index={index} count={worlds.length} label={webMessage('web.ApplicationWorldsEditor.33650a369521')} onMove={move}/>
      {modern&&<HelpControl context="ApplicationWorldsEditor" compact><select aria-label={'移动到位置 '+world.id} value={index} onChange={e=>move(index,+e.target.value)}>
        {worlds.map((w,i)=><option key={i} value={i}>{i+1}　{w.label.zh||w.id}</option>)}
      </select></HelpControl>}
      <button type="button" className="ml-auto text-rose-700" onClick={()=>{const next=worlds.filter((_,i)=>i!==index);onChange(next);if(groups&&groups.bindings[world.id]){const bindings={...groups.bindings};delete bindings[world.id];onSourcesChange({...groups,bindings},next);}}}>{webMessage('web.ApplicationWorldsEditor.bec133f35b5d')}</button></header>
    <div className="cm-flex-grid gap-3">
      <SettingField title={webMessage('web.ApplicationWorldsEditor.9dcf8352b24e')} help="应用内唯一的世界身份，用于世界切换、记录分区和分享链接。不要用另一个服务器的同名世界覆盖已有身份；远端路径另由远端世界键指定。"><input className={input} value={world.id} onChange={event=>{const id=event.target.value;update(index,{id});if(groups&&groups.bindings[world.id]){const bindings={...groups.bindings,[id]:groups.bindings[world.id]};delete bindings[world.id];onSourcesChange({...groups,bindings},worlds.map((row,i)=>i===index?{...row,id}:row));}}}/></SettingField>
      <SettingField title={webMessage('web.ApplicationWorldsEditor.0fedcd1eb8d5')} help="用于当前 V1 兼容 ID 组装的世界前缀，保持全应用唯一的大写字母；修改不会批量改写已存在的要素 ID。"><input className={input} value={world.prefix} onChange={event=>update(index,{prefix:event.target.value})}/></SettingField>
      <SettingField title={webMessage('web.ApplicationWorldsEditor.b7b0a4e83d60')} help="全应用唯一的非负整数，用于现有世界识别及数据归一化，不是远端 Dynmap 世界名称。"><input type="number" className={input} value={world.numericCode} onChange={event=>update(index,{numericCode:Number(event.target.value)})}/></SettingField>
      {(['zh','en'] as const).map(locale=><SettingField key={locale} title={webMessage('web.ApplicationWorldsEditor.08216c5cdc5b',{value0:String(locale)})} help={locale==='zh'?webMessage('web.ApplicationWorldsEditor.5b515772c742'):webMessage('web.ApplicationWorldsEditor.ac8f6ccedbb9')}><input className={input} value={world.label[locale]} onChange={event=>update(index,{label:{...world.label,[locale]:event.target.value}})}/></SettingField>)}
      <SettingField title={webMessage('web.ApplicationWorldsEditor.efd9ac6d7faf')} help="Dynmap 和发布数据使用的远端世界名；留空沿用应用世界 ID。不同服务器可使用相同远端键，缓存仍按来源组和应用世界隔离。"><input className={input} placeholder={world.id} value={world.remoteWorldId??''} onChange={event=>update(index,{remoteWorldId:event.target.value||undefined})}/></SettingField>
      {groups?<SettingField title={webMessage('web.ApplicationWorldsEditor.4400d7a2856e')} help="选择本世界整套数据、媒体和瓦片配置；默认跟随全局默认组。该变更随世界模块原子保存，不需要先保存悬空引用。其他来源模块有草稿时请先处理该草稿。"><select className={input} disabled={bindingsLocked} value={groups.bindings[world.id]??''} onChange={event=>{const bindings={...groups.bindings};if(event.target.value)bindings[world.id]=event.target.value;else delete bindings[world.id];onSourcesChange({...groups,bindings});}}><option value="">{webMessage('web.ApplicationWorldsEditor.909a57ce3a74')}</option>{groups.groups.map(group=><option key={group.id} value={group.id}>{group.label.zh||group.label.en}（{group.id}）{!group.enabled?webMessage('web.ApplicationWorldsEditor.55c21d34de25'):''}</option>)}</select></SettingField>:null}
      <SettingField title={webMessage('web.ApplicationWorldsEditor.8b6d123b600a')} help="跳转到此世界原地图页面的完整 HTTP(S) 地址；瓦片取图地址在来源组中统一设置。"><input className={input} value={world.mapLink} onChange={event=>update(index,{mapLink:event.target.value})}/></SettingField>
      {(['x','y','z'] as const).map(axis=><SettingField key={axis} title={webMessage('web.ApplicationWorldsEditor.3f235feef061',{value0:String(axis.toUpperCase())})} help="切换到此世界时使用的初始世界坐标，单位为方块；不修改要素自身坐标。"><input className={input} type="number" value={world.center[axis]} onChange={event=>update(index,{center:{...world.center,[axis]:Number(event.target.value)}})}/></SettingField>)}
      <SettingField title={webMessage('web.ApplicationWorldsEditor.9f1bae6f2e1b')} help="启用后可在世界列表选择；删除或停用前应检查默认世界和相关引用。"><input type="checkbox" checked={world.enabled} onChange={event=>update(index,{enabled:event.target.checked})}/></SettingField>
      <SettingField title={webMessage('web.ApplicationWorldsEditor.138a64fff611')} help="应用必须有且仅有一个已启用默认世界，进入地图时默认打开它；选择本项会解除其他世界的默认状态。"><input type="checkbox" checked={world.default} onChange={event=>onChange(worlds.map((row,i)=>({...row,default:i===index?event.target.checked:false})))}/></SettingField>
    </div>
    <p className="mt-3 rounded border bg-slate-50 p-2 text-xs">{world.projectionOverride?webMessage('web.ApplicationWorldsEditor.174bc3cb4017'):webMessage('web.ApplicationWorldsEditor.a433c1ba7944')}</p>
  </article>)}<button type="button" className="rounded border px-3 py-1 text-sm" onClick={()=>{const used=new Set(worlds.map(world=>world.numericCode));let code=0;while(used.has(code))code++;onChange([...worlds,{id:'',prefix:'',numericCode:code,label:{zh:'',en:''},enabled:true,default:false,center:{x:0,y:64,z:0},mapLink:''}]);}}>{webMessage('web.ApplicationWorldsEditor.e8f2fe8136a3')}</button></div>;
}
