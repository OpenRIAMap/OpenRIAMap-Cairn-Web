# Studio, offline resources and rendering performance

This change starts at Web main `14b37b980994e97d7e842cf8fc044bd739f9730f`
(PR #94). It changes Web execution and local persistence only. It does not
change the configuration contract, published configuration, navigation,
Pipeline, SCF settings, CAM policies or scheduled mirror jobs.

## Behaviour retained

- Full configuration validation controls activation and saving. Preview worker
  results are private previews, never authoritative workspace receipts.
- Resolution indexes live only within one validation call. Invalid structures,
  ordered diagnostics and later in-place mutations retain the reference path.
- Label rules, search candidates, budgets, priority, font size, opacity,
  geometry, Level occlusion and interaction remain configured by the workbench.
- Both PWA entries require complete coverage: all enabled worlds, the complete
  fixed catalogue, required display images and all promised application code.
  Tiles and information-card pictures retain their existing network behaviour.
- Existing complete snapshots remain available until a replacement commits.
  No default cache deletion, forced Service Worker activation or editor reload
  is introduced.

## Execution and persistence

Preview validation runs in the existing configuration worker. Immutable edits
send changed node/top-level regions after the initial base. An obsolete busy
worker is terminated; its replacement receives a fresh base. Hidden previews
stop fixture construction. The last valid frame keeps its own dataset while an
update is pending, and a different target cannot inherit that frame.
Private previews never start, update or finish the main world's loading flow;
unmounting an invalid/stale preview cannot leave a global loading overlay.

Heavy feature/workflow detail bodies mount while open. Native detail shells,
stable row addresses, model drafts and the existing raw-input/IME buffer store
remain. UI selection/folding changes do not invalidate business validation.
Workspace checkpoints reuse immutable configuration regions and publish their
pointer and CAS token in one IndexedDB transaction. The previous flat format
remains readable. A failed write keeps the previous checkpoint intact.
Unchanged audit, migration and diagnostic sidecars also reuse regions. Local
workspace selectors prevent raw input-buffer/checkpoint notifications from
rerendering the entire form; authoritative save checks remain unchanged.

Symbol database v2 upgrades v1 atomically and maintains a lightweight metadata
store and byte counter. Normal writes never scan the Blob table. Quota eviction
examines metadata only when needed, preserving active heads and pinned snapshot
versions. Cross-tab clear generations are checked inside write transactions.

`scripts/config-tools/build-symbol-batches.mjs` generates 128-icon chunks from
the pinned catalogue. Production prebuild checks them without external source
access. Chunk and individual hashes, byte lengths, IDs, version and the original
restricted SVG format are checked before persistence. Complete cache hits make
zero icon requests. Batch preparation never fills the display LRU with the
whole catalogue. Full integrity verification uses bounded batches of stored
versions, retaining SHA checks, SVG validation and actual image decoding.

An existing compatible full snapshot can enable the other PWA entry after local
verification, without a mandatory cloud request. The UI explicitly distinguishes
local verification from checking for updates. Explicit preparation supports
cancellation and resumes from already verified chunks. Normal startup prepares
the core shell, including offline bootstrap; full PWA preparation includes the
optional editor/capture/review code too. Core and complete markers are distinct;
legacy complete manifests remain supported.
The Service Worker serves verified core files for ordinary world-fragment
recovery and full files for complete snapshots. A full snapshot cannot downgrade
to a core-only marker when optional code is absent or damaged. Missing optional
editors never turn a core marker into a complete PWA marker.

Image binding health is separate from verified bytes. A failed binding can
rebuild a fresh decoded URL from local bytes even when `verifiedOnline` is true.
Active, hidden and staged icon owners follow that replacement. Visibility and
pageshow checks inspect live bindings; they do not scan all stored resources.
The local repair action is available offline and uses pinned versions. Same
content rebinds do not invalidate the whole map or navigation graph.
Health snapshot reads invalidate immediately on an image error; subscriber
notifications still coalesce on animation frames, including in background tabs.

Line layout reuses projected paths/cumulative lengths within one synchronous
layout pass. Glyph metrics use complete geometry, pixel origin, font readiness
and all relevant options. Full glyph plans, candidate counts and collision
decisions are not replaced by these pure calculation caches.
Compiled immutable rules additionally share materialization by original rule,
geometry and exact zoom. Record conditions/mapped fields remain per record.
Only normalized base display plans are reused inside one synchronous update;
selection, hover, editing and deletion overrides are applied on every call.

## Measured candidate evidence and limits

The frozen r170/c24 Firefox studio comparison used three baseline and three
candidate runs, with 24 input operations per preview state. Initial reading of
PRI dropped from approximately 3 seconds to 0.20 seconds; rendered DOM dropped
from 29,879 to 4,487 elements. This is a local controlled comparison, not a
promise for all devices or configurations.

The final full-catalogue storage acceptance covers all 2,318 icons over 19
chunks, zero new warm requests, zero Blob-table scans and single-chunk repair.
An audited production-dist run, using live COS data and locally served static
code/batches, completed a five-world/2,330-symbol snapshot, reused it for the
second PWA entry, then reopened and reloaded it with browser transport offline.
Local static transport means these times do not measure production CDN speed.

Zoom performance is still variable. Three warm Firefox comparisons at
(8792,8352) measured baseline run peaks of 125–150 ms and candidate peaks of
133–175 ms. The sub-100 ms goal is not established. Do not market this patch as
having solved all dense-area stutter. Geometry, paths, text positions and styles
must remain equivalent; async equal-z marker insertion order is recorded
separately from actual visual differences. No configuration budget or candidate
limit is reduced to improve these timings.

## Coverage ledger and CI composition

The authoritative execution inventory remains `.ci/modules.json`. Shared studio,
runtime, public assets and build changes select full coverage. No historical
`verify:ci` command chain or browser shell list is extended.

| Execution identity | Coverage | Placement |
| --- | --- | --- |
| `studio-resource-performance-equivalence` | Complete ordered validation parity, mutation safety, node patches, all 2,318 pinned batch entries | Existing code shard; studio/data/render/build |
| `browser-resource-batches` | Real v1 migration, cold/warm complete catalogue, zero Blob scans, corruption repair and cancellation | Existing resource browser shard; independent localhost origin |
| Existing map symbol acceptance | Actual storage, quota, clear races, offline display and online fallback | Existing resource browser shard |
| Existing Firefox/Chromium binding acceptance | Already-verified local rebind, actual invalid final image handle, automatic repair and real pixels, with/without Halo | Existing browser/Firefox entries |
| Existing workspace acceptance | Restore, raw inputs, old migrations, download escape, quota, BFCache and stale-writer protection | Existing studio state shard |
| Existing c15/category/c17 UI suites | Explicit lazy-fold expansion, worker-completion boundary, Halo pixels and private loading-flow isolation; original save/export rejection checks retained | Existing studio/resource shards |
| Existing c25 offline suite | Actual Service Worker core/full admission, incomplete full-marker rejection, optional-code boundary and corrupt-core rejection | Existing data code shard |
| Existing render/navigation suites | Existing configured visual and connectivity semantics | Existing code/browser shards |

`scripts/browser/fixtures/performance-audit.*` is a manual audit fixture, not a
CI entrypoint. It requires an explicit loopback-only frozen-data server and
contains no production records. Use it for same-browser baseline/candidate
timing, screenshots and structured render comparison. Full catalogue tests in
CI use local assets, without external networking. Timing budgets are recorded
in the inventory; production-network measurements remain delivery evidence.

Before delivery, record final source identity, exact checks, browser versions,
input hashes, timing sample counts, any intentional bug-fix visual differences,
unresolved failures, build ZIP hash and final CI results. Local results must not
be presented as a completed GitHub CI run or a production deployment.
