import {webMessage} from '../i18n/web';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
export const MODULE_HELP: Record<string, string> = {
  '扩展规则': webMessage('web.ModuleHelp.f9e47cd7c5c7'),
  '显示权重合成与边界': webMessage('web.ModuleHelp.cc0ec7418fd1'),
  'Label 独立碰撞指标': webMessage('web.ModuleHelp.2bff5db27ec8'),
  '候选、碰撞对象与稳定/密度策略': webMessage('web.ModuleHelp.12fcdd52eeba'),
  '本规则交互视觉覆盖': webMessage('web.ModuleHelp.069ca6aefb69'),
  '通用文字、Pane 与点击': webMessage('web.ModuleHelp.475fbf151d92'),
  '跨要素可见性与上下文关系': webMessage('web.ModuleHelp.6ff60cfc2979'),
  '面候选点与大面策略': webMessage('web.ModuleHelp.d1605f1f48ee'),
  '面候选权重与切换': webMessage('web.ModuleHelp.f85e7c65699a'),
  '候选锚点与稳定性': webMessage('web.ModuleHelp.cd64607234f8'),
  '完整贴线 / CJK 标签算法': webMessage('web.ModuleHelp.4b6ddbfeaaae'),
  '碰撞、密度与回退': webMessage('web.ModuleHelp.e25723468062'),
  '自定义候选偏移': webMessage('web.ModuleHelp.894f837b5f82'),
  '检测碰撞对象': webMessage('web.ModuleHelp.370dde37b0a6'),
  '阻挡标签对象': webMessage('web.ModuleHelp.65574a101ffb'),
  '缓存失效条件': webMessage('web.ModuleHelp.c0c4892fd97a'),
  '密度降低顺序（按选择顺序）': webMessage('web.ModuleHelp.41b44e7f5519'),
  '有效扩展值与来源': webMessage('web.ModuleHelp.f4a953dd1438'),
  '全局扩展默认': webMessage('web.ModuleHelp.4c0d40e6c6a2'),
};
export function ModuleHelp({ title, helpKey, text }: { title: string; helpKey?: string; text?: string }) {
  const content = text ?? MODULE_HELP[helpKey ?? title] ?? (title.startsWith('扩展规则') ? MODULE_HELP['扩展规则'] : title.includes('通用候选、密度与稳定性默认') ? MODULE_HELP['全局扩展默认'] : undefined);
  const id = useId(), button = useRef<HTMLSpanElement>(null), popup = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(); const beforePointer = useRef(false);
  const pinned = useRef(false);
  const [open, setOpen] = useState(false), [position, setPosition] = useState({ left: 8, top: 8, width: 360 });
  const cancel = () => { if (timer.current) clearTimeout(timer.current); };
  const close = () => { pinned.current = false; cancel(); setOpen(false); };
  const closeSoon = () => { if (!open || pinned.current) return; cancel(); timer.current = setTimeout(close, 140); };
  useLayoutEffect(() => {
    if (!open || !button.current) return;
    const place = () => {
      const rect = button.current!.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) { setOpen(false); return; }
      const width = Math.min(360, innerWidth - 16), height = popup.current?.offsetHeight ?? 250;
      const top = rect.bottom + 8 + height <= innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - height - 8);
      setPosition({ width, left: Math.max(8, Math.min(rect.left, innerWidth - width - 8)), top });
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    const outside = (e: PointerEvent) => { if (!button.current?.contains(e.target as Node) && !popup.current?.contains(e.target as Node)) close(); };
    place(); const observer = new ResizeObserver(place); if (popup.current) observer.observe(popup.current);
    window.addEventListener('scroll', place, true); window.addEventListener('resize', place); document.addEventListener('keydown', key, true); document.addEventListener('pointerdown', outside, true);
    return () => { cancel(); observer.disconnect(); window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); document.removeEventListener('keydown', key, true); document.removeEventListener('pointerdown', outside, true); };
  }, [open]);
  if (!content) return null;
  return <><span ref={button} role="button" tabIndex={0} data-module-help={helpKey??title} aria-label={webMessage('web.ModuleHelp.73540ea7b45e',{value0:String(title)})} aria-describedby={open ? id : undefined} aria-expanded={open} className="cm-help-trigger ml-2 inline-flex cursor-help align-middle text-slate-500 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600" onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();pinned.current=true;cancel();setOpen(true);}}} onPointerEnter={e => { if (e.pointerType !== 'touch') { cancel(); setOpen(true); } }} onPointerLeave={closeSoon} onFocus={() => { cancel(); setOpen(true); }} onBlur={closeSoon} onPointerDown={e => { beforePointer.current = open; if (e.pointerType === 'touch') { pinned.current = true; cancel(); } e.stopPropagation(); }} onClick={e => { e.preventDefault(); e.stopPropagation(); cancel(); if (e.detail === 0 || !beforePointer.current) { pinned.current = true; setOpen(true); } else close(); }}>
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 1 L17 9 L9 17 L1 9 Z" fill="var(--cm-help-bg, #fff)" stroke="currentColor" /><text x="9" y="12" textAnchor="middle" fontSize="10" fill="currentColor">?</text></svg>
  </span>{open ? createPortal(<div ref={popup} id={id} role="tooltip" aria-label={webMessage('web.ModuleHelp.73540ea7b45e',{value0:String(title)})} className="cm-help-popup fixed rounded-lg border border-slate-300 bg-white p-3 text-xs leading-5 text-slate-700 shadow-xl" style={{ ...position, zIndex: 14000, maxHeight: Math.min(420, innerHeight - 24), overflowY: 'auto' }} onPointerEnter={cancel} onPointerLeave={closeSoon}>
    <div className="mb-1 flex items-center justify-between gap-3"><strong>{title}</strong><button type="button" aria-label={webMessage('web.ModuleHelp.5b08e491b10b')} className="rounded px-1" onClick={close}>×</button></div>
    <p>{content}</p>
  </div>, document.body) : null}</>;
}
