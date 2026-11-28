---
id: TASK-153
title: Deliver agent-native WPM consumer environments
status: In Progress
assignee: []
created_date: '2026-11-28T18:14:46Z'
updated_date: '2026-11-28T19:19:12Z'
labels: []
dependencies: []
modified_files:
  - docs/vnext-consumer.md
  - docs/vnext-consumer-feasibility.md
  - docs/vnext.md
  - docs/vnext-coverage.md
priority: high
ordinal: 153000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Approved Consumer plan: existing agents own orchestration; WPM delivers portable work and equipped worker environments. Codex and Hermes are the initial clients. Native POV is the product gate; bootstrap does not substitute for it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A native worker discovers packaged context and uses packaged Backlog.md in a separate persistent workspace.
- [ ] #2 Codex and Hermes return the external operation result to the personal agent without changing permanent parent configuration.
- [ ] #3 Existing portable releases remain readable without the consumer plugin.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [ ] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [ ] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Approved architecture recorded in docs/vnext-consumer.md; coverage map distinguishes planned schema3 and client commands from current behavior. Native POV gate is unsatisfied for reviewed Codex/Hermes routes. Tasks 153.3-153.6 remain pending; do not build an execution engine or count bootstrap as native completion. Child task153.1 records reproducible source/schema inspection and live current-harness negative evidence; 153.2 records partial real APM packaging.

Checkpoint d464993 passed full quality:ci. Live authorized VPS Hermes profile delegation confirms skill discovery/result return but parent cwd persists in host callback and worker result. Full consumer remains unimplemented; follow concrete host integration request in docs/vnext-consumer-feasibility.md before tasks153.3-153.6. Draft PR12 records checkpoint only.
<!-- SECTION:NOTES:END -->
