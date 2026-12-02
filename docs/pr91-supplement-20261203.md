# PR 91 supplement (2026-12-03)

Base: e45031ee788a5f894b5eda05c5f2f439f8ba7c46. Implements the approved display-performance/world-cache blueprint v1.2 without changing c25 configuration bytes or navigation semantics.

- Polygon queries use exact per-session edge indexes and bounded memoization. Ordinary out-of-window candidates defer geometry work while preserving the last rejection reason. Audit/text-path/force-placement paths retain their original policy.
- Synchronous Leaflet end-event bursts share one complete refresh before paint. State changes cancel the pending burst; true pan/zoom and source/floor changes remain live. Custom move/zoom recomputation policies retain both end-event transitions in their original order.
- Canonical world payload/meta writes report persisted versus memory-only outcomes. Production writes serialize with a Web Lock, retain two valid snapshots per source/transport/world/reader family, and retry once after quota cleanup. Each family's last verified copy and unrelated keys survive. Pre-c25 readable copies without a proof are bounded separately without promoting them to verified offline readiness; the latest remains until a proved replacement commits. Without cross-tab locks, storage remains untouched and online data stays in memory. Failed two-key writes restore the old pair or remove only the newly owned orphan.
- Verified online data remains available after storage errors. Loading reports a cache warning, settings distinguish shown/persisted versions, and a nonblocking notice retries saving the retained canonical bytes. Integrity/read errors still fail normally. PWA preparation must actually commit its full IndexedDB snapshot.
- Package titles reserve two lines; status/detail badges have their own row. Longer text clamps visually and retains its full accessible name.

Validation: `npm run test:pr91-supplement`, existing `verify:ci`, `test:c25`, build/shell validation and native browser regressions. The supplement test includes an independent full-scan reference (30,000 point + 30,000 rectangle queries), invalid-new/valid-old retention, quota, rollback, unavailable storage/locks and batch cancellation.

Frozen c25 / zth world 40 A/B, three rounds of 12 native zoom-button steps per center, 1440x1000 DPR1: median Long Task sums 647 -> 103 ms, 776 -> 102 ms, 989 -> 157 ms. Twelve semantic views retain identical label markup/styles and road path/style attributes. These are controlled local measurements, not guaranteed frame rates on every device. No production writes, merge or deployment are part of validation.
