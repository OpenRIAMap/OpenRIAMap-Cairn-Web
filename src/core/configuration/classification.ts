import type {CategoryNode, ClassificationPath, ConfigPackageV3, FieldDefinition, FieldScope, InheritanceControls} from '../foundation/types';
import {effectiveOptionTable} from '../foundation/lookup';

export function classificationPathKey(path: ClassificationPath): string {
  return [path.class, path.kind, path.skind, path.skind2].filter((value): value is string => Boolean(value)).join('/');
}

export function fieldScope(field: Pick<FieldDefinition, 'key' | 'scope'>): FieldScope {
  if (field.scope) return field.scope;
  if (field.key === 'tags' || field.key.startsWith('tags.')) return 'tags';
  if (field.key === 'extensions' || field.key.startsWith('extensions.')) return 'extensions';
  return 'root';
}

/** Field keys are persisted as full data paths. This avoids the former loss of
 * `tags.foo` / `extensions.foo` during semantic migration. */
export function fieldPath(field: Pick<FieldDefinition, 'key'>): string { return field.key; }

export function fieldShortKey(field: Pick<FieldDefinition, 'key' | 'scope'>): string {
  const scope = fieldScope(field);
  return scope === 'root' ? field.key : field.key.replace(new RegExp(`^${scope}\\.`), '');
}

export function readRecordPath(record: Record<string, unknown>, path: string): unknown {
  if (Object.prototype.hasOwnProperty.call(record, path)) return record[path];
  return path.split('.').reduce<unknown>((current, part) => (
    current && typeof current === 'object' && Object.prototype.hasOwnProperty.call(current,part) ? (current as Record<string, unknown>)[part] : undefined
  ), record);
}

export function pathDepth(path: ClassificationPath): number {
  return [path.class, path.kind, path.skind, path.skind2].filter(Boolean).length;
}

export function isContinuousPath(path: ClassificationPath): boolean {
  return Boolean(path.class) && (!path.skind || Boolean(path.kind)) && (!path.skind2 || Boolean(path.skind));
}

/** `node` is an inherited prefix of `path`. */
export function nodeMatchesPath(node: CategoryNode, path: ClassificationPath): boolean {
  return Object.entries(node.path).every(([key, value]) => !value || path[key as keyof ClassificationPath] === value);
}

export function pathMatchesScope(candidate: ClassificationPath, scope: ClassificationPath): boolean {
  return Object.entries(scope).every(([key, value]) => !value || candidate[key as keyof ClassificationPath] === value);
}

export function parentClassificationPath(path: ClassificationPath): ClassificationPath | undefined {
  if (path.skind2) return { class: path.class, kind: path.kind, skind: path.skind };
  if (path.skind) return { class: path.class, kind: path.kind };
  if (path.kind) return { class: path.class };
  return undefined;
}

export function inheritanceControls(node: CategoryNode): InheritanceControls {
  if (node.inheritDown) return node.inheritDown;
  return {
    fields: node.policies?.fields !== 'localOnly',
    display: node.policies?.display !== 'localOnly',
    card: node.policies?.card !== 'localOnly',
  };
}

export function inheritFields(config: ConfigPackageV3, ancestors: CategoryNode[],
  effectiveOptionsOwner: (c: ConfigPackageV3, field: FieldDefinition) => FieldDefinition): FieldDefinition[] {
  const values = new Map<string, FieldDefinition>();
  let inherited = true;
  for (const [index, node] of ancestors.entries()) {
    if (index > 0 && !inherited) {
      if(config.contractRevision>=18)values.clear();else if(config.contractRevision>=10){for(const [key,field] of values)if(field.inheritance!=='sealed')values.delete(key);}
      else values.clear();
    }
    if(index>0&&config.contractRevision>=10&&inherited)for(const [key,field] of values)if(field.inheritance!=='localOnly')values.set(key,{...field,inheritance:'sealed'});
    if(index>0&&config.contractRevision>=9&&node.receiveFromParent?.fields===false){if(config.contractRevision>=18)values.clear();else for(const [key,field] of values)if(field.inheritance!=='sealed')values.delete(key);}
    if (index > 0) for (const [key,field] of values) if (field.inheritance === 'localOnly') values.delete(key);
    for (const field of node.fields) {
      const key = field.overrideOf || field.key;
      if (values.get(key)?.inheritance === 'sealed') continue;
      values.set(key, effectiveOptionsOwner(config, { ...field, key, ...(field.optionSource ? { options: config.registries.optionSets?.find(set => set.id === field.optionSource?.registryKey)?.options ?? field.options } : {}) }));
    }
    inherited = inheritanceControls(node).fields;
  }
  const result = [...values.values()];
  return result;
}

/** Same inheritance rules without Web caches. Option references never cause unbounded recursion. */
export function fieldsAt(config: ConfigPackageV3, path: ClassificationPath): FieldDefinition[] {
  const declarations = (at: ClassificationPath) => inheritFields(config, config.nodes
    .filter(n => nodeMatchesPath(n, at)).sort((a,b) => pathDepth(a.path)-pathDepth(b.path)), (_,field) => field);
  return declarations(path).map(field => {
    if (!("optionsFieldRef" in field) && !field.optionsTableId && !field.optionTable) return field;
    const table = effectiveOptionTable(config,field, ref => {
      const node = config.nodes.find(n => n.nodeId === ref.nodeId);
      const hits = node && declarations(node.path).filter(f => f.fieldId === ref.fieldId);
      return hits?.length === 1 ? hits[0] : undefined;
    });
    return {...field,options:table.rows.map(({value,label}) => ({value,label})),optionValueType:table.valueType};
  });
}

/** Display/Card resolve independently and only propagate through their own switch. */
export function inheritedValue<T>(config: ConfigPackageV3, ancestors: CategoryNode[], branch: 'display' | 'card', read: (node: CategoryNode) => T | undefined): T | undefined {
  let result: T | undefined;
  let inherited = true;
  for (const [index, node] of ancestors.entries()) {
    if (index > 0 && (!inherited || config.contractRevision>=9&&node.receiveFromParent?.[branch]===false)) result = undefined;
    const candidate = read(node);
    if (candidate !== undefined) result = candidate;
    inherited = inheritanceControls(node)[branch];
  }
  return result;
}
