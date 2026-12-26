/** The UI owns form widgets. Only business regions contribute to invalidation. */
export type Regions<T>={
  packageCandidate?:{config:T}|null;draft?:T|null;tree?:{staged:T}|null;
  lookupDraft?:unknown;engineDraft?:unknown;generalDrafts?:object;
  workflowSession?:{draft?:unknown;creation?:unknown;availability?:unknown;tables?:unknown}|null;
  categoryCreation?:unknown;registryCreation?:unknown;
};
export function editRegions<T>(config:T,session?:Regions<T>){
  const workflow=session?.workflowSession;
  return {config:session?.packageCandidate?.config??config,draft:session?.draft??null,tree:session?.tree?.staged??null,
    lookup:session?.lookupDraft??null,engine:session?.engineDraft??null,general:session?.generalDrafts??{},
    workflow:workflow?.draft||workflow?.creation||workflow?.availability?
      {draft:workflow.draft,tables:workflow.tables,creation:workflow.creation,availability:workflow.availability}:null,
    categoryCreation:session?.categoryCreation??null,registryCreation:session?.registryCreation??null};
}
export function businessParts<T>(config:T,session?:Regions<T>):unknown[]{
  const {draft,tree,lookup,engine,general,workflow,categoryCreation,registryCreation,...rest}=editRegions(config,session);
  return [rest.config,draft,tree,lookup,engine,...Object.entries(general).sort(([a],[b])=>a.localeCompare(b)).flat(),
    workflow?.draft??null,workflow?.creation??null,workflow?.availability??null,...(workflow?[workflow.tables]:[]),categoryCreation,registryCreation];
}
export function createEditingClock(){
  let parts:unknown[]|undefined,version=0,flushed=-1;
  return {
    reset<T>(config:T,session?:Regions<T>){parts=businessParts(config,session);flushed=-1;version++;},
    changed<T>(config:T,session?:Regions<T>){
      const next=businessParts(config,session);
      const different=!!parts&&(parts.length!==next.length||!parts.every((x,i)=>x===next[i]));
      parts=next;version++;return different;
    },
    touch(){version++;},
    get version(){return version;},
    get dirty(){return version!==flushed;},
    acknowledge(v:number){flushed=v;}
  };
}
/** Every async frame is scoped. Obsolete callbacks and disposed projects cannot replace a newer preview. */
export function previewFrames<T extends {dispose():void}>(){
  let version=0,active:T|undefined;
  return {
    begin(){return ++version;},
    accepts:(v:number)=>v===version,
    replace(v:number,next?:T){
      if(version!==v){next?.dispose();return false;}
      const old=active;active=next;old?.dispose();return true;
    },
    cancel(){++version;},
    close(){++version;active?.dispose();active=undefined;}
  };
}
