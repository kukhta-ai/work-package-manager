---
id: TASK-153.2
title: Prove APM consumer plugin packaging
status: Done
assignee: []
created_date: '2026-11-28T18:15:13Z'
updated_date: '2026-11-28T21:48:31Z'
labels: []
dependencies:
  - TASK-153.1
references:
  - consumer-commands
modified_files:
  - docs/vnext-consumer-feasibility.md
  - docs/vnext-consumer.md
  - knip.json
  - package-lock.json
  - package.json
  - groma/systems/wpm/containers/wpm-cli/components/consumer.md
  - scripts/build-consumer.mjs
  - src/vnext/helper.ts
  - templates/consumer/SKILL.md
  - templates/consumer/codex.md
  - templates/consumer/hermes.md
  - .changeset/portable-consumer-environments.md
  - docs/vnext-consumer-qualification.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer-commands.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer-files.md
  - groma/systems/wpm/containers/wpm-cli/components/consumer-work.md
  - groma/systems/wpm/containers/wpm-cli/components/environment-composer.md
  - groma/systems/wpm/containers/wpm-cli/components/execution.md
  - groma/systems/wpm/containers/wpm-cli/components/provision.md
  - groma/systems/wpm/containers/wpm-cli/components/worker-equipment.md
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
  - test/integration/consumer-environment.test.ts
  - test/integration/consumer-imports.test.ts
  - test/integration/consumer-work.test.ts
  - test/unit/vnext/consumer-boundaries.test.ts
  - test/unit/vnext/consumer.test.ts
  - docs/vnext-coverage.md
  - docs/vnext.md
  - groma/systems/wpm/containers/wpm-cli/components/vnext-cli.md
  - groma/systems/wpm/containers/wpm-cli/components/vnext-contract.md
  - groma/systems/wpm/containers/wpm-cli/components/vnext-workspace.md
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
  - test/integration/vnext-apm-workers.test.ts
parent_task_id: TASK-153
ordinal: 155000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Consumer plugins carry common skills and minimal host integration through verified APM packaging.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The installed plugin exposes its consumer skill and helper without a global WPM CLI.
- [x] #2 APM-generated components and native overlays have separate recorded ownership.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [x] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [x] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Baseline e6c3706391af592c01257d308af4e8d912f2a297. Partial packaging spike: reviewed APM0.39.0 distribution reverified (entry94c45665833ea998977f9e723358dfdf35841c94ce8d26d842ece586052303d0, distribution67045aa213fd8e2a9b4365f797b14d114dee39c5367cb9de3b63f161ef5bf3bb). Real lock/pack includes common and target skill bundles plus helper resources. Codex native manifest generated outside default bundle; eventual assembler must inventory the overlay separately. Empty Hermes install target accepts --target hermes but does not qualify compilation/discovery. Raw fixtures ignored under .quality/consumer-spike/apm. Native installation/runtime delivery and real Hermes context remain pending. Architectural gate from TASK-153.1 prevents proceeding to execution-layer development.

Additional real APM Hermes preparation succeeded with nonempty local context: lock; install --target hermes --only apm --no-frozen; compile --target hermes. Generated AGENTS.md and .agents/skills/pov-marker/SKILL.md verified present. This is APM-generated artifact evidence, not WPM Hermes adapter support or native discovery. Raw commands/results: .quality/consumer-spike/apm/hermes-context-result.json.

Work-first implementation checkpoint on c568d36cec48da41b352d6440ed520ada5db71d4 plus the committed diff to follow. Source3 leaves retain graph2 envelope and legacy schemas1/2 behavior. Optional execution requirements, independent owned Composer, captured equipment resources/frozen runtime imports, direct/delegated revision-bound work and handoff/receipts are implemented. Native project/profile skills and self-contained Node24+ helper are emitted for Codex and Hermes.
Verification: quality:doctor and quality:fast passed; focused Consumer/core200/200, CLI help/bin12/12 and Hermes phase public CLI27/27 passed; lifecycle inventory headroom11/11 passed. Independent review corrected envelope/resource-path, ownership, evidence hashing, preflight/native-config/case aliases, Hermes CLI routing and lifecycle size/disk identity boundaries. Full current-revision quality:release and exact packed candidate are pending; previous partial CI failure is not a pass.
Native observations and byte-specific identities are in docs/vnext-consumer-qualification.md. Direct Codex and Hermes clean flows returned0; equipped filesystem worker/replacement retained TASK-1 and completed criterion1/1, while native child discovery remains unqualified. TASK-153.9 remains open; temporary overlays are deferred. Public distribution remains inactive. Next action: clean commit, final candidate preparation through quality:release, exact artifact verification and PR update.

Candidate1a113b8 was intentionally interrupted during full Vitest after accepted mutation1727/unreviewed0 because repeated consumer:build exposed EEXIST at Codex manifest directory. It is not a successful candidate. Builder now creates that directory idempotently; two actual repeat builds passed and emitted identical codex/hermes helper SHA256 f68480280c7814bf000cc4c54cd7f1b52fe8ff324e15436ee3c56ee5848a8205. Next action: fresh clean revision and complete candidate:prepare/full quality:release without reducing scope.

Final qualified code source: e7fd650aa0c5088edcbbadbd4ff20aa32741eb67. Private candidate sha256:afd7ec8741efe0f432dfb9d131331640fe381b03b30dbc139422d17a1c93139d; archive sha256:763086b61f0b6408d3e762dd93765cf201c3f82117f8159cc1fb6ff92d39a602, 1,216,204 bytes. Actual preparation command: PATH="/workspace/active/work-package-manager/.quality/groma-runtime/builds/build-cTMuIH/tools:$PATH" .quality/groma-runtime/builds/build-cTMuIH/tools/node scripts/candidate.mjs prepare --output /workspace/active/wpm-consumer-candidate-e7fd650-20261128 --notes .changeset/portable-consumer-environments.md --npm-cache-archive .quality/authoring-peer/backlog.md-linux-arm64-1.57.4.tgz --peer-archive .quality/authoring-peer/backlog.md-1.57.4.tgz
Verification command: .quality/groma-runtime/builds/build-cTMuIH/tools/node scripts/candidate.mjs verify --output /workspace/active/wpm-consumer-candidate-e7fd650-20261128. Both passed. Preparation ran the complete quality:release band on clean committed source: 189 files, 2900 passing tests; only two pre-existing inactive platform cases (Windows native publication, non-Linux cleanup rejection). No missing-tool or missing-build skip. Mutation1727/99.8818%, NoCoverage0/Ignored0/unreviewed0 with the same two exact reviewed equivalence dispositions. Producer npm ci, archive boundary, strict publint and fresh packed installation with Backlog1.57.4 all passed. Host/runtime matrix outside Linux ARM64 remains separate CI evidence.
Both archive helpers SHA256 f68480280c7814bf000cc4c54cd7f1b52fe8ff324e15436ee3c56ee5848a8205 match successful direct Codex0.171.0 and Hermes0.23.0 native skill runs and real APM0.39.0 lock/pack. Native Codex marketplace installation also passed separately. Hermes exact-helper12-turn run returned1 despite completed receipt/all tool calls successful; fresh16-turn run returned0 in56.4sec and revision2. Original failure retained without invented clean-pass or exit-cause claim. No approval-policy or credential change. Native cleanup removed both owned profiles/workspaces, preserved existing user profile/root config/source HEAD, active services, gatewayPID808 and /login200.
Equipped filesystem worker/replacement retained the same TASK-1, checked criterion1/1 and completed it; late former receipt rejected. Full native child discovery remains TASK-153.9, and temporary overlays remain deferred by decision. Completed status covers the approved work-first base; these follow-ups remain open. Canonical details: docs/vnext-consumer-qualification.md. Raw logs remain ignored under .quality/consumer-spike; candidate outside checkout. Public distribution inactive. Next action: independent human PR/candidate review; no merge/tag/publication authorized. Subsequent closeout commit changes only documentation and task status, not the candidate source binding.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Approved work-first scope implemented and qualified on exact source e7fd650aa0c5088edcbbadbd4ff20aa32741eb67. See docs/vnext-consumer-qualification.md for immutable candidate, native observations and remaining full-native/overlay boundaries.
<!-- SECTION:FINAL_SUMMARY:END -->
