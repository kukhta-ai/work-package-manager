---
id: TASK-153.9
title: Qualify full native context for operations requiring it
status: To Do
assignee: []
created_date: '2026-11-28T20:41:28Z'
labels: []
dependencies: []
parent_task_id: TASK-153
ordinal: 162000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Full native POV remains a host-specific integration capability. Existing Codex and Hermes observations remain negative; plain consumption and filesystem POV do not depend on this capability.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Each supported route has exact client/runtime evidence that a fresh native executor discovers the prepared context in its effective workspace.
- [ ] #2 Unsupported routes cannot satisfy a nativeContext requirement through explicit file loading or shell cwd changes.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [ ] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [ ] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->
