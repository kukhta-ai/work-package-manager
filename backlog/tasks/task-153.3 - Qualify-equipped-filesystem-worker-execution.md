---
id: TASK-153.3
title: Qualify equipped filesystem worker execution
status: In Progress
assignee: []
created_date: '2026-11-28T18:15:14Z'
updated_date: '2026-11-28T21:19:25Z'
labels: []
dependencies:
  - TASK-153.7
  - TASK-153.8
  - TASK-153.2
modified_files:
  - docs/vnext-consumer-qualification.md
parent_task_id: TASK-153
ordinal: 156000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A native executor uses a composed filesystem environment, real prepared APM context and supplied Backlog. Explicit loading and native discovery are distinct qualification outcomes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A native worker uses supplied Backlog and prepared context in an owned workspace, with actual loading mode recorded.
- [ ] #2 A replacement native worker continues the same task state without reinitializing it.
- [ ] #3 Operation evidence reaches the personal agent while parent permanent configuration remains unchanged.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [ ] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [ ] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Work-first implementation checkpoint on c568d36cec48da41b352d6440ed520ada5db71d4 plus the committed diff to follow. Source3 leaves retain graph2 envelope and legacy schemas1/2 behavior. Optional execution requirements, independent owned Composer, captured equipment resources/frozen runtime imports, direct/delegated revision-bound work and handoff/receipts are implemented. Native project/profile skills and self-contained Node24+ helper are emitted for Codex and Hermes.
Verification: quality:doctor and quality:fast passed; focused Consumer/core200/200, CLI help/bin12/12 and Hermes phase public CLI27/27 passed; lifecycle inventory headroom11/11 passed. Independent review corrected envelope/resource-path, ownership, evidence hashing, preflight/native-config/case aliases, Hermes CLI routing and lifecycle size/disk identity boundaries. Full current-revision quality:release and exact packed candidate are pending; previous partial CI failure is not a pass.
Native observations and byte-specific identities are in docs/vnext-consumer-qualification.md. Direct Codex and Hermes clean flows returned0; equipped filesystem worker/replacement retained TASK-1 and completed criterion1/1, while native child discovery remains unqualified. TASK-153.9 remains open; temporary overlays are deferred. Public distribution remains inactive. Next action: clean commit, final candidate preparation through quality:release, exact artifact verification and PR update.
<!-- SECTION:NOTES:END -->
