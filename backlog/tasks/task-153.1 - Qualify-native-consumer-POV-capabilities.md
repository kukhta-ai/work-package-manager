---
id: TASK-153.1
title: Qualify native consumer POV capabilities
status: In Progress
assignee: []
created_date: '2026-11-28T18:15:13Z'
updated_date: '2026-11-28T18:27:12Z'
labels: []
dependencies:
  - TASK-152
modified_files:
  - scripts/qualify-consumer-pov.mjs
  - quality/consumer-pov-sources.json
  - test/integration/consumer-pov-qualification.test.ts
  - docs/vnext-consumer.md
  - docs/vnext-consumer-feasibility.md
  - docs/vnext.md
  - docs/vnext-coverage.md
parent_task_id: TASK-153
ordinal: 154000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A qualification record distinguishes native discovery from bootstrap and static configuration.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Codex and Hermes capability results identify exact client/source versions and reproducible observations.
- [ ] #2 A host without a separate native worker POV cannot receive a native-ready verdict.
- [ ] #3 The next required host API change is explicit when native POV cannot be established.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [ ] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [ ] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Baseline e6c3706391af592c01257d308af4e8d912f2a297. quality:doctor passed. Live current-harness child started in parent cwd and did not receive the separate POV skill. Exact Codex 0.171.0 source ccf9be8cc458bd6b8336fe84d68d8893f2691a5e forces parent cwd; generated primary-thread cwd schema does not qualify a delegated child. Exact Hermes source 4957e8e4e95502c23a92d3731efb603b91b2b473 rejects working_directory before construction; isolated source-contract probe executed without model/auth. Local Hermes launcher target missing; preserved. Native gate unsatisfied. Reproduction and host API requirements: docs/vnext-consumer-feasibility.md. Further execution-layer work stops at the approved checkpoint; verify scripts/tests and independent review before closing the inspection task.

Independent wpm-repo-review found Python namespace package shadowing; fixed with -I -S -B, generated trusted empty package initializers and imported-module path checks. Reviewer independently confirmed the fix and repeated the regular-package shadow regression. Focused qualification tests:8/8 passed; corrected real pinned-source probe exit2 (inspection complete, native gate unsatisfied), never a native qualification pass. Groma inspection reports scripts/ excluded by existing map policy; no product module moves/map edits performed. Full quality:ci remains next before inspection closeout.
<!-- SECTION:NOTES:END -->
