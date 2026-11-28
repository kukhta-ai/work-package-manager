---
id: TASK-153.4
title: Deliver versioned worker environment composition
status: To Do
assignee: []
created_date: '2026-11-28T18:15:14Z'
labels: []
dependencies:
  - TASK-153.3
parent_task_id: TASK-153
ordinal: 157000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Portable environment recipes and pinned resources complement existing operations and package graphs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Existing source and release versions remain readable without implicit migration.
- [ ] #2 Vendored and provided tools have explicit platform, version and integrity requirements.
- [ ] #3 Environment imports use frozen runtime dependencies without executing their operations.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [ ] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [ ] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->
