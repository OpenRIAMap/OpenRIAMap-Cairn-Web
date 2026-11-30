# C24 road display, selection, Studio and startup repair

Implementation of the reviewed v1.2 blueprint, based on Web main
`0e49e7ea56768429007c9a945b4959d14f4996f2` (r169/c24).
This is a Web repair; it does not change the published configuration, feature
data, configuration contract, Pipeline or SCF archives.

## Resulting behavior

- Road display uses original split coordinates, including short bends that the
  navigation graph legitimately de-duplicates. Navigation nodes, weights,
  connections and route calculation retain their existing meaning.
- Continuous-road SVGs survive selection/hover and track Leaflet zoom transforms.
  Target geometry updates before label settling. A complete paint batch replaces
  its predecessor, and initial map readiness waits for road composition or its
  explicit ordinary-render fallback.
- Selected geometry has its own retained layer lifecycle, independent of ordinary
  Zoom visibility. Closing the card, clearing selection, hiding its layer or
  changing worlds removes it. Explicit interaction disables and invalid structure
  or Situation states still apply. Ordinary symbols and labels keep their rules.
- Configuration dialogs have a fixed heading and a separate scrollable body.
  Migration notices support collapse, close and reopen without deleting imported
  bytes, reports, candidates, drafts or validation. New import operations reopen
  the notice; asynchronous hash completion does not.
- Formal-map startup confirms the cloud identity before activating configuration.
  Matching verified cache is reused; changed configuration is downloaded and
  verified before map creation. Failure requires explicit acceptance of a verified
  formal cache or a real page reload. Configuration recovery precedes world-data
  recovery. Local editor drafts and active editing sessions are not replaced.

## Configuration boundaries

`roadContinuousRendering` still only enables the established continuous-road and
Level-occlusion pass. Styling, Zoom, label content, text formatting, candidate
placement, collision behavior, density, stability and interaction visuals remain
resolved from the authored configuration. Reuse cannot override an explicit
disable or retain stale data after a real source/configuration change.

The cloud identity request uses `no-store`; immutable configuration bodies retain
their content-addressed caching and SHA/identity/contract validation. Cache writes
are optional and occur only after choosing the active candidate. A failed write
does not revert a successfully verified update. No SCF request is added to startup.

## Reproducible verification

Use Node 24 and the repository dependencies:

```sh
npm run test:c24
npm run verify:ci
npm run build
```

The existing local-browser CI also runs
`scripts/config-tools/browser/c24_stability_acceptance.py`. Its isolated fixture
uses actual RuleDrivenLayer, ConfigDialog, MigrationNotices, formal configuration
loader and recovery components. It checks real pointer/wheel operations, road
draw/plan/disposal counters, frame visibility during zoom, selected outlines at
Zoom 5–4–5, sealed headings in both themes, preserved migration attachments,
cloud-before-cache ordering, local fallback, corrupt downloads, unavailable cache,
unsupported contracts, optional cache-write failure and page-reload retry.

The c24 pixel suite continues to cover connected alpha, cross-Level coverage,
covered-road clicks, style updates and removal of hidden upper roads. Browser
artifacts are written under `CAIRNMAP_ACCEPTANCE_OUT` (local output or runner
temporary storage); fixtures do
not upload configurations, publish feature data or call real publication APIs.

Manual verification additionally imports the previous full package into the real
isolated Studio, checks its baseline-change confirmation and local validation,
then collapses/closes/reopens the migration notice and downloads identical original
bytes. Source worktree output evidence is kept outside the repository.
