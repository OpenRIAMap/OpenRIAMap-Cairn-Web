import type {Coordinate,NavigationContext} from '../../../src/core/navigation/parameters';
import type {RailSearchMode} from '../../../src/core/navigation/rail';
import type {TurnoutOperation} from '../../../src/core/navigation/railTurnouts';
import type {ViewHandle} from '../data/view';

export type Mode='rail'|'road'|'teleport';
export type Roles=NavigationContext['settings'];
export type NetworkRoles<M extends Mode>=Roles[M]['selectors'];
export interface ReturnPoint {id:string; worldId:string; name:string; coord:Coordinate}
export interface Parameters extends NavigationContext {
  /** Explicit return points for hosts without a project lookup table. */
  returns?:readonly ReturnPoint[];
  allowManualTurnouts?:boolean;
}
export type View=Pick<ViewHandle,'identity'|'key'|'coverage'|'closed'|'query'>;
export interface Capabilities {
  elytra?:boolean;
  auxiliaryRoad?:boolean;
  estimates?:boolean;
}
export interface Query {
  mode:Mode;
  worldId:string;
  start:Coordinate|{buildingId:string};
  end:Coordinate|{buildingId:string};
  estimates?:boolean;
  useElytra?:boolean;
  auxiliaryRoad?:boolean;
  connect?:boolean;
  preference?:RailSearchMode;
  travelMode?:string;
  startLevel?:number;
  endLevel?:number;
  returnPointId?:string;
  signal?:{readonly aborted:boolean;yieldTask?:()=>Promise<void>};
}
export interface Network<M extends Mode=Mode> {
  readonly mode:M;
  readonly worldId:string;
  readonly viewRef:string;
  readonly networkRef:string;
}
export interface Segment {
  action:'board'|'alight'|'ride'|'walk'|'switch'|'wait'|'road'|'teleport'|'personal_return'|'access';
  via:'rail'|'road'|'teleport'|'roadWalk'|'estimatedWalk'|'estimatedElytra';
  estimated:boolean;
  featureId?:string;
  from?:string;
  to?:string;
  transferType?:string;
  turn?:TurnoutOperation;
  travelMode?:string;
  level?:number;
  distance:number;
  seconds:number;
  costSeconds:number;
  geometry:Coordinate[];
}
export interface Itinerary {
  routeRef:string;
  mode:Mode;
  worldId:string;
  viewRef:string;
  networkRef:string;
  segments:Segment[];
  totalDistance:number;
  physicalSeconds:number;
  cost:number;
  ranking:RailSearchMode|'roadScore';
  transfers:number;
  estimated:boolean;
  usedHub?:string;
}
export interface Reasons {
  routeRef:string;
  viewRef:string;
  mode:Mode;
  codes:string[];
  ranking:Itinerary['ranking'];
  cost:number;
  physicalSeconds:number;
}
export const operations=['navigation.plan','navigation.explain',
  ...(['Rail','Road','Teleport'] as const).flatMap(n=>['build','route'].map(op=>'navigation.'+n.toLowerCase()+'.'+op+n))];
