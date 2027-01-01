import {useEffect,useState} from 'react';
import {Check,ChevronLeft,ChevronRight,Filter} from 'lucide-react';
import {choice,display,picked,type Selection,type Change,type Selections,type Cell} from './changes';
import type {Comparison} from './relay';
import type {RelayPictureBindingItem} from '../relayPackageDraft';
import {record} from '#cairn/configuration';
import {errorText} from './evidence';

function Shape({row}:{row:Pick<Change,'a'|'b'>}){
  type Point=[number,number];
  function collect(item:Cell){
    const paths:Point[][]=[];
    const visit=(v:unknown)=>{
      if(record(v)){
        if(Number.isFinite(v.x)&&Number.isFinite(v.z))paths.push([[Number(v.x),Number(v.z)]]);
        else Object.values(v).forEach(visit);
      }else if(Array.isArray(v)){
        if(v.length>=2&&v.every(Number.isFinite))paths.push([[v[0],v[v.length-1]]]);
        else if(v.length&&v.every(x=>Array.isArray(x)&&x.length>=2&&x.every(Number.isFinite)))
          paths.push(v.map(x=>[x[0],x[x.length-1]]));
        else v.forEach(visit);
      }
    };
    if(item.present)visit(item.value);
    return paths;
  }
  const closed=(item:Cell)=>item.present&&record(item.value)&&'CoordG' in item.value;
  const paths=[collect(row.a),collect(row.b)],all=paths.flat(2);
  if(!all.length)return null;
  let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;
  for(const [i,j] of all){x=Math.min(x,i);r=Math.max(r,i);y=Math.min(y,j);b=Math.max(b,j)}
  const scale=Math.min(250/(r-x||1),90/(b-y||1));
  const coords=([i,j]:Point)=>[136+(i-x-(r-x)/2)*scale,54+(j-y-(b-y)/2)*scale];
  return <figure className="cm-overlay-shape"><svg viewBox="0 0 272 108" role="img" aria-label="原稿与新稿平面轮廓叠加">
    {paths.map((part,i)=><g key={i} stroke={i?'#9b82ec':'#21a990'} fill="none" strokeWidth="2" strokeDasharray={i?'4 2':undefined}>
      {part.map((points,k)=>points.length===1?<circle key={k} cx={coords(points[0])[0]} cy={coords(points[0])[1]} r={i?3:5}/>:
        <path key={k} d={'M'+points.map(p=>coords(p).join(',')).join(' L')+(closed(i?row.b:row.a)?' Z':'')}/>)}
    </g>)}
  </svg><figcaption>俯视 · A 实线 / B 虚线 · 高程见原值</figcaption></figure>;
}
function Photo({item}:{item:RelayPictureBindingItem}){
  const [url,set]=useState('');
  useEffect(()=>{
    if(!item.file||item.deleted||!/(\.png|\.webp|\.jpe?g|\.gif)$/i.test(item.originalName))return;
    const value=URL.createObjectURL(item.file);set(value);return ()=>URL.revokeObjectURL(value);
  },[item]);
  return <span>{url&&<img loading="lazy" src={url} alt={item.originalName}/>}{item.originalName}{item.deleted?' · 已删':''}</span>;
}
function Value({item}:{item:Cell|undefined}){
  if(item?.present){
    const v=item.value;
    if(typeof v==='string'&&v)return <span>{v}</span>;
    const expandable=(label:string)=><details><summary>{label} · 展开原值</summary><pre>{JSON.stringify(v,null,2)}</pre></details>;
    if(record(v)&&v.action&&v.ID){
      const label=[v.action,v.ID,v.Name].filter(Boolean).join(' · ');
      if(Array.isArray(v.photos)){
        const row=v.record;
        const path=record(row)?[row.Class,row.Kind,row.SKind??row.Skind,row.SKind2??row.Skind2,row.Type].filter(Boolean).join(' / '):'';
        return <>{label} · {v.photos.length} 张照片
          {path&&<p>{path}</p>}
          <details><summary>查看整项</summary><pre>{JSON.stringify(v,null,2)}</pre></details></>;
      }
      return expandable(label);
    }
    if(record(v)&&Array.isArray(v.CoordG)){
      const parts=v.CoordG;
      const holes=parts.reduce((n,p)=>n+(Array.isArray(p)?Math.max(0,p.length-1):0),0);
      return expandable(parts.length+' 个部件 · '+holes+' 个孔洞');
    }
    if(Array.isArray(v)&&v.every(p=>record(p)&&typeof p.name==='string'))return expandable(v.length+' 张照片');
  }
  const label=display(item);
  return label.length>120?<details><summary>{label.slice(0,84)}…</summary><pre>{label}</pre></details>:<span>{label}</span>;
}
function status(row:Change,s:Selections){
  const value=choice(row,s);
  if(!value)return '待确认';
  if(!s[row.id])return '建议 '+row.proposal;
  return value.side==='manual'?'已手填':'已选 '+value.side;
}
export function ReviewChoices({comparison,changes,selections,set,shared}:{comparison?:Comparison;shared?:string[];changes:Change[];selections:Selections;set:(next:Selections)=>void}){
  const [index,to]=useState(Math.max(0,changes.findIndex(row=>!row.proposal)));
  const [filter,only]=useState(false);
  const open=changes.filter(row=>!choice(row,selections)),current=changes[index]??changes[0];
  const pair=comparison?.pairs.find(p=>p.changes.includes(current));
  if(!current)return <p>与 A 相同，没有需要写入的新内容。</p>;
  const active=choice(current,selections);
  const decide=(choice?:Selection)=>set({...selections,[current.id]:choice});
  const same=shared??comparison?.pairs.flatMap(p=>p.same??[])??[];
  const name=(field:string)=>field==='Name'?'名称 · Name':field;
  const sample=[current.a,current.b].find(item=>item.present&&item.value!=null);
  const plain=sample?.present&&typeof sample.value==='string';
  const previous=()=>{
    const order=changes.slice(index+1).concat(changes.slice(0,index)).reverse();
    const target=(filter&&order.find(row=>open.includes(row)))||order[0];
    if(target)to(changes.indexOf(target));
  };
  const next=()=>{
    const order=changes.slice(index+1).concat(changes.slice(0,index));
    const target=order.find(row=>open.includes(row))??order[0];
    if(target)to(changes.indexOf(target));
  };
  let issue='';
  if(active)try{picked(current,selections)}catch(error){issue=errorText(error)}
  return <div className="cm-compare">
    <div>
      <div className="cm-import-line"><strong className="cm-receiver">A · 受体</strong> ← <strong className="cm-incoming">B · 发起方</strong></div>
      <div className="cm-import-counts">
        <span><b>{changes.filter(c=>!!c.proposal).length}</b>建议采用</span>
        <span><b>{same.length+(comparison?.unchanged??0)}</b>一致</span>
        <span><b>{open.length}</b>待确认</span>
      </div>
      {same.length>0&&<details><summary>共同改成相同值</summary>{same.map(s=><p key={s}>{s}</p>)}</details>}
      <div className="cm-import-line"><b>逐条确认</b>
        <button type="button" onClick={()=>only(!filter)} aria-pressed={filter}><Filter size={14}/>仅未决</button>
      </div>
      <div className="cm-review-items">{changes.map((item,i)=>filter&&!open.includes(item)?null:
        <button type="button" key={item.id} aria-current={i===index} onClick={()=>to(i)}>
          <span><small>{item.group}</small>{i+1}　{name(item.field)}</span><em>{status(item,selections)}</em>
        </button>)}</div>
    </div>
    <article>
      <div className="cm-import-line"><b>{name(current.field)}</b><small className={active?'':'cm-undecided'}>{status(current,selections)} · {index+1} / {changes.length}</small></div>
      <small>{current.group}</small>
      <p>{current.excludeOnly??current.note}</p>
      {current.impact&&<p>整项差异 · {current.impact}</p>}
      <div className="cm-compare-base">{current.base?<><small>共同底稿</small><Value item={current.base}/></>:<small>没有共同底稿，按双方原值比较</small>}</div>
      {current.kind==='geometry'&&<Shape row={current}/>}
      {current.outlines&&<Shape row={current.outlines}/>}
      <div className="cm-sides">{(['A','B'] as const).map(side=>{
        const target=side==='A'?pair?.before:pair?.after;
        return <section key={side} className="cm-decision" data-selected={active?.side===side}>
          <button type="button" disabled={side==='B'&&!!current.excludeOnly} onClick={()=>decide({side})} aria-pressed={active?.side===side}>
            {side==='A'?current.excludeOnly?'排除 B，保留 A':'保留 A':'采用 B'}{active?.side===side&&<Check size={16}/>}
          </button>
          <Value item={side==='A'?current.a:current.b}/>
          {target&&(current.excludeOnly||['classification','picture','object'].includes(current.kind))&&<>
            {target.pics.map(p=><Photo item={p} key={p.uid}/>)}
            {current.kind!=='picture'&&current.impact===undefined&&<details><summary>查看整项</summary><pre>{JSON.stringify(target.layer?.record??target.deletion,null,2)}</pre></details>}
          </>}
        </section>;
      })}</div>
      {current.manual&&<div className="cm-import-line">
        <button type="button" aria-pressed={active?.side==='manual'} onClick={()=>decide({side:'manual',text:sample?.present?JSON.stringify(sample.value):''})}>手填</button>
        {active?.side==='manual'&&<input aria-label={plain?'填写新值':'按原类型填写 JSON 值'} value={plain?JSON.parse(active.text):active.text}
          onChange={e=>decide({side:'manual',text:plain?JSON.stringify(e.target.value):e.target.value})}/>}
      </div>}
      {issue?<p role="alert">{issue}</p>:active&&<div className="cm-compare-base"><small>拟采用</small><Value item={picked(current,selections)}/></div>}
      <div className="cm-import-line"><small>{current.proposal?'建议 '+current.proposal:'需要确认'}</small>
        <button onClick={()=>decide()} type="button">撤回选择</button>
        <button onClick={previous} type="button"><ChevronLeft size={15}/>上一项</button>
        <button onClick={next} type="button">下一项<ChevronRight size={15}/></button>
      </div>
    </article>
  </div>;
}
