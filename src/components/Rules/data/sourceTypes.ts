export type SourceKey = 'pub' | 'dat' | 'formal';

export type RulePictureSourceDef = {
  source: SourceKey;
  worldField?: string;
  classField?: string;
  kindField?: string;
  idField?: string;
  publicPictureRoot?: string;
  repositoryPictureMode?: 'index_by_id';
  debugName?: string;
};

export type TradeImageSourceDef = {
  source: SourceKey;
  worldField?: string;
  classField?: string;
  kindField?: string;
  idField?: string;
  tradeKeyField?: string;
  publicPictureRoot?: string;
  debugName?: string;
};

export type RuleWorldDataset = {
  browseRef?:string;
  browseInvalid?:boolean;
  browseNotice?:string;
  unpublished?: import('./unpublishedWorld').UnpublishedWorldProof;
  /** Runtime outcome; stripped from persistent world payloads. */
  cachePersistence?: import('./worldRuleCache').WorldCacheWriteResult;
  cacheProof?: import('./worldCacheIntegrity').WorldCacheProof;
  worldId: string;
  remoteWorldId?:string;
  resourceGroupId?:string;
  mergeVersion: number | string;
  releaseId?: string;
  formalVersion?: number | string;
  publicationId?:string;
  publicationVersion?:number;
  bindingRevision?:number;
  contentSha256?:string;
  effectiveReaderProtocol?:string;
  sourceId?: string;
  transportId?: string;
  readerSchemaVersion?: string;
  sourceGeneration?: number;
  localRecovery?: {cachedAt: number; remoteConfirmed: false};
  loadedAt: number;
  features: Record<string, unknown>[];
};
