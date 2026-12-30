# CI module guidance

Before changing CI or adding/moving tests, read [docs/40_maintenance/CI_GENERATION_GUIDE.md](docs/40_maintenance/CI_GENERATION_GUIDE.md).
Register commands, impact rules, isolation, budgets and artifacts in `.ci/modules.json`.
Do not append historical shell chains. Unknown changes require full coverage.
Keep normal production prebuild and server deployment boundaries intact.
See `docs/CHANGE_BASELINE_PROTOCOL.md` before implementation.

# Handbook and source release notes

For each source PR, update the affected handbook chapters and Update_Log index, or explain specifically why the change has no handbook impact. Plain configuration publication is exempt. The authoritative handbook is Web docs/configuration-maintenance/README.md (Pipeline links to it; do not create a second manual). Distinguish candidate validation from production deployment; preserve current controls and approved scope.


# Configuration contributor documentation

For feature/workflow configuration contributions, read [the two-tier contributor guide](docs/configuration-maintenance/contributor-guide/README.md) and its [AI task instructions](docs/configuration-maintenance/contributor-guide/06-ai-instructions.md). Configuration edits must stay within current editable workbench controls and task scope; do not invent hidden properties or change runtime code to satisfy a configuration-only request. New categories require verified capture/re-edit coverage; use the display validator and the smallest native export. Source changes to controls/parameters/branches must update the relevant tutorial, reference/control coverage ledger, examples and update index, or state why unaffected. Ordinary configuration publication remains exempt.

## CairnMap Core maintenance (V09, S11-2)

Read `.cairn/core-ownership.json` and the exact `.cairn/core-inputs.json` it pins.
On start, resume or repository switch, compare repository, branch, main, working changes,
decision, sequence and handover ID with the trusted base and current user authorization.
Report writable paths, exclusions and tests before editing. Treat missing, stale or
conflicting state as read-only for affected changes. Do not use a chat summary as authority.
Only Web maintains shared code until S13 first acceptance and a separately approved handover.
Only listed inputs are shared sources. Keep compatibility files forwarding and host code local.
No editing mirrors or installed packages. No export, reverse sync, external publication or transfer
under S11-2. A version rollback never transfers ownership.
Review changes to the state, inventory and guard separately before any business edits.
Use the trusted base version of scripts/ci/core-trust.mjs with the immutable base SHA,
then run the registered core boundary and isolated consumer checks. Follow the CI guide.
A frozen transition permits no shared implementation edits. Never open both writers.

## S11-3 local fixed candidate (V09, historical web-0002)

Web remains the only maintainer. Read the single Web control record and verify
web-0002, its predecessor and the exact approved S11-2 source before acting.
Only scripts/ci/candidate may materialize the approved 102 inputs at their
listed paths inside the local receiver. Use the registered candidate test.
Review source, target, tool, manifest and lock digests before accepting. Start
with an empty isolated directory. Treat receiver files and archives as read-only.
On mismatches preserve the diff, on interrupted writes inspect actual refs first.
No remote, reverse write, unapproved removal, publication or RIA adoption.
Do not edit a fixed version in place. A new source or tool needs fresh review.

## S11-4 RIA local trial (historical web-0002)

Web is still the sole writer under web-0002. Only the isolated RIA trial may
consume the approved S11-3 archive locally. No formal adoption, new export,
publication, remote, reverse writes or changes to the production pins.
Verify the delivery receipt, exact npm lock and independent RIA release before
executing any trial validation. Use a new output directory. Leave the receiver
and older worktrees unchanged. Pipeline checks only RIA's assembled files.

## S13 local version verification (V09)

Only for this S13 successor, use web-0003 and its exact pinned parent instead
of the historical S11-3 and S11-4 inputs. Verify the predecessor and the
separate governance commit from .cairn/core-local-trust.json before work.
Web remains the sole writer. Use the candidate tool for the same 102 paths,
a new empty local receiver and a reviewed plan and lock. Never reuse rc.1.
Only offline RIA trials may install rc.2. Check the c27 production snapshot
and the independent c28 candidate together. No change to production pins,
remote writes, adoption, reverse sync, distribution or transfer of ownership.

## S11-5B I integrated RIA production preparation

The trial restrictions above still apply to the fixed packages and historical
snapshots. Web alone maintains the 102 shared inputs. For this stage, the
separate Web .cairn/ria-integrated.json grant permits local production assembly
from those in-tree inputs and verification in both repositories. Pipeline
consumes the new RIA files and compiler after hash checks. Preserve the old
pins for replay. Check both trust chains before business changes. No standalone
publication, deployment, remote switch, reverse synchronization or handover.
