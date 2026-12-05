# CI composition implementation

## Baseline and scope

Web base: `6e4c7828d5bb68fa3dd5545e809b65d21e23870d`; Pipeline base: `924c57dd90b7e78d87ed416a4e0a08ad593309e8`. Both were fetched from origin/main on 2026-12-06. All business code, normal production build/prebuild, SCF, COS, CAM, configuration identities and manual RelayPackage workflows are retained. Blueprint overrides only verification orchestration, package aggregate aliases and developer guidance.

## Commands and authority

`.ci/modules.json` is authoritative; `.ci/modules.schema.json` describes its format and `node scripts/ci/ci.mjs validate` enforces inventory, identity, ordering and coverage constraints. `node --test scripts/ci/ci.test.mjs` covers selection and fail-closed aggregation. Historical aggregate npm commands are views of registered test IDs. Normal `npm run build` still runs its complete prebuild.

Use `workflow_dispatch` full for complete verification. Auto uses the complete PR merge-base diff. Unknown/new/deleted dependencies and shared inputs select full; modified documentation alone has an explicit lightweight result. The complete isolated Stage A passed in [run 47547737285](https://github.com/OpenRIAMap/OpenRIAMap-Cairn-Web/actions/runs/47547737285) before rollout switched to auto. Registry/CI changes in this PR still conservatively select every test. Daily main full is scheduled at 03:20 Shanghai. No production publisher or accept job uses cancellation.

Every selected execution writes a timed receipt tied to actual checkout SHA and plan/registry hashes. Final verify rejects missing, duplicate, failed, cancelled and wrong-context receipts. Downloadable job artifacts contain plans, results and local fixture diagnostics.

Web preserves all 163 original code-file paths and 36 Chromium scripts plus the two record validators and Firefox. Navigation runtime with and without --canonical-only remains two different identities. Embedded production checks are credited only after normal build succeeds; local aliases still execute those checks directly when the build owner is absent.

## Adding a test

Read the repository CI_GENERATION_GUIDE entry linked from AGENTS.md. Register the command, arguments, owner, behavior, input paths, environment, isolation, budget, shard and artifacts. Do not append a historical shell chain. Unclassified tracked test files fail registry validation; use a reasoned exclusion only for genuinely standalone tools.

## Rollback

Set rollout to full to disable selection without discarding parallel verification. If orchestration itself is broken, restore the previous verification workflow from the baseline. Never hide a failure by deleting a test or removing branch checks. No deployment ZIP or configuration package is required.

## Coverage and input registration

`moduleDefinitions` describes responsibilities and shared input triggers. Tests may belong to several modules while keeping one measured shard. Mixed historical regressions include the modules imported by their actual source, rather than relying only on their filename. Execution defaults and per-command overrides are part of the registry identity. Planning validates the registry without rerunning the CI unit suite; that suite executes once in Web baseline, and once per Pipeline Node environment through normal discovery.

The browser navigation helper now waits for a document body before reading predicates after navigation. A transport regression test verifies that this readiness wait does not swallow real application TypeErrors. Production application code is unchanged.

Artifact names include the run attempt and final aggregation downloads only that attempt. To certify a retry, use **Re-run all jobs** (or start a new full dispatch), so planning and every receipt come from one attempt. Re-running only failed jobs cannot silently reuse a prior attempt as a new complete result.
