import type {RoadGraphCache} from '@/core/project/roadNetwork';
import type {Coordinate} from '@/types';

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
  for(const segment of graph.segIndex){const source=byId.get(segment.edgeRef.roadId);if(!source)continue;
    for(const node of [segment.n1,segment.n2]){const set=atNode.get(node)??new Set<string>();set.add(source.uid);atNode.set(node,set);}
  }
  for(const ids of atNode.values()){const first=new Map<string,string>();for(const id of ids){const key=keys.get(id)!;if(first.has(key))join(first.get(key)!,id);else first.set(key,id);}}
  const byUid=new Map(sources.map(s=>[s.uid,s])),groups=new Map<string,RoadDisplayGroup>();
  for(const segment of graph.segIndex){const source=byId.get(segment.edgeRef.roadId);if(!source)continue;
    const key=`${segment.level}:${find(source.uid)}`;
    const group=groups.get(key)??{id:key,level:segment.level,pane:source.pane,style:source.style,sources:[],segments:[]};
    if(!group.sources.includes(source))group.sources.push(source);
    group.segments.push({a:segment.a,b:segment.b,n1:segment.n1,n2:segment.n2,uid:source.uid});groups.set(key,group);
  }
  const groupForUid=new Map<string,RoadDisplayGroup>();for(const g of groups.values())for(const source of g.sources)groupForUid.set(source.uid,g);
  const joints:RoadDisplayJoint[]=[];
  for(const [node,ids]of atNode){const groupsAt=[...new Set([...ids].map(id=>groupForUid.get(id)).filter((g):g is RoadDisplayGroup=>Boolean(g)))],point=graph.nodes.get(node);if(!point)continue;
    for(let a=0;a<groupsAt.length;a++)for(let b=a+1;b<groupsAt.length;b++)joints.push({first:groupsAt[a].id,second:groupsAt[b].id,a:point,b:point});
  }
  for(const connector of graph.connectors){
    const first=[...(atNode.get(connector.n1)??[])],second=[...(atNode.get(connector.n2)??[])];
    if(!first.length||!second.length)continue;
    for(const a of first)for(const b of second){if(a===b)continue;const ga=groupForUid.get(a),gb=groupForUid.get(b);if(!ga||!gb)continue;
      joints.push({first:ga.id,second:gb.id,a:connector.a,b:connector.b});
    }
    const participants=[...new Set([...first,...second])].map(id=>groupForUid.get(id)).filter((g):g is RoadDisplayGroup=>Boolean(g)).sort((a,b)=>b.level-a.level);
    const winner=participants[0];if(winner&&Math.hypot(connector.a.x-connector.b.x,connector.a.z-connector.b.z)>1e-8){
      const source=winner.sources.find(source=>byUid.has(source.uid))!;
      winner.segments.push({a:connector.a,b:connector.b,n1:connector.n1,n2:connector.n2,uid:source.uid});
    }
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
