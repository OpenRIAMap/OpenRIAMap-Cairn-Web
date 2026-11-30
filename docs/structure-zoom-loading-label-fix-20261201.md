# c24: complete zoom batches, loading overflow and line-label readability

Zoom completion previously ran a geometry-only refresh before label placement.
That pass reattached point symbols and hit proxies which the previous layout had
hidden. A later pass hid them again, exposing an intermediate frame.

`RuleDrivenLayer` now completes the synchronous geometry/label/picking layout in
the zoom-end task. It retains the existing layer objects and road SVG handoff,
and removes the geometry-only pass and its fixed settle timer. A refresh reads
one snapshot of the current host, member set, floor and zoom. Semantic equality
checks avoid rerendering unchanged floor options/member sets; a data update can
also refresh the members of an unchanged host. An epoch guard rejects obsolete
refresh closures. Authored independent symbols and `withLabel` symbols keep
their different visibility semantics; selected feature overlays remain separate.

The loading spinner has a fixed 24px clipped container around the 16px rotating
SVG. Its rotated bounds no longer expand the scrollable modal body by one pixel.
Long diagnostics and the recovery action area still use the shared modal layout.

Glyph-path measurement and SVG output now share the effective font and outline
width. CJK compact layout first consumes the available extra spacing, with a
floor derived from adjacent glyph ink extents and the outline. If the authored
minimum advance and this readability floor cannot both fit, the existing
configured fallback applies. Latin advances/kerning are preserved. Font, size,
outline and anchor settings participate in metrics-cache identity even when a
caller supplies a cache hint. Ink extents are measured at higher resolution to
avoid whole-pixel rounding rejecting otherwise readable fractional SVG advances.

## Configuration delivered separately

The approved local configuration combines:

- All ROD visible line rules: numeric `Level < 0` at 35% opacity; numeric
  `Level >= 0` at 75%. Original fallback and hidden rules are retained.
- ROD/SED Zoom 7–8: 16px path-end padding in the original rule and both Level
  branches. Other line-template values and the shared 28px template are retained.

This uses c24 without a Pipeline/SCF change. The local export retains its baseline
r169 identity; formal publication allocates its new r. It is not the formal
r169 mirror and is not committed over the current public mirror. The 45% and
35% trial archives are preserved. Deploy Web, then publish the combined config
through the existing authenticated configuration workflow.

## Verification

- `npm run verify:ci` and `npm run build`.
- `c24_complete_batch_acceptance.py`, wired into the existing browser CI step:
  per-frame symbol/label/proxy identities; standard buildings, groups/members,
  indoor units, independent symbols; real zoom buttons, wheel and pinch; floor
  changes and layer hiding; 144 glyph fit cases and legacy metrics-cache checks;
  72 spinner/theme/viewport cases at DPR 1/2/3 and reachable long-error actions.
- Existing `c24_stability_acceptance.py`: retained road SVGs, no selection-driven
  road rebuild, persistent independent selection, modal layout and startup
  configuration recovery ordering.
- Edge workbench export/global validation and actual ConfigLab file import.
- A read-only copy of the verified 15-block “图书馆连接道” record: the old 28px
  padding fails closed at Zoom 7 with the new readability guard; all three Level
  variants show the full name with 16px padding at Zoom 7/8 and 35%/75% strokes.

Mobile viewport tests are emulation; these samples are not a whole-world
performance benchmark. Production configuration upload, merge and deployment
remain separate operator actions.
