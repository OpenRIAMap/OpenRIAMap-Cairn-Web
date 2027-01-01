import {HelpControl} from './SettingHelp';
import {useEffect,useMemo,useRef,useState} from 'react';
import {geometryTypeFromFeatureType, readMultipartGeometry} from '#cairn/data';
import type { ConfigPackageV3, MountedFeatureRecord, CategoryNode } from './types';
import { classificationPathKey } from './runtime';
import { ConfigDialog } from './ConfigDialog';

function geometryOf(record:MountedFeatureRecord) {
  const type = geometryTypeFromFeatureType(record.Type);
  const g = type && readMultipartGeometry(record,type).geometry;
  if (!g) return [];
  return g.type==='Point' ? g.parts.map(p=>[p]) : g.type==='LineString' ? g.parts : g.parts.flat();
}

// Isolate a single mounted record. Never rewrite its ID, world or geometry to fit a scenario.
export function mountedExample(record?:MountedFeatureRecord,node?:CategoryNode){
  if(!record?.Class||!record.World||!node||classificationPathKey(node.path)!==classificationPathKey({
    class:record.Class,kind:record.Kind,skind:record.SKind??record.Skind,skind2:record.SKind2??record.Skind2
  }))return;
  const parts=geometryOf(record);
  const origin=parts[0]?.[0];
  if(!origin)return;
  const extent=parts.reduce((bounds,part)=>part.reduce((b,p)=>({
    xmin:Math.min(b.xmin,p.x),xmax:Math.max(b.xmax,p.x),zmin:Math.min(b.zmin,p.z),zmax:Math.max(b.zmax,p.z)
  }),bounds),{xmin:origin.x,xmax:origin.x,zmin:origin.z,zmax:origin.z});
  return {world:record.World, label:record.Name||record.ID||node.nodeId,
    x:(extent.xmin+extent.xmax)/2,y:origin.y,z:(extent.zmin+extent.zmax)/2,
    fixture:{features:[structuredClone(record)]}};
}

// The source is the snapshot mounted by the map. The preview's synthetic scenario never enters this index.
export function MapSamples({records, config, selected, onPick, onClose, locked}: {
  records:MountedFeatureRecord[]; config:ConfigPackageV3; selected?:number;
  onPick:(index:number)=>void;onClose:()=>void;locked?:string;
}) {
  const worlds = useMemo(()=>Array.from(new Set(records.map(r=>r.World??''))),[records]);
  const [world, switchWorld] = useState(selected!==undefined ? records[selected]?.World??'' : worlds[0]??'');
  const [search, filter] = useState('');
  const [index, choose] = useState(selected);
  const [view, move] = useState({x:400,y:220,k:1});
  const drag = useRef<{x:number;y:number;cx:number;cy:number}>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const {items,project} = useMemo(()=>{
    const paths=new Set(config.nodes.map(n=>classificationPathKey(n.path)));
    const items=records.flatMap((r,i)=>{
      if((r.World??'')!==world||!r.Class||(locked && r.Class!==locked))return [];
      const path=classificationPathKey({class:r.Class,kind:r.Kind,skind:r.SKind??r.Skind,skind2:r.SKind2??r.Skind2});
      if(!paths.has(path))return [];
      const lines=geometryOf(r);
      return [{i,path,lines,label:[r.Name,r.ID].filter(Boolean).join(' · ')||path,type:r.Type}];
    });
    let x=Infinity,z=Infinity,u=-Infinity,v=-Infinity;
    for(const r of items)for(const part of r.lines)for(const p of part){
      x=Math.min(x,p.x);z=Math.min(z,p.z);u=Math.max(u,p.x);v=Math.max(v,p.z);
    }
    const k=Math.min(740/Math.max(1,u-x),380/Math.max(1,v-z));
    return {items,project:(p:{x:number;z:number})=>[400+(p.x-(x+u)/2)*k,220+(p.z-(z+v)/2)*k] as const};
  },[records,config,world,locked]);
  const visible = useMemo(()=>items.filter(r=>(r.label+' '+r.path).toLowerCase().includes(search.trim().toLowerCase())),[items,search]);
  const hit = visible.find(r=>r.i===index);
  useEffect(()=>{
    const c=canvas.current?.getContext('2d');if(!c)return;
    c.clearRect(0,0,1600,880);c.save();c.scale(2,2);
    for(const r of hit ? [...visible,hit] : visible){
      const selected=r.i===index;
      c.strokeStyle=selected?'#9c3f0b':'#40766f';c.lineWidth=selected?3:1.5;
      c.fillStyle=selected?'#eea449':'#58aa98';
      for(const line of r.lines){
        c.beginPath();
        for(const [i,p] of line.entries()){
          const [a,b]=project(p),x=(a-view.x)*view.k+400,y=(b-view.y)*view.k+220;
          if(line.length===1)c.arc(x,y,selected?6:3,0,2*Math.PI);
          else if(!i)c.moveTo(x,y);else c.lineTo(x,y);
        }
        if(r.type==='Polygon')c.closePath();
        if(line.length===1||r.type==='Polygon'){c.globalAlpha=selected?1:0.42;c.fill();c.globalAlpha=1}
        c.stroke();
      }
    }
    c.restore();
  },[visible,project,view,index,hit]);
  return <ConfigDialog open title="从地图选样" onClose={onClose} className="sd-picker">
    {!records.length ? <p>没有已载入的地图要素。从地图打开工作台可选用已载入世界的数据。也可返回后用顶部搜索选择分类。</p> :
    <>
      <div className="sd-flex"><HelpControl context="MapSamples" compact><select aria-label="选样世界" value={world} onChange={e=>{switchWorld(e.target.value);choose(undefined);move({x:400,y:220,k:1})}}>
        {worlds.map(w=><option key={w} value={w}>{w||'未指定世界'}</option>)}
      </select></HelpControl><HelpControl context="MapSamples" compact><input data-live-filter="true" aria-label="筛选地图要素" value={search} onChange={e=>filter(e.target.value)} placeholder="名称、编号或分类"/></HelpControl>
      <button type="button" aria-label="放大选样" onClick={()=>move({...view,k:Math.min(256,view.k*2)})}>＋</button>
      <button type="button" aria-label="缩小选样" onClick={()=>move({...view,k:Math.max(0.5,view.k/2)})}>−</button>
      <button type="button" onClick={()=>move({x:400,y:220,k:1})}>全图</button></div>
      <canvas ref={canvas} width={1600} height={880} aria-label="选样地图，拖动平移，点选几何顶点或使用下方列表"
        onPointerDown={e=>{drag.current={x:view.x,y:view.y,cx:e.clientX,cy:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)}}
        onPointerMove={e=>{
          const d=drag.current;
          if(!d||!e.currentTarget.hasPointerCapture(e.pointerId))return;
          const k=800/e.currentTarget.clientWidth/view.k;
          if(Math.hypot(e.clientX-d.cx,e.clientY-d.cy)>4)move({x:d.x-(e.clientX-d.cx)*k,y:d.y-(e.clientY-d.cy)*k,k:view.k});
        }}
        onPointerCancel={()=>{drag.current=undefined}}
        onPointerUp={e=>{
          const d=drag.current;drag.current=undefined;
          if(!d||Math.hypot(e.clientX-d.cx,e.clientY-d.cy)>4)return;
          const rect=e.currentTarget.getBoundingClientRect(),s=800/rect.width;
          const x=(e.clientX-rect.left)*s,y=(e.clientY-rect.top)*s;
          let best=14*s, found:number|undefined;
          for(const r of visible)for(const line of r.lines)for(const p of line){
            const [a,b]=project(p),delta=Math.hypot((a-view.x)*view.k+400-x,(b-view.y)*view.k+220-y);
            if(delta<best){best=delta;found=r.i}
          }
          choose(found);
        }}/>
      <div className="sd-options">
        {visible.map(r=><button key={r.i} type="button" aria-pressed={index===r.i} onClick={()=>{
          choose(r.i);const point=r.lines[0]?.[0];if(point){const [x,y]=project(point);move({...view,x,y})}
        }}><span>{r.label}</span><code>{r.path}</code></button>)}
        {!visible.length && <p>没有可定位的要素</p>}
      </div>
      <div className="sd-flex"><span>{hit?.label??'选中地图上的要素或下方条目'}</span>
        <button className="sd-primary" type="button" disabled={!hit} onClick={()=>hit&&onPick(hit.i)}>{hit?.lines.length?'带入分类与样本':'带入分类'}</button></div>
    </>}
  </ConfigDialog>;
}
