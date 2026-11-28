---
id: TASK-153.2
title: Prove APM consumer plugin packaging
status: In Progress
assignee: []
created_date: '2026-11-28T18:15:13Z'
updated_date: '2026-11-28T18:35:09Z'
labels: []
dependencies:
  - TASK-153.1
modified_files:
  - docs/vnext-consumer-feasibility.md
parent_task_id: TASK-153
ordinal: 155000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Consumer plugins carry common skills and minimal host integration through verified APM packaging.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The installed plugin exposes its consumer skill and helper without a global WPM CLI.
- [ ] #2 APM-generated components and native overlays have separate recorded ownership.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [ ] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [ ] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Baseline e6c3706391af592c01257d308af4e8d912f2a297. Partial packaging spike: reviewed APM0.39.0 distribution reverified (entry94c45665833ea998977f9e723358dfdf35841c94ce8d26d842ece586052303d0, distribution67045aa213fd8e2a9b4365f797b14d114dee39c5367cb9de3b63f161ef5bf3bb). Real lock/pack includes common and target skill bundles plus helper resources. Codex native manifest generated outside default bundle; eventual assembler must inventory the overlay separately. Empty Hermes install target accepts --target hermes but does not qualify compilation/discovery. Raw fixtures ignored under .quality/consumer-spike/apm. Native installation/runtime delivery and real Hermes context remain pending. Architectural gate from TASK-153.1 prevents proceeding to execution-layer development.

Additional real APM Hermes preparation succeeded with nonempty local context: lock; install --target hermes --only apm --no-frozen; compile --target hermes. Generated AGENTS.md and .agents/skills/pov-marker/SKILL.md verified present. This is APM-generated artifact evidence, not WPM Hermes adapter support or native discovery. Raw commands/results: .quality/consumer-spike/apm/hermes-context-result.json.
<!-- SECTION:NOTES:END -->
