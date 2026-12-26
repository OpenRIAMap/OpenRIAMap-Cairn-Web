import type {ClassificationPath} from '../foundation/types';
import {matchesClassificationRange,type ClassificationRange} from '../foundation/classificationScope';

export function pathsMatch(paths: ClassificationRange, path: ClassificationPath): boolean { return matchesClassificationRange(paths,path); }
export function rawClassification(value: Record<string, unknown>): ClassificationPath {
  return { class: String(value.Class ?? value.class ?? '').trim(), kind: value.Kind as string | undefined, skind: (value.SKind ?? value.Skind) as string | undefined, skind2: (value.SKind2 ?? value.Skind2) as string | undefined };
}
export function matchesRaw(paths: ClassificationRange, value: Record<string, unknown>): boolean { return pathsMatch(paths, rawClassification(value)); }
