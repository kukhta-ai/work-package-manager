---
id: TASK-153.8
title: Compose owned filesystem environments independently of work packages
status: In Progress
assignee: []
created_date: '2026-11-28T19:59:54Z'
updated_date: '2026-11-28T21:19:26Z'
labels: []
dependencies: []
references:
  - environment-composer
  - consumer-files
modified_files:
  - .changeset/portable-consumer-environments.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer-files.md
  - groma/systems/wpm/containers/wpm-cli/components/environment-composer.md
  - src/vnext/adapters/consumer-files.ts
  - src/vnext/adapters/environment-imports.ts
  - src/vnext/adapters/environment.ts
  - src/vnext/consumer-cli.ts
  - src/vnext/core/environment.ts
  - test/integration/consumer-environment.test.ts
  - test/unit/vnext/consumer.test.ts
  - docs/vnext-consumer-qualification.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer-commands.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer-work.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer.md
  - groma/systems/wpm/containers/wpm-cli/components/execution.md
  - groma/systems/wpm/containers/wpm-cli/components/provision.md
  - groma/systems/wpm/containers/wpm-cli/components/worker-equipment.md
  - scripts/build-consumer.mjs
  - src/vnext/adapters/consumer-work.ts
  - src/vnext/adapters/consumer.ts
  - src/vnext/adapters/equipment.ts
  - src/vnext/adapters/provision.ts
  - src/vnext/core/equipment.ts
  - src/vnext/core/execution.ts
  - src/vnext/helper.ts
  - templates/consumer/SKILL.md
  - templates/consumer/codex.md
  - templates/consumer/hermes.md
  - test/integration/consumer-imports.test.ts
  - test/integration/consumer-work.test.ts
  - test/unit/vnext/consumer-boundaries.test.ts
  - docs/vnext-consumer-feasibility.md
  - docs/vnext-consumer.md
  - docs/vnext-coverage.md
  - docs/vnext.md
  - groma/systems/wpm/containers/wpm-cli/components/vnext-cli.md
  - groma/systems/wpm/containers/wpm-cli/components/vnext-contract.md
  - groma/systems/wpm/containers/wpm-cli/components/vnext-workspace.md
  - knip.json
  - package-lock.json
  - package.json
  - quality/mutation-waivers.json
  - src/vnext/adapters/apm.ts
  - src/vnext/adapters/package-workspace.ts
  - src/vnext/adapters/releases.ts
  - src/vnext/adapters/workspace.ts
  - src/vnext/cli.ts
  - src/vnext/core/model.ts
  - src/vnext/core/worker-context.ts
  - src/vnext/release-cli.ts
  - test/integration/cli.bin.test.ts
  - test/unit/vnext/contract-boundaries.test.ts
parent_task_id: TASK-153
ordinal: 161000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Approved local resources can be linked, copied, generated or referenced in a separate or nested environment.
- [ ] #2 Conflicts fail before writes; retries preserve mutable state and detach preserves external resources and changed files.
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
