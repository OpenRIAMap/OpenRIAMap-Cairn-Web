# c25 extra recovery, unpublished worlds and exclusive ConnectL

This change retains the c25 configuration contract and current configuration revision. It changes no formal world data or package lifecycle until an authorized reviewer explicitly confirms recovery.

## Failed package recovery

`failed-recovery-precheck` accepts optional `originReleaseHints: [{submissionId, releaseId}]`. The Broker preserves only these identifiers; the Dispatcher validates selection membership and reads the exact original status and immutable Control authorization. Hints are locators, never evidence that publication failed before formal data was committed.

The report identifies protocol `openriamap.failed-recovery.v2` and capability `originReleaseHints: true`. The report also echoes the accepted hints. When hints were provided, the UI refuses confirmation if the capability or exact hint echo is absent, detecting an old backend or an old Broker that silently strips the field. Existing linked packages need no hint. Stored publication/recovery references cannot be overridden by a different hint.

Confirmation rereads eligibility, checks the original ZIP identity, acquires the existing publication gate and uses the same request ID/CAS/finalization receipt. Successful recovery stores the verified publication reference and leaves revisions unchanged. Review decisions must be saved again before the normal release precheck. See the companion Pipeline deployment and operator notes; upgrade Dispatcher before the Web Broker/UI.

## Unpublished worlds

A configured, enabled world absent from a successfully validated authoritative release set enters an explicit empty runtime state. Its `unpublished` proof contains the source/mapping and validated release set. An internal `mergeVersion` identifies the empty view; it is not a formal world release. No world release ID, formal version or ordinary world-cache proof is fabricated.

The real rule layer still completes record building, filtering, layer submission and first paint. Network errors, invalid sets and missing published manifests/chunks remain failures. A subsequent verified publication replaces the empty state through the normal refresh path.

Offline preparation includes enabled unpublished worlds as verified empty world entries. Their absence proof is covered by the snapshot content identity and checked on creation/read. The old `unpublishedWorlds` ID list alone cannot authorize loading. Offline UI describes the cached state, without asserting current cloud absence. This is an additive internal snapshot representation, not a business configuration migration.

## ConnectL

Nonempty ConnectL means: **only the specified roads, using the specified connection modes**. Natural connections involving that road stop; its own Blacklist is ignored. Empty/missing ConnectL restores natural connection and Blacklist behavior. Malformed nonempty declarations or missing/unsatisfied targets do not silently enable automatic connections.

If both roads declare ConnectL, each must permit the concrete geometric connection event. A road without a declaration need not add a reciprocal item. Explicit connections retain existing precedence over Blacklist and existing geometry/Level/mode rules; other traversal constraints remain intact.

The shared graph isolates road ports only around constrained roads and affected junctions, preventing coincident coordinate keys from bypassing connection permissions. Ordinary unaffected nodes retain their existing representation. Clearing ConnectL restores Blacklist enforcement, including at coincident endpoints. This also closes the same coordinate-union bypass of that restored constraint.

Display groups and local joints consume the same authorized graph transfers. Original bends, configured opacity/line style, Zoom, labels and selection behavior remain controlled by the existing workbench rules. Turning continuous display off does not turn ConnectL semantics off. There is no second rendering-only connection algorithm or hardcoded ROD-only participation scope.

## Verification

- `npm run test:extra-fixes`: exclusive connections, bidirectional declarations, coincident ports, invalid input, Blacklist restoration, continuous chains, source-bound offline absence evidence, Broker hint validation.
- `npm run test:c24`, `npm run test:c25`, `npm run test:formal-release-reader`, `npm run test:world-versions` and the existing full CI remain enabled.
- `c25_extra_acceptance.py`: real recovery UI, capability guard, real rule-layer empty first paint, next publication, network and malformed-set failures. All service/data fixtures are local; no production package is reopened or example world published.
