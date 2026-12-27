import {equal,record,owns} from '../core/configuration/material';

export type Conflict={path:string;reason:'both-edited'|'delete-edit'|'order'|'related';base?:unknown;local?:unknown;remote?:unknown};
export type Choice='local'|'remote';
const pointer=(s:string)=>s.replace(/~/g,'~0').replace(/\//g,'~1');
const omit=Symbol('absent');
const value=(x:unknown)=>x===omit?undefined:x;
const lookup=(o:Record<string,unknown>,k:string)=>owns(o,k)?o[k]:omit;
const identityKeys=['nodeId','workflowId','ruleId','templateId','fieldId','worldId','id','key','code'];

/** Stable identities only. Unkeyed arrays are indivisible; order is a separate decision. */
export function mergeDocuments(base:unknown,local:unknown,remote:unknown,choices:Readonly<Record<string,Choice>>={}) {
  const conflicts:Conflict[]=[],changes:string[]=[];
  function conflict(path:string,reason:Conflict['reason'],b:unknown,l:unknown,r:unknown){
    if(owns(choices,path)){
      if(choices[path]==='remote')return r;
      if(choices[path]==='local')return l;
      throw Error('CHOICE_INVALID');
    }
    conflicts.push({path,reason,base:value(b),local:value(l),remote:value(r)});
    return l;
  }
  function merge(b:unknown,l:unknown,r:unknown,path:string):unknown{
    if(equal(l,r))return l;
    if(equal(b,l)){changes.push(path);return r;}
    if(equal(b,r))return l;
    if(l===omit||r===omit)return conflict(path,'delete-edit',b,l,r);
    if(record(b)&&record(l)&&record(r)){
      const out:[string,unknown][]=[];
      const keys=new Set([...Object.keys(b),...Object.keys(l),...Object.keys(r)]);
      for(const k of keys){
        const v=merge(lookup(b,k),lookup(l,k),lookup(r,k),path+'/'+pointer(k));
        if(v!==omit)out.push([k,v]);
      }
      return Object.fromEntries(out);
    }
    if(Array.isArray(b)&&Array.isArray(l)&&Array.isArray(r)){
      const field=identityKeys.find(k=>[b,l,r].every(a=>a.every(o=>record(o)&&owns(o,k)&&typeof o[k]==='string'&&o[k])&&new Set(a.map(o=>o[k])).size===a.length));
      if(field){
        const [bm,lm,rm]=[b,l,r].map(a=>new Map<string,unknown>(a.map(o=>[o[field],o])));
        const common=(m:Map<string,unknown>)=>[...m.keys()].filter(k=>bm.has(k)&&lm.has(k)&&rm.has(k));
        const before=common(bm),left=common(lm),right=common(rm);
        if(!equal(left,right)&&!equal(before,left)&&!equal(before,right))return conflict(path,'order',b,l,r);
        // Both sides inserting at different positions needs an explicit order.
        const li=[...lm.keys()].some(k=>!bm.has(k)),ri=[...rm.keys()].some(k=>!bm.has(k));
        if((li&&ri&&!equal([...lm.keys()],[...rm.keys()]))||(li&&!equal(before,right))||(ri&&!equal(before,left)))
          return conflict(path,'order',b,l,r);
        const kept=new Map<string,unknown>();
        for(const k of new Set([...bm.keys(),...lm.keys(),...rm.keys()])){
          const [a,x,y]=[bm,lm,rm].map(m=>m.has(k)?m.get(k):omit);
          const part=path+'/@'+pointer(k);
          const v=/templates?$/i.test(path)&&!equal(a,x)&&!equal(a,y)&&!equal(x,y)
            ?conflict(part,'related',a,x,y):merge(a,x,y,part);
          if(v!==omit)kept.set(k,v);
        }
        // Resolve membership first. A retained edit is not a new item at the tail.
        const ids=(m:Map<string,unknown>)=>[...m.keys()].filter(k=>kept.has(k));
        const baseline=ids(bm),localIds=ids(lm),remoteIds=ids(rm);
        const changed=(m:Map<string,unknown>,order:string[])=>
          !equal(baseline.filter(k=>m.has(k)),order.filter(k=>bm.has(k)));
        const localOrder=li||changed(lm,localIds),remoteOrder=ri||changed(rm,remoteIds);
        if(localOrder&&remoteOrder&&!equal(localIds,remoteIds))return conflict(path,'order',b,l,r);
        const order=localOrder?localIds:remoteOrder?remoteIds:baseline;
        if(order.length!==kept.size)return conflict(path,'order',b,l,r);
        return order.map(k=>kept.get(k));
      }
    }
    return conflict(path,'both-edited',b,l,r);
  }
  const merged=merge(base,local,remote,'');
  return {conflicts,changes,merged};
}
