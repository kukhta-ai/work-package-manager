---
id: TASK-153.5
title: Resume consumer work with persistent worker workspaces
status: To Do
assignee: []
created_date: '2026-11-28T18:15:14Z'
labels: []
dependencies:
  - TASK-153.4
parent_task_id: TASK-153
ordinal: 158000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
External WPM work records preserve receipts and references without duplicating native sessions or internal task managers.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A replacement worker continues the same internal backlog and working data.
- [ ] #2 Stale assignment receipts and conflicting state revisions are rejected.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [ ] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [ ] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->
