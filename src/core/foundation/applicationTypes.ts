// RIA retains its exact reader, review protocol and required authentication bindings.
import type {ApplicationLabel} from '#cairn/foundation';
export type {
  ApplicationLabel, ApplicationProjection, ApplicationTiles, ApplicationWorld,
  ResolvedApplicationWorld, ApplicationButton, ApplicationButtons, ApplicationHost,
  ApplicationSourceSettings, ApplicationReview, ApplicationAttribution, ApplicationTileProfile,
  ApplicationResourceGroup, ApplicationWorldGroups, ApplicationSources, ApplicationModuleId,
  ApplicationModules, ApplicationPreferences, ApplicationSettings, ResolvedApplicationSettings,
  ApplicationSection,
} from '#cairn/foundation';

type RiaSources={
  storageKey:string;defaultSourceId:string;selectionMode:'fixed'|'user-select'|'user-select-on-failure';retryOnFailure:boolean;
  items:Array<{id:string;label:ApplicationLabel;enabled:boolean;selectable:boolean;readerKind:'formal-release-v2';readerSchemaVersion:'openriamap.formal-release-reader.v2';rootUrl:string;mediaRootUrl:string;transport:'direct'|'github-raw-compatible'}>;
  github:{sourceIds:string[];owner:string;repo:string;branch:string};
  linkModes:{storageKey:string;legacyStorageKeys:string[];items:Array<{id:string;label:ApplicationLabel;baseUrl:string;default:boolean}>};
};
type RiaReview={enabled:boolean;provider:'github-cookie';protocol:'openriamap-review-v1';auth:{start:string;session:string;logout:string};control:string;workflow:string;publicReleases:string;releaseHistory?:string;auditQuery?:string;auditCoverage?:string;auditDetail?:string;serverReferences:{oauthClientId:string;oauthRedirectUri:string;sessionSigning:string;controlApiBase:string;brokerSecret:string}};

declare module '../../../packages/core/foundation/application' {
  interface ApplicationHost {
    sourceSettings: RiaSources;
    reviewDescription: RiaReview;
    reviewSlot: {review: RiaReview};
  }
}
