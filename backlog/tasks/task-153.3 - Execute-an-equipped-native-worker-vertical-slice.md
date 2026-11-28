---
id: TASK-153.3
title: Execute an equipped native worker vertical slice
status: To Do
assignee: []
created_date: '2026-11-28T18:15:14Z'
labels: []
dependencies:
  - TASK-153.2
parent_task_id: TASK-153
ordinal: 156000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A real authored package supplies prepared context, Backlog.md and an independent worker backlog.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A native worker discovers the packaged skill and uses supplied Backlog.md.
- [ ] #2 The external operation result reaches the personal agent while the parent permanent configuration remains unchanged.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [ ] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [ ] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->
