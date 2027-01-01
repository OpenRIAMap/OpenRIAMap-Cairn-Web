import {HelpControl} from './SettingHelp';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Boxes, Check, ChevronDown, FolderOpen, History, Layers3, Map, Menu, Moon, PanelLeftClose, Redo2, Save, Search, SlidersHorizontal, Sun, Table2, Undo2, Workflow, X } from 'lucide-react';
import type { CategoryNode, ClassificationPath, ConfigPackageV3 } from './types';
import { classificationPathKey } from './runtime';
import type { StudioTab } from './studioSession';
import { CategoryPathPicker } from './CategoryPathPicker';
import { ConfigDialog } from './ConfigDialog';
import { setAppearancePreferences, useAppearancePreferences } from '../store/appearancePreferences';


const tabs = { general:'总体规则', features:'要素设计', workflows:'工作流设计' };
const icons = { general:Table2, features:Layers3, workflows:Workflow };
const levels = ['class','kind','skind','skind2'] as const;

function names(node: CategoryNode) {
  return levels.filter(k => node.path[k]).map(k => node.classificationLabels?.[k]?.zh || node.path[k]);
}
function label(node: CategoryNode) { return names(node).slice(-1)[0]; }

export function ChooseCategory({ config, current, locked, accept, close, initial }: {
  config: ConfigPackageV3;
  current?: CategoryNode;
  locked?: string;
  initial?: ClassificationPath;
  accept: (node: CategoryNode) => void;
  close: () => void;
}) {
  const [query, search] = useState('');
  const [path, pick] = useState<ClassificationPath>(initial ?? current?.path ?? {class:locked ?? ''});
  const options = useMemo(() => config.nodes.filter(n => !locked || n.path.class === locked).map(node => ({
    node, path:classificationPathKey(node.path), title:names(node).join(' › '),
    tokens:[node.nodeId,classificationPathKey(node.path), ...names(node),...levels.map(k=>node.classificationLabels?.[k]?.en)].join(' ').toLowerCase()
  })),[config,locked]);
  const found = options.filter(x=>query.toLowerCase().trim().split(/\s+/).every(q=>x.tokens.includes(q)));
  const match = options.find(x=>x.path===classificationPathKey(path));
  const input = useRef<HTMLInputElement>(null);
  useEffect(()=>{input.current?.focus()},[]);
  return <ConfigDialog open title="定位分类" onClose={close} className="sd-picker">
    <div className="sd-find"><Search/><HelpControl context="StudioDesk" compact><input ref={input} type="search" aria-label="检索分类" data-live-filter="true"
      placeholder="名称、分类路径或标识" value={query} onChange={e=>search(e.target.value)}
      onKeyDown={e=>{if(!e.nativeEvent.isComposing&&e.key==='Enter'&&found.length===1){e.preventDefault();pick(found[0].node.path)}}}/></HelpControl></div>
    <div className="sd-options" aria-label="分类搜索结果">
      {found.map(x=><button type="button" key={x.node.nodeId} aria-pressed={match===x}
        onClick={()=>pick(x.node.path)}><span>{x.title}</span><code>{x.path}</code></button>)}
      {!found.length && <p role="status">没有匹配的分类。试试更短的名称或路径。</p>}
    </div>
    <CategoryPathPicker config={config} label="待选分类" lockedClass={locked} value={path} onChange={pick}/>
    <p className="sd-path">{match ? match.title + '　' + match.path : '请在分类树中选定有效层级'}</p>
    <div className="sd-flex sd-end">
      <button type="button" onClick={close}>取消</button>
      <button type="button" className="sd-primary" disabled={!match} onClick={()=>match && accept(match.node)}>编辑此分类</button>
    </div>
  </ConfigDialog>;
}

type Action = () => void;
type Tools = {
  tab:StudioTab; config:ConfigPackageV3; node?:CategoryNode; message:string; dirty:boolean;
  collapsed:boolean; mobile:boolean; map:boolean; drawer:boolean; focus:boolean;
  fold:Action; hide:Action; tools:Action; search:Action; check:Action; stash:Action; undo?:Action; redo?:Action;
  open:(tab:StudioTab)=>void; settings:Action; library:Action; sample:Action;
  shelves:StudioTab[]; restore:(t:StudioTab)=>void; toggleMap:Action;
  children?:ReactNode;
};
export function StudioDesk(t: Tools) {
  useAppearancePreferences();
  const dark = document.documentElement.dataset.colorScheme === 'dark';
  const [status, showStatus] = useState(false);
  const entry = t.tab === 'features';
  const closeAfter = (act:Action)=>()=>{t.hide();act()};
  return <>
    {t.mobile && <button type="button" className="sd-shade" aria-label="关闭导航" onClick={t.hide}/>}
    <aside className="sd-side" aria-label="配置工作台导航">
      <div className="sd-brand"><Layers3/><b>CairnMap<small>STUDIO</small></b></div>
      <small>配置工作台</small>
      {(Object.keys(tabs) as StudioTab[]).map(k=>{
        const Icon=icons[k];
        return <button key={k} type="button" aria-label={tabs[k]} title={tabs[k]} aria-current={t.tab===k}
          onClick={closeAfter(()=>t.open(k))}><Icon/><span>{tabs[k]}</span></button>
      })}
      <hr/><small>工作区</small>
      <button type="button" aria-label="整包与迁移" title="整包与迁移" aria-expanded={t.drawer} onClick={closeAfter(t.tools)}><FolderOpen/><span>整包与迁移</span></button>
      {entry && <>
        <button type="button" aria-label="要素全局设置" title="要素全局设置" onClick={closeAfter(t.settings)}><SlidersHorizontal/><span>要素全局设置</span></button>
        <button type="button" aria-label="分类树与文件" title="分类树与文件" onClick={closeAfter(t.library)}><Boxes/><span>分类树与文件</span></button>
        <button type="button" aria-label="地图选样" title="地图选样" onClick={closeAfter(t.sample)}><Map/><span>地图选样</span></button>
      </>}
      {t.shelves.map(k=><button key={k} type="button" title={'恢复'+tabs[k]+'暂存'} aria-label={'恢复'+tabs[k]+'暂存'}
        onClick={closeAfter(()=>t.restore(k))}><History/><span>恢复{tabs[k]}暂存</span></button>)}
      <div className="sd-extra">{t.children}</div>
      <button type="button" className="sd-mobile-act" onClick={closeAfter(t.stash)}><Save/><span>暂存</span></button>
      <div className="sd-mobile-act"><button type="button" disabled={!t.undo} onClick={t.undo}><Undo2/>撤销</button><button type="button" disabled={!t.redo} onClick={t.redo}><Redo2/>重做</button></div>
      <button type="button" className="sd-message" title={t.message} aria-label="工作区消息" onClick={closeAfter(()=>showStatus(true))}>
        <span role="status">{t.message}</span>
      </button>
      <hr/>
      <button type="button" title="切换深浅色" aria-label="切换深浅色" onClick={()=>setAppearancePreferences({color:dark?'light':'dark'})}>
        {dark ? <Sun/> : <Moon/>}<span>{dark?'浅色界面':'深色界面'}</span>
      </button>
      <button type="button" title="切换侧栏" aria-label="切换侧栏" onClick={t.fold}><PanelLeftClose/><span>收起侧栏</span></button>
    </aside>
    <header className="sd-top">
      <button type="button" className="sd-menu" aria-label="主导航" onClick={t.fold}><Menu/></button>
      <strong>{tabs[t.tab]}</strong>
      {entry && <button className="sd-search" type="button" aria-label="搜索与改选分类" onClick={t.search}>
        <Search/><b>{t.node ? label(t.node) : '搜索或选择分类'}</b><code>{t.node && classificationPathKey(t.node.path)}</code><ChevronDown/>
      </button>}
      <small>r{t.config.revision} / c{t.config.contractRevision}</small>
      <span className="sd-spacer"/>
      {t.dirty && <small>试稿</small>}
      {entry && t.node && <button type="button" aria-label="切换地图与编辑" title="切换地图与编辑" aria-pressed={t.map} onClick={t.toggleMap}>
        {t.map ? <SlidersHorizontal/> : <Map/>}
      </button>}
      <button className="sd-desktop" type="button" title="撤销" aria-label="撤销" disabled={!t.undo} onClick={t.undo}><Undo2/></button>
      <button className="sd-desktop" type="button" title="重做" aria-label="重做" disabled={!t.redo} onClick={t.redo}><Redo2/></button>
      <button className="sd-desktop" type="button" onClick={t.stash}><Save/>暂存</button>
      <button type="button" className="sd-primary" onClick={t.check}><Check/>检查<span className="sd-wide">试稿</span></button>
      {t.drawer && <button type="button" title="关闭工具" onClick={t.tools}><X/></button>}
    </header>
    {status && <ConfigDialog open title="工作区消息" onClose={()=>showStatus(false)}>{t.message}</ConfigDialog>}
  </>;
}

// Keep a bounded, volatile history. Restoring a persisted draft must never cross a saved baseline.
type Chain<T> = { base:unknown; key:string; past:T[]; at:T; future:T[] };
export function useDraftHistory<T>(base:unknown, key:string, apply:(t:T)=>void) {
  const [row, record] = useState<Chain<T>>();
  const valid = row && row.base===base && row.key===key ? row : undefined;
  function push(before:T, after:T) {
    if (before === after) return;
    const old = valid?.at === before ? valid.past : [];
    record({base,key,past:[...old.slice(-19),before], at:after, future:[]});
  }
  const reset = () => record(undefined);
  const controls = (current:T, enabled:boolean) => {
    if (!enabled || !valid || current!==valid.at) return {};
    const {past,at,future} = valid;
    return {
      undo: past.length ? () => {
        const previous = past[past.length-1];
        record({...valid, past:past.slice(0,-1), at:previous, future:[at,...future]}); apply(previous);
      } : undefined,
      redo: future.length ? () => {
        const next = future[0];
        record({...valid, past:[...past,at], at:next, future:future.slice(1)}); apply(next);
      } : undefined
    };
  };
  // A shelf restores an equal clone. Rebind just its cursor, never an unrelated edit.
  const resume = (current:T, objectKey:string) => {
    if (row && row.base===base && row.key===objectKey && JSON.stringify(row.at)===JSON.stringify(current))
      record({...row,at:current});
    else reset();
  };
  const navigate = (before:T, after:T) => {
    if (valid?.at===before && valid) record({...valid,at:after});
  };
  return {push,controls,reset,resume,navigate};
}
