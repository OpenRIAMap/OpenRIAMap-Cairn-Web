export type CairnMapRuleButtonTone = import('../../../src/core/foundation/buttonVisualCatalog').ButtonTone;

export type CairnMapRuleButtonCriteria = {
  scope?: import('../../../src/core/foundation/classificationScope').ClassificationScope;
  paths?: Array<{class:string;kind?:string;skind?:string;skind2?:string}>;
  classCode?: string[];
  kind?: string[];
  skind?: string[];
  skind2?: string[];
};

export type CairnMapRuleButtonLinkedButton = {
  targetId: string;
  mode: 'enableWhenThisEnabled' | 'disableWhenThisEnabled' | 'mirrorThisState';
};

export type CairnMapRuleButtonBehavior = {
  exclusiveWith?: string[];
  exclusiveGroup?: string | null;
  linkedButtons?: CairnMapRuleButtonLinkedButton[];
  disableWhenEnabled?: string[];
  enableWhenEnabled?: string[];
  persistState?: boolean;
};

export type CairnMapRuleButtonItem = {
  id: string;
  label: string;
  tone: CairnMapRuleButtonTone;
  iconKey: string;
  defaultEnabled?: boolean;
  criteria: CairnMapRuleButtonCriteria;
  behavior?: CairnMapRuleButtonBehavior;
};
