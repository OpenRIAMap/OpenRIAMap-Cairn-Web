import type { Coordinate } from '@/types';
export type CrossNetworkMode = 'roadWalk' | 'estimatedWalk' | 'estimatedElytra';
export type CrossNetworkLeg = {
    mode: CrossNetworkMode;
    coordinates: Coordinate[];
    distance: number;
    seconds: number;
};
export const crossNetworkLabel: Record<CrossNetworkMode, string> = {
    roadWalk: '沿道路步行接驳',
    estimatedWalk: '预计步行接驳',
    estimatedElytra: '预计鞘翅接驳',
};
export type TransferPoint = {
    id: string;
    point: Coordinate;
    enter: boolean;
    exit: boolean;
    level?: number;
};
export const planarDistance = (a: Coordinate, b: Coordinate) => Math.hypot(a.x - b.x, a.z - b.z);
// These limits constrain local, estimated transfers. Existing network paths
// and their length are independent of the transfer search.
const WALK_RANGE = 1200;
const ELYTRA_RANGE = 4800;
export function estimateTransfer(from: TransferPoint, to: TransferPoint, walkSpeed: number, elytraSpeed?: number): CrossNetworkLeg[] {
    const distance = planarDistance(from.point, to.point);
    if (distance <= 0.01)
        return [];
    // Near coincident stacked layers need a real entrance/path between them.
    if (distance < 16 && from.level !== undefined && to.level !== undefined && from.level !== to.level)
        return [];
    const coordinates = [from.point, to.point];
    const legs: CrossNetworkLeg[] = [];
    if (distance <= WALK_RANGE && walkSpeed > 0)
        legs.push({ mode: 'estimatedWalk', coordinates, distance, seconds: distance / walkSpeed });
    if (distance <= ELYTRA_RANGE && elytraSpeed && elytraSpeed > 0)
        legs.push({ mode: 'estimatedElytra', coordinates, distance, seconds: distance / elytraSpeed });
    return legs;
}
/** Weak components are for candidate discovery only. Both solvers keep the
 * original directed edges and run their normal cost function over the overlay. */
export function yieldCrossNetwork(): Promise<void> {
    return new Promise(resolve => { const channel = new MessageChannel(); channel.port1.onmessage = () => { channel.port1.close(); channel.port2.close(); resolve(); }; channel.port2.postMessage(0); });
}
const transferCache = new WeakMap<object, Map<string, Map<string, TransferPoint[]>>>();
export async function discoverTransfers<E extends {
    to: string;
}>(edges: ReadonlyMap<string, readonly E[]>, points: readonly TransferPoint[], useElytra: boolean, include: (edge: E) => boolean, alternatives = 4, cacheKey?: string, signal?: AbortSignal) {
    signal?.throwIfAborted();
    const fingerprint = cacheKey === undefined ? undefined : JSON.stringify([cacheKey, useElytra, alternatives, points.map(p => [p.id,p.point.x,p.point.y,p.point.z,p.enter,p.exit,p.level])]);
    const cached = fingerprint ? transferCache.get(edges)?.get(fingerprint) : undefined;
    if (cached)
        return cached;
    const parent = new Map<string, string>();
    function root(id: string): string {
        if (!parent.has(id))
            parent.set(id, id);
        let node = id;
        while (parent.get(node) !== node)
            node = parent.get(node)!;
        while (id !== node) {
            const next = parent.get(id)!;
            parent.set(id, node);
            id = next;
        }
        return node;
    }
    for (const [from, rows] of edges)
        for (const edge of rows)
            if (include(edge))
                parent.set(root(from), root(edge.to));
    const groups = new Map<string, TransferPoint[]>();
    for (const point of points) {
        const key = root(point.id), group = groups.get(key) ?? [];
        group.push(point);
        groups.set(key, group);
    }
    if (groups.size < 2)
        return new Map<string, TransferPoint[]>();
    // Select perimeter points in multiple directions plus points with the
    // closest boundary pair. Keep candidates with different arrival nodes.
    const portals = new Map<string, TransferPoint>();
    for (const group of groups.values()) {
        if (group.length <= 24) {
            for (const point of group)
                portals.set(point.id, point);
            continue;
        }
        const directions = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
        for (const role of ['enter', 'exit'] as const)
            for (const [dx, dz] of directions) {
                let best: TransferPoint | undefined, value = -Infinity;
                for (const point of group) {
                    if (!point[role])
                        continue;
                    const projection = point.point.x * dx + point.point.z * dz;
                    if (projection > value) {
                        value = projection;
                        best = point;
                    }
                }
                if (best)
                    portals.set(best.id, best);
            }
        // Retain evenly distributed sub-area entrances along extensive networks.
        const cells = new Map<string, TransferPoint>();
        for (const point of group)
            for (const role of ['enter', 'exit'] as const)
                if (point[role]) {
                    const cell = role + ':' + Math.floor(point.point.x / 600) + ':' + Math.floor(point.point.z / 600);
                    if (!cells.has(cell))
                        cells.set(cell, point);
                }
        for (const point of cells.values())
            portals.set(point.id, point);
    }
    const radius = useElytra ? ELYTRA_RANGE : WALK_RANGE;
    type Indexed = {
        point: TransferPoint;
        component: string;
    };
    type Tree = {
        entry: Indexed;
        axis: 'x' | 'z';
        left?: Tree;
        right?: Tree;
    };
    const entries: Indexed[] = [...portals.values()].filter(point => point.enter).map(point => ({ point, component: root(point.id) }));
    const counts = new Map<string, number>();
    for (const entry of entries)
        counts.set(entry.component, (counts.get(entry.component) ?? 0) + 1);
    const build = (rows: Indexed[], depth = 0): Tree | undefined => {
        if (!rows.length)
            return;
        const axis = depth % 2 ? 'z' : 'x';
        rows.sort((a, b) => a.point.point[axis] - b.point.point[axis]);
        const middle = Math.floor(rows.length / 2);
        return { entry: rows[middle], axis, left: build(rows.slice(0, middle), depth + 1), right: build(rows.slice(middle + 1), depth + 1) };
    };
    const tree = build(entries);
    const result = new Map<string, TransferPoint[]>();
    let processed = 0;
    for (const from of portals.values())
        if (from.exit) {
            signal?.throwIfAborted();
            if (++processed % 32 === 0)
                await yieldCrossNetwork();
            const component = root(from.id), nearby = new Map<string, Array<{
                point: TransferPoint;
                distance: number;
            }>>();
            let limit = radius;
            const visit = (node: Tree | undefined) => {
                if (!node)
                    return;
                const { point: to, component: group } = node.entry;
                const delta = from.point[node.axis] - to.point[node.axis];
                visit(delta < 0 ? node.left : node.right);
                const distance = planarDistance(from.point, to.point);
                if (group !== component && distance > 0.01 && distance <= limit && !(distance < 16 && from.level !== undefined && to.level !== undefined && from.level !== to.level)) {
                    const options = nearby.get(group) ?? [];
                    options.push({ point: to, distance });
                    options.sort((a, b) => a.distance - b.distance);
                    if (options.length > alternatives)
                        options.pop();
                    nearby.set(group, options);
                    if (nearby.size > alternatives) {
                        const worst = [...nearby.entries()].sort((a, b) => b[1][0].distance - a[1][0].distance)[0];
                        nearby.delete(worst[0]);
                    }
                    if (nearby.size === alternatives && [...nearby].every(([id, rows]) => rows.length >= Math.min(alternatives, counts.get(id) ?? 0)))
                        limit = Math.min(radius, Math.max(...[...nearby.values()].map(rows => rows[rows.length - 1].distance)));
                }
                if (Math.abs(delta) <= limit)
                    visit(delta < 0 ? node.right : node.left);
            };
            visit(tree);
            const choices = [...nearby.values()].sort((a, b) => a[0].distance - b[0].distance).flat().map(row => row.point);
            if (choices.length)
                result.set(from.id, choices);
        }
    if (fingerprint) {
        const cache = transferCache.get(edges) ?? new Map();
        if (cache.size >= 6)
            cache.delete(cache.keys().next().value!);
        cache.set(fingerprint, result);
        transferCache.set(edges, cache);
    }
    return result;
}
