import type { LocalizedText } from './types';

export type RailwaySelectors = { lines: import('./classificationScope').ClassificationRange; platforms: import('./classificationScope').ClassificationRange; stationAreas: import('./classificationScope').ClassificationRange; stations: import('./classificationScope').ClassificationRange; turnouts?: import('./classificationScope').ClassificationRange; platformFootprints?: import('./classificationScope').ClassificationRange; displayLines?: import('./classificationScope').ClassificationRange };
export type RailwayRole = keyof RailwaySelectors;
export type RailwayModelV2 = {
  version: 'rail-v2';
  fields: {
    lines: {id:string;name:string;color:string};
    displayLines: {id:string;name:string;color:string};
    platformFootprints:{id:string;name:string;stationAreaId:string;color:string};
    platforms: {id:string;name:string;lines:string;lineId:string;enabled:string;stationAreaId:string};
    stationAreas: {id:string;name:string;displayLineId:string};
    stations: {id:string;name:string;platforms:string;platformId:string};
    turnouts: {id:string;name:string;lines:string;lineId:string;enabled:string;lineEnabled:string;ioMode:string;defaultLine:string;automatic:string;multiDirection:string;control:string};
  };
};
export type SharedRailwayRoles = { schemaVersion: 'cairnmap.railway-roles.v1'; selectors: RailwaySelectors; model?:{version:'legacy-v1'}|RailwayModelV2 };
export type RailParameters = { transferWalkSpeed: number; railRideSpeed: number; transferCostFactor: number; normalPlatformTransferCost: number };
export type NavigationSettings = {
  schemaVersion: 'cairnmap.navigation.v1';
  rail: { enabled: boolean; name: LocalizedText; parameters: RailParameters; selectors: RailwaySelectors };
  teleport: { enabled: boolean; name: LocalizedText; hubTableId: string; selectors: { teleportPoints: import('./classificationScope').ClassificationRange; warpPoints: import('./classificationScope').ClassificationRange } };
  road: { enabled: boolean; name: LocalizedText; travelModesTableId: string; selectors: { roads: import('./classificationScope').ClassificationRange } };
  common: { elytraSpeed: number; walkSpeed: number };
};
