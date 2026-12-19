/** Stable JSON for an original-record assertion across archive encodings. */
export function featureIdentityText(value:unknown):string {
  function canonical(item:unknown):unknown {
    if(Array.isArray(item))return item.map(canonical);
    if(item&&typeof item==='object')return Object.fromEntries(Object.entries(item).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([key,entry])=>[key,canonical(entry)]));
    return item;
  }
  return JSON.stringify(canonical(value));
}

export const OID_PROTOCOL = 'cairnmap.oid.v1';

export type IdentityRow = {
  worldId: string;
  classCode: string;
  featureId: string;
  oid?: unknown;
  contentSha256?: string;
  name?: string;
};
export type IdentityContext = { worldId: string; prefix?: string; highWater?: number; allocated?: ReadonlySet<string>; deleted?: ReadonlySet<string> };
export type IdentityResolution =
  | { kind: 'create' }
  | { kind: 'update' | 'same-id-replacement' | 'delete'; target: IdentityRow }
  | { kind: 'conflict'; code: string; target?: IdentityRow };

export function parseFeatureOid(value: unknown): { prefix: string; sequence: number } | undefined {
  if (typeof value !== 'string') return undefined;
  const match = /^([A-Z]+)([1-9][0-9]*)$/.exec(value);
  if (!match) return undefined;
  const sequence = Number(match[2]);
  if (Number.isSafeInteger(sequence)) return { prefix: match[1], sequence };
}

export function indexFeatureIdentity(rows: readonly IdentityRow[]) {
  const byOid = new Map<unknown, IdentityRow[]>(), byId = new Map<string, IdentityRow[]>();
  for (const row of rows) {
    const hits = byId.get(row.featureId) ?? [];
    hits.push(row);
    byId.set(row.featureId, hits);
    if (row.oid !== undefined) {
      const objects = byOid.get(row.oid) ?? [];
      objects.push(row);
      byOid.set(row.oid, objects);
    }
  }
  return { byOid, byId };
}

/** The caller supplies a canonical world, a matching authority baseline, and provenance. */
export function resolveFeatureIdentity(context: IdentityContext, index: ReturnType<typeof indexFeatureIdentity>,
  candidate: IdentityRow, intent: 'write' | 'delete', options: { expectedSha256?: string; declaredEdit?: boolean; requireEvidence?: boolean } = {},
): IdentityResolution {
  const conflict = (code: string, target?: IdentityRow): IdentityResolution => ({ kind: 'conflict', code, target });
  if (candidate.worldId !== context.worldId) return conflict('OID_WORLD_MISMATCH');
  const ids = index.byId.get(candidate.featureId) ?? [];
  if (candidate.oid === undefined) {
    if (intent === 'delete' || options.declaredEdit) return conflict('OID_REQUIRED_FOR_ORIGINAL');
    if (!ids.length) return { kind: 'create' };
    if (ids.length !== 1) return conflict('OID_ID_TARGET_AMBIGUOUS');
    const [target] = ids;
    const oid = parseFeatureOid(target.oid);
    if (!oid || context.prefix && oid.prefix !== context.prefix || index.byOid.get(target.oid)?.length !== 1) return conflict('OID_TARGET_INVALID', target);
    return { kind: 'same-id-replacement', target };
  }
  const oid = parseFeatureOid(candidate.oid);
  if (!oid) return conflict('OID_INVALID');
  if (context.prefix && context.prefix !== oid.prefix) return conflict('OID_WORLD_MISMATCH');
  if (context.highWater !== undefined && oid.sequence > context.highWater) return conflict('OID_ABOVE_HIGH_WATER');
  const hits = index.byOid.get(candidate.oid) ?? [];
  if (hits.length > 1) return conflict('OID_TARGET_AMBIGUOUS');
  if (!hits.length) {
    if (context.deleted?.has(String(candidate.oid))) return conflict('OID_DELETED');
    if (context.allocated?.has(String(candidate.oid))) return conflict('OID_RESERVED_OR_INACTIVE');
    return conflict('OID_NOT_ALLOCATED_OR_NOT_CURRENT');
  }
  const [target] = hits;
  if (intent === 'delete' && (target.classCode !== candidate.classCode || target.featureId !== candidate.featureId)) return conflict('OID_DELETE_TARGET_CHANGED', target);
  if (options.requireEvidence && !options.expectedSha256 || options.expectedSha256 && options.expectedSha256 !== target.contentSha256) return conflict('OID_ORIGINAL_CHANGED', target);
  return { kind: intent === 'delete' ? 'delete' : 'update', target };
}
