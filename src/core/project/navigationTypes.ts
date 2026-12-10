import type { LocalizedText } from '../../configStudio/types';

export type RailwaySelectors = { lines: import('../../configStudio/classificationScope').ClassificationRange; platforms: import('../../configStudio/classificationScope').ClassificationRange; stationAreas: import('../../configStudio/classificationScope').ClassificationRange; stations: import('../../configStudio/classificationScope').ClassificationRange; turnouts?: import('../../configStudio/classificationScope').ClassificationRange; platformFootprints?: import('../../configStudio/classificationScope').ClassificationRange; displayLines?: import('../../configStudio/classificationScope').ClassificationRange };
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
  teleport: { enabled: boolean; name: LocalizedText; hubTableId: string; selectors: { teleportPoints: import('../../configStudio/classificationScope').ClassificationRange; warpPoints: import('../../configStudio/classificationScope').ClassificationRange } };
  road: { enabled: boolean; name: LocalizedText; travelModesTableId: string; selectors: { roads: import('../../configStudio/classificationScope').ClassificationRange } };
  common: { elytraSpeed: number; walkSpeed: number };
};
