/** An identity descriptor is never an activation receipt. No executable objects cross this boundary. */
type MaterialRef = {ref:string; sha256:string; byteLength:number; mediaType:string};
export type ContextBinding = {
  format:'context.binding/1';
  contextRef:string;
  projectId:string;
  environmentId:string;
  configRef:string;
  revision:number;
  contractRevision:number;
  configSha256:string;
  effectiveSha256:string;
  implementationSetRef:string;
  implementations:{key:string; implementationId:string; implementationVersion:string}[];
  scope:string[];
  reportRef:string;
  generation:number;
  worldId?:string;
  dimensionId?:string;
  coordinates?:{
    unit:string;
    axes:['x','z'] | ['x','y','z'];
    source:string;
    transformVersion:string;
    applied:string[];
    dimensionId?:string;
  };
  snapshotRef?:string;
  worldVersion?:number;
  manifestSha256?:string;
  overlays?:MaterialRef[];
  resources?:MaterialRef[];
};
