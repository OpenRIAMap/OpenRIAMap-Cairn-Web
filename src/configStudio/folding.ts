/** Open only an explicitly added item. Never changes saved configuration. */
export function studioFoldKey(item:HTMLDetailsElement,scope:string):string{
  const parts:string[]=[];
  for(let current:Element|null=item;current;current=current.parentElement){
    if(current instanceof HTMLDetailsElement)parts.push(current.dataset.foldKey??current.querySelector(':scope > summary')?.textContent?.trim()??'details');
    if(current.hasAttribute('data-application-section'))parts.push('application:'+current.getAttribute('data-application-section'));
    if(current.matches('main.config-editor'))break;
  }
  return scope+parts.reverse().join('/');
}
export function openAddedSetting(key:string):void{
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const item=Array.from(document.querySelectorAll<HTMLDetailsElement>('details[data-fold-key]')).find(item=>item.dataset.foldKey===key);
    if(item){for(let parent:HTMLElement|null=item;parent;parent=parent.parentElement)if(parent instanceof HTMLDetailsElement)parent.open=true;item.scrollIntoView({block:'nearest'});item.querySelector<HTMLElement>('input,select,textarea,button')?.focus();}
  }));
}
let revealGeneration=0;
/** Expand only matching ancestors, allowing each lazy body to mount before
 * finding its more specific descendant. Never opens unrelated sections. */
export function revealStudioSetting(path:string):void{
  const generation=++revealGeneration;
  const reveal=(remaining:number)=>{
    if(generation!==revealGeneration)return;
    const rule=/\/rules\/([^/]+)/.exec(path)?.[1],field=/\/fields\/([^/]+)/.exec(path)?.[1];
    const exact=Array.from(document.querySelectorAll<HTMLDetailsElement>('details[data-fold-key]')).find(node=>node.dataset.foldKey===(rule?'rule:'+rule:field?'field:'+field:''));
    const prefixes=Array.from(document.querySelectorAll<HTMLDetailsElement>('details[data-setting-path]')).filter(node=>path===node.dataset.settingPath||path.startsWith(node.dataset.settingPath+'/'));
    const target=exact??prefixes.sort((a,b)=>(b.dataset.settingPath?.length??0)-(a.dataset.settingPath?.length??0))[0];
    if(!target){if(remaining)requestAnimationFrame(()=>reveal(remaining-1));return;}
    let opened=false;for(let parent:HTMLElement|null=target;parent;parent=parent.parentElement)if(parent instanceof HTMLDetailsElement&&!parent.open){parent.open=true;opened=true;}
    if(opened&&remaining){requestAnimationFrame(()=>requestAnimationFrame(()=>reveal(remaining-1)));return;}
    target.scrollIntoView({block:'center'});target.querySelector<HTMLElement>('input,textarea,select,button')?.focus({preventScroll:true});
  };reveal(20);
}
