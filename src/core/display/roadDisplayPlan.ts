type Coordinate = {x:number; y:number; z:number};
type Segment = {a:Coordinate; b:Coordinate; n1:string; n2:string; level:number};
export type RoadGraphCache = {
  nodes:ReadonlyMap<string,{x:number;z:number}>;
  segIndex:ReadonlyArray<Segment & {edgeRef:{roadId:string}}>;
  connectors:ReadonlyArray<{n1:string;n2:string}>;
  displaySegments?:ReadonlyArray<Segment & {roadId:string}>;
};

export type RoadStroke={color:string;weight:number;opacity:number;lineCap:'butt'|'round'|'square';lineJoin:'round'|'bevel'|'miter';dash:number[];dashOffset:number;halo?:{color:string;widthPx:number;cutout?:boolean}};
export type RoadDisplaySource={uid:string;id:string;pane:string;style:RoadStroke};
export type RoadDisplaySegment={a:Coordinate;b:Coordinate;n1:string;n2:string;uid:string};
export type RoadDisplayGroup={id:string;level:number;pane:string;style:RoadStroke;sources:RoadDisplaySource[];segments:RoadDisplaySegment[]};
export type RoadDisplayJoint={first:string;second:string;a:Coordinate;b:Coordinate};
export type RoadDisplayPlan={groups:RoadDisplayGroup[];joints:RoadDisplayJoint[]};

/** Display groups retain source identity. Only actual base-graph nodes join roads. */
export function roadDisplayPlan(graph:RoadGraphCache,sources:RoadDisplaySource[]):RoadDisplayPlan{
  const byId=new Map(sources.map(source=>[source.id,source])),parent=new Map(sources.map(s=>[s.uid,s.uid]));
  const find=(id:string):string=>{const p=parent.get(id)!;if(p!==id)parent.set(id,find(p));return parent.get(id)!;};
  const join=(a:string,b:string)=>{const x=find(a),y=find(b);if(x!==y)parent.set(y,x);};
  const keys=new Map(sources.map(s=>[s.uid,JSON.stringify([s.pane,s.style])]));
  const atNode=new Map<string,Set<string>>();
  const levelAtNode=new Map<string,number>();
  for(const segment of graph.segIndex){const source=byId.get(segment.edgeRef.roadId);if(!source)continue;
    for(const node of [segment.n1,segment.n2]){const set=atNode.get(node)??new Set<string>();set.add(source.uid);atNode.set(node,set);levelAtNode.set(node,segment.level);}
  }
  for(const ids of atNode.values()){const first=new Map<string,string>();for(const id of ids){const key=keys.get(id)!;if(first.has(key))join(first.get(key)!,id);else first.set(key,id);}}
  // Road-specific ports may share a position without permission to connect.
  // Only graph-authorized transfers join equal-style, same-level groups.
  for(const c of graph.connectors)for(const a of atNode.get(c.n1)??[])for(const b of atNode.get(c.n2)??[]){
    if(levelAtNode.get(c.n1)===levelAtNode.get(c.n2)&&keys.get(a)===keys.get(b))join(a,b);
  }
  const groups=new Map<string,RoadDisplayGroup>();
  const geometry=graph.displaySegments??graph.segIndex.map(s=>({...s,roadId:s.edgeRef.roadId}));
  // A graph node can contain several genuine bends. Display vertex identity also
  // includes its exact position, so node clustering cannot collapse those bends.
  const vertex=(node:string,p:Coordinate)=>`${node}@${p.x},${p.z}`;
  const contacts=new Map<string,Map<string,{point:Coordinate;vertex:string}>>();
  for(const segment of geometry){const source=byId.get(segment.roadId);if(!source)continue;
    const key=`${segment.level}:${find(source.uid)}`;
    const group=groups.get(key)??{id:key,level:segment.level,pane:source.pane,style:source.style,sources:[],segments:[]};
    if(!group.sources.includes(source))group.sources.push(source);
    group.segments.push({a:segment.a,b:segment.b,n1:vertex(segment.n1,segment.a),n2:vertex(segment.n2,segment.b),uid:source.uid});groups.set(key,group);
    for(const [node,point]of [[segment.n1,segment.a],[segment.n2,segment.b]] as const){
      const center=graph.nodes.get(node);if(!center)continue;
      const entries=contacts.get(node)??new Map<string,{point:Coordinate;vertex:string}>(),old=entries.get(source.uid);
      const distance=(p:Coordinate)=>Math.hypot(p.x-center.x,p.z-center.z);
      if(!old||distance(point)<distance(old.point))entries.set(source.uid,{point,vertex:vertex(node,point)});
      contacts.set(node,entries);
    }
  }
  const groupForUid=new Map<string,RoadDisplayGroup>();for(const g of groups.values())for(const source of g.sources)groupForUid.set(source.uid,g);
  const joints:RoadDisplayJoint[]=[];
  // Only nodes incident to real navigation edges may connect separate records.
  // Short original segments still draw when navigation has de-duplicated them.
  for(const [node,ids]of atNode){
    const incident=[...ids].map(uid=>({uid,group:groupForUid.get(uid),contact:contacts.get(node)?.get(uid)})).filter(item=>item.group&&item.contact);
    if(incident.length<2)continue;
    const anchor=incident[0].contact!;
    for(const item of incident){const contact=item.contact!;if(contact.vertex!==anchor.vertex)item.group!.segments.push({a:anchor.point,b:contact.point,n1:anchor.vertex,n2:contact.vertex,uid:item.uid});}
    for(let a=0;a<incident.length;a++)for(let b=a+1;b<incident.length;b++){
      const first=incident[a],second=incident[b];if(first.group===second.group)continue;
      joints.push({first:first.group!.id,second:second.group!.id,a:first.contact!.point,b:second.contact!.point});
    }
  }
  for(const connector of graph.connectors){
    const first=[...(atNode.get(connector.n1)??[])],second=[...(atNode.get(connector.n2)??[])];
    if(!first.length||!second.length)continue;
    const participants:Array<{group:RoadDisplayGroup;uid:string;a:Coordinate;b:Coordinate;n1:string;n2:string}>=[];
    for(const a of first)for(const b of second){if(a===b)continue;
      const ga=groupForUid.get(a),gb=groupForUid.get(b),ca=contacts.get(connector.n1)?.get(a),cb=contacts.get(connector.n2)?.get(b);
      if(!ga||!gb||!ca||!cb)continue;
      joints.push({first:ga.id,second:gb.id,a:ca.point,b:cb.point});
      const winner=ga.level>=gb.level?ga:gb;
      participants.push({group:winner,uid:winner===ga?a:b,a:ca.point,b:cb.point,n1:ca.vertex,n2:cb.vertex});
    }
    participants.sort((a,b)=>b.group.level-a.group.level);
    const winner=participants[0];if(winner&&winner.n1!==winner.n2)winner.group.segments.push(winner);
  }
  return {groups:[...groups.values()],joints};
}

/** Degree-two chains keep dash phase across source-record boundaries. */
export function roadDisplayChains(segments:RoadDisplaySegment[]):RoadDisplaySegment[][]{
  const at=new Map<string,number[]>();segments.forEach((s,i)=>{for(const n of [s.n1,s.n2]){const list=at.get(n)??[];list.push(i);at.set(n,list);}});
  const used=new Set<number>(),chains:RoadDisplaySegment[][]=[];
  const walk=(index:number,node:string)=>{const chain:RoadDisplaySegment[]=[];let current=index,from=node;
    while(!used.has(current)){used.add(current);const s=segments[current],forward=s.n1===from;const next=forward?s:{...s,a:s.b,b:s.a,n1:s.n2,n2:s.n1};chain.push(next);from=next.n2;const options=at.get(from)??[];if(options.length!==2)break;const following=options.find(i=>!used.has(i));if(following===undefined)break;current=following;}
    if(chain.length)chains.push(chain);
  };
  segments.forEach((s,i)=>{if(!used.has(i)&&((at.get(s.n1)?.length??0)!==2||(at.get(s.n2)?.length??0)!==2))walk(i,(at.get(s.n1)?.length??0)!==2?s.n1:s.n2);});
  segments.forEach((s,i)=>{if(!used.has(i))walk(i,s.n1);});return chains;
}
