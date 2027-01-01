/** A world is selected within one project. Aliases are not business identifiers. */
export interface WorldIdentity {
  readonly id: string;
  readonly prefix: string;
  readonly numericCode: number;
  readonly label: Readonly<Record<string, string>>;
  readonly enabled: boolean;
  readonly default?: boolean;
}
export type WorldSelector =
  | {by: 'id' | 'prefix' | 'dimension'; value: string}
  | {by: 'numericCode'; value: number}
  | {by: 'label'; value: string; locale: string}
  | {by: 'default'};
export type WorldIntent = 'history' | 'read' | 'capture' | 'edit' | 'navigate' | 'submit';
export type WorldLookup = {world: WorldIdentity} | {error: 'WORLD_REQUIRED' | 'WORLD_UNKNOWN' | 'WORLD_DISABLED' | 'WORLD_AMBIGUOUS'};

export function selectWorld(worlds: readonly WorldIdentity[], dimensions: ReadonlyMap<string,string>,
  selector: WorldSelector | undefined, intent: WorldIntent): WorldLookup {
  if (!selector || (selector.by !== 'default' && (selector.value === '' || selector.value == null))) {
    return {error: 'WORLD_REQUIRED'};
  }
  const matches = worlds.filter(world => {
    switch (selector.by) {
      case 'default': return world.enabled && world.default;
      case 'id': return world.id === selector.value;
      case 'prefix': return world.prefix === selector.value;
      case 'dimension': return world.id === dimensions.get(selector.value);
      case 'numericCode': return Number.isSafeInteger(selector.value) && world.numericCode === selector.value;
      case 'label': return Object.prototype.hasOwnProperty.call(world.label, selector.locale) &&
        world.label[selector.locale] === selector.value;
    }
  });
  if (!matches.length) return {error: 'WORLD_UNKNOWN'};
  if (matches.length > 1) return {error: 'WORLD_AMBIGUOUS'};
  if (!matches[0].enabled && intent !== 'history') return {error: 'WORLD_DISABLED'};
  return {world: matches[0]};
}
