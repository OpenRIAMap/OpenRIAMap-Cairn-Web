import {Children,forwardRef,useLayoutEffect,useRef,useState,type ComponentPropsWithoutRef,type ForwardedRef} from 'react';
import {getStudioSessionSnapshot} from './workspaceController';
import {studioFoldKey} from './folding';
/** Keep the native details shell/address mounted; heavy bodies live only while
 * open. Drafts and raw/IME input belong to the existing workspace buffer store. */
export const LazyDetails=forwardRef(function LazyDetails({children,onToggle,open,...props}:ComponentPropsWithoutRef<'details'>,forwarded:ForwardedRef<HTMLDetailsElement>){
  const ref=useRef<HTMLDetailsElement|null>(null),[mounted,setMounted]=useState(Boolean(open));
  const rows=Children.toArray(children),summary=rows.find(row=>typeof row==='object'&&row!==null&&'type' in row&&row.type==='summary');
  useLayoutEffect(()=>{const node=ref.current;if(!node)return;
    const main=node.closest<HTMLElement>('main.config-editor'),scope=main?.dataset.bufferScope;
    if(open===undefined&&scope){const tab=scope.split(':')[0] as 'general'|'features'|'workflows';
      const prefix=node.closest('[data-fold-key="feature-global-settings"]')?'features:global:':scope+':';
      const remembered=getStudioSessionSnapshot()?.detailsByTab?.[tab];
      if(remembered?.includes(studioFoldKey(node,prefix) as never))node.open=true;
    }
    setMounted(node.open);
  },[open]);
  return <details {...props} open={open} ref={node=>{ref.current=node;if(typeof forwarded==='function')forwarded(node);else if(forwarded)forwarded.current=node;}}
    onToggle={event=>{setMounted(event.currentTarget.open);onToggle?.(event);}}>{summary}{mounted?rows.filter(row=>row!==summary):null}</details>;
});
