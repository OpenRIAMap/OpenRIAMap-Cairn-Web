import {webMessage} from '../i18n/web';
import { useEffect, useRef, type ReactNode } from 'react';
import BlockingFullscreenModal from '../components/Common/BlockingFullscreenModal';
const inertLocks=new Map<HTMLElement,{count:number;original:boolean}>(),dialogStack:HTMLElement[]=[];

/** Shared app modal with focus isolation, including keyboard-only users. */
export function ConfigDialog({open,title,children,onClose,busy=false,footer,className=''}:{open:boolean;title:string;children:ReactNode;onClose?:()=>void;busy?:boolean;footer?:ReactNode;className?:string}) {
  const content=useRef<HTMLDivElement>(null);
  const actions=useRef({onClose,busy});actions.current={onClose,busy};
  useEffect(()=>{
    if(!open||!content.current)return;
    const root=content.current,previous=document.activeElement as HTMLElement|null;
    const blocked=[...document.body.children].filter((element):element is HTMLElement=>element instanceof HTMLElement&&!element.contains(root));
    dialogStack.push(root);
    for(const element of blocked){const lock=inertLocks.get(element)??{count:0,original:element.inert};lock.count++;inertLocks.set(element,lock);element.inert=true;}
    const focusables=()=>[...root.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],[tabindex]')].filter(element=>!element.hasAttribute('disabled')&&element.tabIndex>=0&&element.getClientRects().length);
    (focusables()[0]??root).focus();
    const keydown=(event:KeyboardEvent)=>{
      if(dialogStack[dialogStack.length-1]!==root)return;
      if(event.key==='Escape'&&!actions.current.busy&&actions.current.onClose){event.preventDefault();actions.current.onClose();}
      if(event.key==='Tab'){const items=focusables(),first=items[0],last=items[items.length-1];if(!first){event.preventDefault();root.focus();}else if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
    };
    document.addEventListener('keydown',keydown);
    return()=>{document.removeEventListener('keydown',keydown);const index=dialogStack.indexOf(root);if(index>=0)dialogStack.splice(index,1);for(const element of blocked){const lock=inertLocks.get(element);if(lock&&--lock.count===0){element.inert=lock.original;inertLocks.delete(element);}}queueMicrotask(()=>{if(previous?.isConnected&&!previous.closest('[inert]'))previous.focus();});};
  },[open]);
  return <BlockingFullscreenModal open={open}><div ref={content} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} aria-busy={busy} className={`config-editor cm-editor-design cm-config-dialog flex min-h-0 w-[min(42rem,90vw)] flex-col overflow-hidden rounded-xl bg-white text-slate-800 shadow-xl ${className}`} style={{maxHeight:'min(90dvh, calc(100dvh - 2rem))'}}>
    <div className="cm-dialog-heading">
      <h3 className="min-w-0 break-words font-semibold">{title}</h3>
      {onClose?<button type="button" aria-label={webMessage('web.ConfigDialog.115f2192f831',{value0:String(title)})} disabled={busy} className="shrink-0 rounded border bg-white px-3 py-1 text-sm" onClick={onClose}>{webMessage('web.ConfigDialog.3fd47edce45b')}</button>:null}
    </div>
    <div className="cm-dialog-body min-h-0 flex-1 space-y-3 overflow-auto overscroll-contain p-4">{children}</div>
    {footer ? <div className="cm-dialog-footer">{footer}</div> : null}
  </div></BlockingFullscreenModal>;
}
