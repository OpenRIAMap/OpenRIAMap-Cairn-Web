import {scopeRows, type ClassificationScope, type ClassificationRange} from '#cairn/foundation';
export {
  classificationContains, scopeRows, matchesClassificationRange, resolveClassificationScope,
  classificationScopeProblems, type ClassificationScopeRow, type ClassificationScope,
  type ClassificationRange,
} from '#cairn/foundation';
export function toSignedScope(value: ClassificationRange): ClassificationScope {return {rows: structuredClone(scopeRows(value))};}
