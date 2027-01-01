import {HelpControl} from './SettingHelp';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronUp, ListFilter, Plus, Search, X } from 'lucide-react';
import type { FieldDefinition } from './types';
import { fieldScope } from './runtime';

type Scope = 'root' | 'tags' | 'extensions';
const groups = { root: '顶级字段', tags: 'Tags', extensions: '扩展', all: '全部' };
type Group = keyof typeof groups;
const ROW = 36;
const clamp = (n: number) => Math.max(1, Math.min(12, Math.round(n)));

export function FieldDeck({ fields, local, render, add }: {
  fields: FieldDefinition[];
  local: Set<string>;
  render: (field: FieldDefinition) => ReactNode;
  add: (scope: Scope) => string;
}) {
  const [group, changeGroup] = useState<Group>('root');
  const [query, filter] = useState('');
  const [selected, select] = useState('');
  const [returnId, remember] = useState('');
  const [rows, resize] = useState(4);
  const [adding, setAdding] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const drag = useRef({ start: 0, rows: 0 });
  const matches = (k: Group) => fields.filter(f => k === 'all' || fieldScope(f) === k);
  const inGroup = matches(group);
  const term = query.trim().toLocaleLowerCase();
  const items = term ? inGroup.filter(f =>
    [f.key, f.labels.zh, f.labels.en, f.fieldId].some(t => t?.toLocaleLowerCase().includes(term))
  ) : inGroup;
  const active = items.find(f => f.fieldId === selected) ?? items[0];
  const id = active?.fieldId;
  const index = items.indexOf(active);
  useLayoutEffect(() => {
    if (id && !query && selected !== id) select(id);
    const box = list.current, row = box?.querySelector<HTMLElement>('[aria-current=true]');
    if (box && row) {
      const offset = row.offsetTop - box.scrollTop;
      if (offset < 0) box.scrollTop = row.offsetTop;
      else if (offset + row.offsetHeight > box.clientHeight)
        box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight;
    }
  }, [id, index, rows, group, query, selected]);
  useLayoutEffect(() => { if (detail.current) detail.current.scrollTop = 0; }, [id]);
  const search = (s: string) => {
    if (s && !query) remember(id ?? '');
    if (!s && query) select(returnId);
    filter(s);
  };
  const create = (scope: Scope) => {
    setAdding(false);
    if (group !== 'all') changeGroup(scope);
    filter('');
    select(add(scope));
  };
  return <div className="sd-deck" data-rows={rows}>
    <div className="sd-flex">
      <div className="sd-groups" aria-label="字段组">
        {(Object.keys(groups) as Group[]).map(k =>
          <button key={k} type="button" aria-pressed={group === k}
            onClick={() => {changeGroup(k); filter(''); select(''); setAdding(false)}}>
            {groups[k]} <small>{matches(k).length}</small>
          </button>)}
      </div>
      <button type="button" aria-label="新增字段" aria-expanded={adding} onClick={() => group === 'all' ? setAdding(!adding) : create(group)}>
        <Plus/>新增<span className="sd-wide">字段</span>
      </button>
    </div>
    {adding && <div className="sd-flex">添加到
      {(['root', 'tags', 'extensions'] as const).map(k =>
        <button key={k} type="button" onClick={() => create(k)}>{groups[k]}</button>)}
    </div>}
    <div className="sd-flex">
      <div className="sd-find"><Search/>
        <HelpControl context="FieldDeck" compact><input data-live-filter="true" value={query} aria-label="筛选当前组字段" onChange={e => search(e.target.value)}
          placeholder="查找字段名或路径"/></HelpControl>
        {query && <button type="button" aria-label="清除字段筛选" onClick={() => search('')}><X/></button>}
      </div>
      <HelpControl context="FieldDeck" compact><select aria-label="字段列表行数" value={rows} onChange={e => resize(+e.target.value)}>
        {Array.from(new Set([1,4,8,rows])).sort((a,b) => a-b).map(n => <option key={n} value={n}>{n} 行</option>)}
      </select></HelpControl>
      <button type="button" title={rows === 1 ? '展开四行' : '收至单行'} aria-label={rows === 1 ? '展开四行' : '收至单行'} onClick={() => resize(rows === 1 ? 4 : 1)}>
        {rows === 1 ? <ListFilter/> : <ChevronUp/>}
      </button>
    </div>
    <div className="sd-list" ref={list} style={{height: ROW * Math.max(1,Math.min(items.length, rows)) + 2}}>
      {items.map((f,i) => <button type="button" key={f.fieldId} aria-current={id === f.fieldId}
        title={`${f.labels.zh} · ${f.key} · ${f.fieldId}`}
        onKeyDown={e => {
          const dest = ({ ArrowUp:i-1, ArrowDown:i+1, Home:0, End:items.length-1 } as Record<string,number>)[e.key];
          if (dest === undefined) return;
          e.preventDefault();
          if (items[dest]) { select(items[dest].fieldId); (list.current?.children[dest] as HTMLElement)?.focus({preventScroll:true}); }
        }}
        onClick={() => select(f.fieldId)}>
        <small>{String(i + 1).padStart(2, '0')}</small><b>{f.labels.zh || '未命名'}</b>
        <code>{f.key}</code><span>{f.type}</span><em>{!local.has(f.fieldId) ? '继承' : f.required ? '必填' : ''}</em>
      </button>)}
      {!items.length && <p role="status">{query ? '当前组没有匹配字段' : '当前组暂无字段'}</p>}
    </div>
    <div className="sd-grip" role="separator" tabIndex={0} aria-label="调整字段列表高度" title="拖动或用上下方向键调整"
      aria-valuenow={rows} aria-valuemin={1} aria-valuemax={12}
      onPointerDown={e => { drag.current = {start:e.clientY,rows}; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={e => {if(e.currentTarget.hasPointerCapture(e.pointerId)) resize(clamp(drag.current.rows + (e.clientY-drag.current.start)/ROW))}}
      onKeyDown={e => {
        const n = ({ArrowUp:rows-1, ArrowDown:rows+1, Home:1, End:12} as Record<string,number>)[e.key];
        if (n !== undefined) {e.preventDefault(); resize(clamp(n))}
      }}/>
    <div ref={detail} className="sd-detail" aria-label="字段详情" tabIndex={0}>{active && render(active)}</div>
  </div>;
}
