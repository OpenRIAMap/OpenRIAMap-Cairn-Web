import type {CapsuleCollection} from './types';

/** Names are projections only: a retained item keeps its original target and color. */
export function capsuleNames(names:readonly string[],settings:CapsuleCollection):string[] {
  const mode=settings.deduplication;
  if(settings.deduplicate==='none'||!mode)return [...names];
  const labels=new Map<string,string>();
  if(mode.mode==='fixed') {
    const structures=[...mode.structures].filter(Boolean).sort((a,b)=>b.length-a.length||a.localeCompare(b));
    const groups=new Map<string,{names:Set<string>;structures:Set<string>}>();
    for(const name of new Set(names)) {
      const marker=structures.find(value=>mode.position==='start'?name.startsWith(value):name.endsWith(value));
      if(!marker)continue;
      const body=mode.position==='start'?name.slice(marker.length):name.slice(0,-marker.length);
      if(!body.trim())continue;
      const group=groups.get(body)??{names:new Set(),structures:new Set()};
      group.names.add(name);group.structures.add(marker);groups.set(body,group);
    }
    for(const [body,group] of groups)if(group.structures.size>1)for(const name of group.names)labels.set(name,body);
  } else {
    // Prefix trie forms the most specific local groups first. Group results are
    // never fed back into the trie, so xx/yy lines cannot collapse a second time.
    type Trie={children:Map<string,Trie>;terminal?:string};
    const root:Trie={children:new Map()};
    for(const name of new Set(names)){let node=root;for(const char of name){let child=node.children.get(char);if(!child)node.children.set(char,child={children:new Map()});node=child;}node.terminal=name;}
    const candidates:Array<{label:string;names:string[]}>=[];
    const visit=(node:Trie,prefix:string):string[]=>{
      const members=[...(node.terminal?[node.terminal]:[]),...[...node.children].flatMap(([char,child])=>visit(child,prefix+char))];
      const label=prefix.replace(/[-_—－\s]+$/u,'');
      if(label&&members.length>1&&(node.children.size>1||!!node.terminal&&node.children.size>0))candidates.push({label,names:members});
      return members;
    };
    visit(root,'');
    candidates.sort((a,b)=>Array.from(b.label).length-Array.from(a.label).length||a.label.localeCompare(b.label));
    for(const group of candidates){const members=group.names.filter(name=>!labels.has(name));if(members.length>1)for(const name of members)labels.set(name,group.label);}
  }
  return names.map(name=>labels.get(name)??name);
}

export function deduplicateCapsules<T extends {name:string}>(items:readonly T[],settings:CapsuleCollection):T[] {
  if(settings.deduplicate==='none')return [...items];
  const names=capsuleNames(items.map(item=>item.name),settings),retained=new Map<string,number>();
  names.forEach((name,index)=>{if(settings.deduplicate==='last'||!retained.has(name))retained.set(name,index);});
  return items.flatMap((item,index)=>retained.get(names[index])===index?[{...item,name:names[index]}]:[]);
}
