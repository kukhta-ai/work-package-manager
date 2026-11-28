---
id: TASK-153.6
title: Qualify installed Codex and Hermes consumers
status: To Do
assignee: []
created_date: '2026-11-28T18:15:15Z'
labels: []
dependencies:
  - TASK-153.5
parent_task_id: TASK-153
ordinal: 159000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Final evidence covers actual plugin artifacts and the equipped native journey on each supported harness/platform.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Both initial consumers have native equipped-worker evidence tied to the candidate.
- [ ] #2 Unsupported modes and unavailable checks are reported without passing the native gate.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [ ] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [ ] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->
