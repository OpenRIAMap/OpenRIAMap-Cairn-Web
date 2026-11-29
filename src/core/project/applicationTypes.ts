import type { CairnMapRuleButtonItem } from './environmentTypes';
import type { NavigationSettings, RailParameters, SharedRailwayRoles } from './navigationTypes';
export type ApplicationLabel={zh:string;en:string};
export type ApplicationProjection={id:'dynmap-flat';worldToMap:number[];mapToWorld:number[];mapzoomin:number;mapzoomout:number;tileSize:128;tilescale:number};
export type ApplicationTiles={baseUrl:string;filteredBaseUrl:string;prefix:string;imageFormat:'jpg'|'png'|'webp';extraZoomLevels:number;minNativeZoom:number;maxNativeZoom:number;attribution:string;maxRetries:number;retryDelay:number};
export type ApplicationWorld={
  id:string;prefix:string;numericCode:number;label:ApplicationLabel;enabled:boolean;default:boolean;
  center:{x:number;y:number;z:number};mapLink:string;remoteWorldId?:string;
  /** Import-only legacy settings. New worlds obtain resources from their group. */
  dataSourceId?:string;projection?:ApplicationProjection;tiles?:ApplicationTiles;
  projectionOverride?:ApplicationProjection;
};
export type ResolvedApplicationWorld=ApplicationWorld&{dataSourceId:string;projection:ApplicationProjection;tiles:ApplicationTiles};
export type ApplicationButton=Omit<CairnMapRuleButtonItem,'label'>&{names:ApplicationLabel;size:28|36|44;group:string};
export type ApplicationButtons={storageKey:string;legacyStorageKeys:string[];maxActive:number;fallback:string[];byWorld:Record<string,string[]>;items:ApplicationButton[]};
export type ApplicationSourceSettings={
  storageKey:string;defaultSourceId:string;selectionMode:'fixed'|'user-select'|'user-select-on-failure';retryOnFailure:boolean;
  items:Array<{id:string;label:ApplicationLabel;enabled:boolean;selectable:boolean;readerKind:'formal-release-v2';readerSchemaVersion:'openriamap.formal-release-reader.v2';rootUrl:string;mediaRootUrl:string;transport:'direct'|'github-raw-compatible'}>;
  github:{sourceIds:string[];owner:string;repo:string;branch:string};
  linkModes:{storageKey:string;legacyStorageKeys:string[];items:Array<{id:string;label:ApplicationLabel;baseUrl:string;default:boolean}>};
};
export type ApplicationAttribution={name:string;url?:string;legacyText?:string};
export type ApplicationTileProfile={
  baseUrlTemplate:string;filteredAccess:'direct'|'registered-proxy';proxyId?:string;legacyFilteredTemplate?:string;
  prefix?:string;imageFormat?:'jpg'|'png'|'webp';extraZoomLevels?:number;minNativeZoom?:number;maxNativeZoom?:number;
  attribution:ApplicationAttribution;maxRetries?:number;retryDelay?:number;
};
export type ApplicationResourceGroup={id:string;label:ApplicationLabel;enabled:boolean;sources:ApplicationSourceSettings;dataPathTemplate:string;mediaPathTemplate:string;tiles:ApplicationTileProfile};
export type ApplicationWorldGroups={kind:'world-groups';defaultGroupId:string;sharedInterfaceGroupId?:string;groups:ApplicationResourceGroup[];bindings:Record<string,string>};
export type ApplicationSources=ApplicationSourceSettings|ApplicationWorldGroups;
export type ApplicationModuleId='mapping'|'measurement'|'navigation'|'search'|'review'|'players'|'settings'|'publicReleases';
export type ApplicationModules={items:Array<{id:ApplicationModuleId;enabled:boolean;load:'eager'|'lazy'|'preload';exclusiveWith:ApplicationModuleId[]}>;players:{endpoint:string;directEndpoint:string;mode:'proxy'|'direct';pollIntervalMs:number;requestTimeoutMs:number}};
export type ApplicationReview={enabled:boolean;provider:'github-cookie';protocol:'openriamap-review-v1';auth:{start:string;session:string;logout:string};control:string;workflow:string;publicReleases:string;releaseHistory?:string;auditQuery?:string;auditCoverage?:string;auditDetail?:string;serverReferences:{oauthClientId:string;oauthRedirectUri:string;sessionSigning:string;controlApiBase:string;brokerSecret:string}};
export type ApplicationPreferences={roadContinuousRendering?:boolean;auditCalculationDefaults?:{featuresCreated:string;optionalAdded:string;requiredEdited:string;optionalEdited:string};language:'zh'|'en';search:{homepageLimit:number;navigationLimit:number;debounceMs:number};navigation?:RailParameters;railwayRoles?:SharedRailwayRoles;map:{logicalInitialZoom:number;leafletOffset:number;scrollWheelZoom:boolean;doubleClickZoom:boolean;dragging:boolean};toolbar:{position:'left'|'right';compact:boolean};pictureControls?:{allowUpload:boolean;allowExternalLink:boolean}};
export type ApplicationSettings={titles?:{mapTitle:string;tabTitle:string};schemaVersion:'cairnmap.application.v1';worlds:ApplicationWorld[];buttons:ApplicationButtons;sources:ApplicationSources;modules:ApplicationModules;review:ApplicationReview;preferences:ApplicationPreferences;navigation?:NavigationSettings;workflowAvailability?:Record<string,string[]>;announcements?:{items:import('../../configStudio/richText').Announcement[]};about?:import('../../configStudio/richText').RichTextDocument;externalLayers?:import('../../configStudio/types').ExternalRenderLayers};
export type ResolvedApplicationSettings=Omit<ApplicationSettings,'sources'|'worlds'>&{sources:ApplicationSourceSettings;worlds:ResolvedApplicationWorld[]};
export type ApplicationSection=Exclude<keyof ApplicationSettings,'schemaVersion'>;
