# CairnMap-Web

CairnMap is a WebGIS-style structured feature mapping and surveying framework for Minecraft-style, Dynmap-style, and tile-based virtual worlds.

## Maintenance entry points

Start with the [configuration maintenance handbook](docs/configuration-maintenance/README.md), especially [maintenance style](docs/configuration-maintenance/03-maintenance-style.md) and [AI handoff](docs/configuration-maintenance/10-ai-handoff.md). Check the current production configuration identity and freshly fetched main before making changes. The [update index](Update_Log/README.md) links recent source releases; ordinary configuration publications do not require a source PR or handbook release.

Web owns the editor and rendering; [Pipeline](https://github.com/OpenRIAMap/OpenRIAMap-Cairn-Pipeline) owns SCF publishing. Follow [AGENTS.md](AGENTS.md), the baseline protocol and CI module guide. Candidate documentation does not establish deployment status.

## Historical initialization (CM_INIT_1)

The following initialization notes describe the original extraction stage seeded from OpenRIAMap `RB_EDO_7_F2`; they are not a current capability inventory.

The current default project profile is **OpenRIAMap RIA**. At this initialization stage, runtime behavior is intentionally unchanged: the existing OpenRIAMap TypeScript registries, render rules, cards, workflows, labels, and navigation modules remain the active implementation.

## Initialization status (historical)

`CM_INIT_1` establishes the CairnMap repository identity and prepares the project-package documentation layer. It does not extract runtime configuration yet.

Initialized in this stage:

- CairnMap framework identity
- OpenRIAMap RIA as the default verification profile
- documentation for the framework-extraction roadmap
- documentation for the future project-package structure
- placeholder project-config folder for `openriamap-ria`
- stable framework/project/profile identity constants

## Development roadmap

See:

- [`docs/FrameworkExtractionRoadmap.md`](docs/FrameworkExtractionRoadmap.md)
- [`docs/ProjectPackageStructure.md`](docs/ProjectPackageStructure.md)

## Boundary note

CairnMap Core should eventually provide reusable map, feature, display, card, workflow, data-source, and preset infrastructure. OpenRIAMap RIA should become one project package/profile running on top of CairnMap rather than the framework identity itself.

## Configuration contract maintenance

Before editing the configuration workbench, read [the core module instructions](src/configStudio/README.md) and [contract update requirements](docs/20_config-reference/ContractUpdates.md). Contract changes must include adjacent-version component migrations, compatibility checks, runtime support and browser regressions.
