/** Hand wheel input from a bounded child to its parent at an edge, stopping at
 * the current panel/sidebar/modal instead of zooming the map behind it. */
export function installNestedScrollChaining(): () => void {
  const wheel = (event: WheelEvent) => {
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaY)<=Math.abs(event.deltaX) || !(event.target instanceof Element)) return;
    const scope=event.target.closest('.cm-workspace-panel-list,[role="dialog"],.cm-floating-panel,.cm-modal-shell');
    if (!(scope instanceof HTMLElement)) return;
    const scrollable: HTMLElement[]=[];
    for(let node:Element|null=event.target;node;node=node.parentElement){
      if(node instanceof HTMLElement&&node.scrollHeight>node.clientHeight+1&&/^(auto|scroll)$/.test(getComputedStyle(node).overflowY))scrollable.push(node);
      if(node===scope)break;
    }
    const first=scrollable[0];if(!first)return;
    const canMove=(node:HTMLElement)=>event.deltaY<0?node.scrollTop>1:node.scrollTop+node.clientHeight<node.scrollHeight-1;
    if(canMove(first))return;
    event.preventDefault();event.stopPropagation();
    const parent=scrollable.slice(1).find(canMove);
    if(parent){
      const unit=event.deltaMode===1?(parseFloat(getComputedStyle(parent).lineHeight)||16):event.deltaMode===2?parent.clientHeight:1;
      parent.scrollTop+=event.deltaY*unit;
    }
  };
  document.addEventListener('wheel',wheel,{capture:true,passive:false});
  return ()=>document.removeEventListener('wheel',wheel,true);
}
