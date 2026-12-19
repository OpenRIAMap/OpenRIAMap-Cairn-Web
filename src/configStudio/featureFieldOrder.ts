import {recordCategory} from './multipartPolicy';
import {resolveEffectiveFields} from './runtime';
import type {ConfigPackageV3} from './types';

const header = ['OID', 'ID', 'Name', 'World', 'Type', 'Class', 'Kind', 'SKind', 'Skind', 'SKind2', 'Skind2'];
const metadata = ['tags', 'extensions', 'CreateBy', 'Creator', 'CreateTime', 'ModifityBy', 'ModifyBy', 'EditBy', 'ModifityTime', 'ModifyTime', 'EditTime'];
export const featureGeometryFields = ['CoordP', 'CoordL', 'CoordG', 'coordinate', 'coordinates', 'Linepoints', 'Conpoints', 'Flrpoints', 'PLpoints', 'Pointpoints', 'plpoints', 'points'];
const reserved = new Set([...header, ...metadata, ...featureGeometryFields]);

/** Orders the feature itself. Values, including arrays and geometry, retain their original representation. */
export function orderFeatureFields<T>(value:T, configuration?:ConfigPackageV3, origin?:Record<string, unknown>):T {
  if(!value||typeof value!=='object'||Array.isArray(value))return value;
  const record=value as Record<string, unknown>;
  const configured = configuration ? resolveEffectiveFields(configuration, recordCategory(origin??record))
    .map(field => field.key.split('.')[0]).filter(key => !reserved.has(key)) : [];
  const custom = Object.keys(record).filter(key => !reserved.has(key)).sort();
  const keys = new Set([...header, ...configured, ...custom, ...metadata, ...featureGeometryFields]);
  return Object.fromEntries([...keys].filter(key => Object.prototype.hasOwnProperty.call(record, key))
    .map(key => [key, record[key]])) as T;
}
