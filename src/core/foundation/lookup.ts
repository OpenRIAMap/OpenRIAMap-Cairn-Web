import type {ConfigPackageV3, FieldDefinition, FieldDefinitionRef, OptionTable, PrefillAudit, SelectOption} from './types';

export type OptionsOwner = { options?: SelectOption[]; optionTable?:OptionTable; optionsFieldRef?:FieldDefinitionRef; optionsTableId?: string; optionValueType?: FieldDefinition['optionValueType'];prefillAudit?:PrefillAudit };

// Field inheritance is supplied by the caller. Plain lookup tables need no runtime.
export function effectiveOptionTable(config:Pick<ConfigPackageV3,'lookupTables'>,owner:OptionsOwner, resolveField?:(ref:FieldDefinitionRef)=>FieldDefinition|undefined):OptionTable {
  if(owner.optionsFieldRef){
    if(!resolveField)return {valueType:owner.optionValueType??'string',rows:[]};
    const field=resolveField(owner.optionsFieldRef);
    return field?effectiveOptionTable(config,{...field,optionsFieldRef:undefined}):{valueType:owner.optionValueType??'string',rows:[]};
  }
  const table=owner.optionsTableId?config.lookupTables?.find(table=>table.id===owner.optionsTableId):undefined;
  if(owner.optionsTableId)return {valueType:table?.valueType??owner.optionValueType??'string',rows:table?.rows??[]};
  return owner.optionTable??{valueType:owner.optionValueType??'string',rows:owner.options??[]};
}
