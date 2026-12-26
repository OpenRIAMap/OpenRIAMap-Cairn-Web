import {scopeRows, type ClassificationScope, type ClassificationRange} from '../core/foundation/classificationScope';
export * from '../core/foundation/classificationScope';
export function toSignedScope(value: ClassificationRange): ClassificationScope {return {rows: structuredClone(scopeRows(value))};}
