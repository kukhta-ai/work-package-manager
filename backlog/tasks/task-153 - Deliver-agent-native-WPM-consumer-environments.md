---
id: TASK-153
title: Deliver agent-native WPM consumer environments
status: In Progress
assignee: []
created_date: '2026-11-28T18:14:46Z'
updated_date: '2026-11-28T21:28:06Z'
labels: []
dependencies: []
modified_files:
  - docs/vnext-consumer.md
  - docs/vnext-consumer-feasibility.md
  - docs/vnext.md
  - docs/vnext-coverage.md
  - groma/systems/wpm/containers/wpm-cli/components/vnext-cli.md
  - groma/systems/wpm/containers/wpm-cli/components/vnext-contract.md
  - groma/systems/wpm/containers/wpm-cli/components/vnext-workspace.md
  - knip.json
  - package-lock.json
  - package.json
  - src/vnext/adapters/apm.ts
  - src/vnext/adapters/package-workspace.ts
  - src/vnext/adapters/releases.ts
  - src/vnext/adapters/workspace.ts
  - src/vnext/cli.ts
  - src/vnext/core/model.ts
  - src/vnext/core/worker-context.ts
  - src/vnext/release-cli.ts
  - test/unit/vnext/contract-boundaries.test.ts
  - .changeset/portable-consumer-environments.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer-commands.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer-files.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer-work.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer.md
  - groma/systems/wpm/containers/wpm-cli/components/environment-composer.md
  - groma/systems/wpm/containers/wpm-cli/components/execution.md
  - groma/systems/wpm/containers/wpm-cli/components/provision.md
  - groma/systems/wpm/containers/wpm-cli/components/worker-equipment.md
  - scripts/build-consumer.mjs
  - src/vnext/adapters/consumer-files.ts
  - src/vnext/adapters/consumer-work.ts
  - src/vnext/adapters/consumer.ts
  - src/vnext/adapters/environment-imports.ts
  - src/vnext/adapters/environment.ts
  - src/vnext/adapters/equipment.ts
  - src/vnext/adapters/provision.ts
  - src/vnext/consumer-cli.ts
  - src/vnext/core/environment.ts
  - src/vnext/core/equipment.ts
  - src/vnext/core/execution.ts
  - src/vnext/helper.ts
  - templates/consumer/SKILL.md
  - templates/consumer/codex.md
  - templates/consumer/hermes.md
  - test/integration/consumer-environment.test.ts
  - test/integration/consumer-imports.test.ts
  - test/integration/consumer-work.test.ts
  - test/unit/vnext/consumer-boundaries.test.ts
  - test/unit/vnext/consumer.test.ts
  - docs/vnext-consumer-qualification.md
  - quality/mutation-waivers.json
  - test/integration/cli.bin.test.ts
priority: high
ordinal: 153000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Work-first Consumer: portable operations execute directly or through native delegation. Setup provisioning and owned filesystem composition are independent optional capabilities. Native discovery is qualified only for operations requiring it.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Plain packages can be consumed directly without APM, an additional worker or a custom POV.
- [ ] #2 Optional setups supply verified resources and tools in an owned environment without overwriting user state.
- [ ] #3 Direct and delegated operation results survive handoff with revision-bound assignments and evidence.
- [ ] #4 Unsupported native requirements stop only affected operations and never receive an invented native-ready verdict.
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

Approved revised work-first plan from /workspace/active/wpm-pov-discussion.html: package consumption required; setup, composer and delegation independent optional capabilities. Native-cwd limitation gates only operations requiring it. Implement direct consumption, standalone Composer, schema3/toolchains and persistent work; overlays deferred after base Consumer. Base revision c568d36. Existing native evidence retained.

Work-first implementation checkpoint on c568d36cec48da41b352d6440ed520ada5db71d4 plus the committed diff to follow. Source3 leaves retain graph2 envelope and legacy schemas1/2 behavior. Optional execution requirements, independent owned Composer, captured equipment resources/frozen runtime imports, direct/delegated revision-bound work and handoff/receipts are implemented. Native project/profile skills and self-contained Node24+ helper are emitted for Codex and Hermes.
Verification: quality:doctor and quality:fast passed; focused Consumer/core200/200, CLI help/bin12/12 and Hermes phase public CLI27/27 passed; lifecycle inventory headroom11/11 passed. Independent review corrected envelope/resource-path, ownership, evidence hashing, preflight/native-config/case aliases, Hermes CLI routing and lifecycle size/disk identity boundaries. Full current-revision quality:release and exact packed candidate are pending; previous partial CI failure is not a pass.
Native observations and byte-specific identities are in docs/vnext-consumer-qualification.md. Direct Codex and Hermes clean flows returned0; equipped filesystem worker/replacement retained TASK-1 and completed criterion1/1, while native child discovery remains unqualified. TASK-153.9 remains open; temporary overlays are deferred. Public distribution remains inactive. Next action: clean commit, final candidate preparation through quality:release, exact artifact verification and PR update.

Candidate1a113b8 was intentionally interrupted during full Vitest after accepted mutation1727/unreviewed0 because repeated consumer:build exposed EEXIST at Codex manifest directory. It is not a successful candidate. Builder now creates that directory idempotently; two actual repeat builds passed and emitted identical codex/hermes helper SHA256 f68480280c7814bf000cc4c54cd7f1b52fe8ff324e15436ee3c56ee5848a8205. Next action: fresh clean revision and complete candidate:prepare/full quality:release without reducing scope.
<!-- SECTION:NOTES:END -->
