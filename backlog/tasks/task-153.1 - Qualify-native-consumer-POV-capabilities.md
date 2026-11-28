---
id: TASK-153.1
title: Qualify native consumer POV capabilities
status: Done
assignee: []
created_date: '2026-11-28T18:15:13Z'
updated_date: '2026-11-28T19:19:40Z'
labels: []
dependencies:
  - TASK-152
modified_files:
  - scripts/qualify-consumer-pov.mjs
  - quality/consumer-pov-sources.json
  - test/integration/consumer-pov-qualification.test.ts
  - docs/vnext-consumer.md
  - docs/vnext-consumer-feasibility.md
  - docs/vnext.md
  - docs/vnext-coverage.md
parent_task_id: TASK-153
ordinal: 154000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A qualification record distinguishes native discovery from bootstrap and static configuration.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Codex and Hermes capability results identify exact client/source versions and reproducible observations.
- [x] #2 A host without a separate native worker POV cannot receive a native-ready verdict.
- [x] #3 The next required host API change is explicit when native POV cannot be established.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [x] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [x] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Baseline e6c3706391af592c01257d308af4e8d912f2a297. quality:doctor passed. Live current-harness child started in parent cwd and did not receive the separate POV skill. Exact Codex 0.171.0 source ccf9be8cc458bd6b8336fe84d68d8893f2691a5e forces parent cwd; generated primary-thread cwd schema does not qualify a delegated child. Exact Hermes source 4957e8e4e95502c23a92d3731efb603b91b2b473 rejects working_directory before construction; isolated source-contract probe executed without model/auth. Local Hermes launcher target missing; preserved. Native gate unsatisfied. Reproduction and host API requirements: docs/vnext-consumer-feasibility.md. Further execution-layer work stops at the approved checkpoint; verify scripts/tests and independent review before closing the inspection task.

Independent wpm-repo-review found Python namespace package shadowing; fixed with -I -S -B, generated trusted empty package initializers and imported-module path checks. Reviewer independently confirmed the fix and repeated the regular-package shadow regression. Focused qualification tests:8/8 passed; corrected real pinned-source probe exit2 (inspection complete, native gate unsatisfied), never a native qualification pass. Groma inspection reports scripts/ excluded by existing map policy; no product module moves/map edits performed. Full quality:ci remains next before inspection closeout.

Additional public Hermes candidate: delegation-provider profile routes scope child construction/execution to profile-owned skills, credentials and terminal policy. Pinned upstream terminal_scope/runtime_cwd source indicates profile-scoped cwd; this route is not disproven by the lifecycle working_directory rejection. Next live experiment needs a working configured Hermes/profile (current launcher target missing; standard home has no config/auth/profile). Asked user for existing executable/profile without secrets. Upstream API change is conditional on public routes failing, not yet proven universally necessary. Execution layer remains gated pending this experiment.

Live authorized VPS demo1 experiment on installed Hermes v0.23.0 / source 2bd378ed1b8d6bf2192cb26e0a55ff3091e6bd19 (pre-existing modified fork), Python3.14.9, SDK2.54.0. Used fresh native parent/worker profiles and existing openai-codex authorization without copying credentials. Verified valid public plugin registration before model. Native delegate_task returned a correct worker skill marker, but both host section callback and actual final pwd reported the parent workspace. Guard rejected prepared context; full native POV fails. Initial invalid plugin fixtures are excluded from verdict. Source-scope test reproduces inherited session-cwd precedence. Concrete host-owned workspace/context API request and provenance/permissions/cancellation checks documented in docs/vnext-consumer-feasibility.md. Execution layer stays gated; next action is host integration then live POV retest.

Full quality:ci passed on d464993c1e407b7001a65bf91312713ac0c5abbc:184 test files,2792 passed tests,two existing host-specific skips; all required type/style/architecture/security/mutation bands passed. agents:check and focused8/8 passed; independent Python isolation review confirmed. No candidate/quality:release claim. Operational limitation: a diagnostic native bootstrap import triggered pre-existing dependency/UI follow-up; failed UI builds interrupted by exact own PID. Generated dependencies may have changed. Root config digest/source HEAD unchanged; gateway retained PID808. Later native invocations disable lazy installs per process. Raw controlled transcripts retained ignored in .quality/consumer-spike/vps-native-evidence.json. Draft PR12.

Inspection complete, not equipped-consumer delivery. Independent final evidence review confirms actual delegate_task trace, correct worker skill marker, parent cwd in host callback/final result, rejected context and appropriately scoped verdict; no material findings. Six owned profiles deleted with native lifecycle (tombstones retained), recorded fixtures removed after evidence capture. User profile retained, source/config unchanged, gateway PID808 and relay active, login HTTP200 after cleanup. Follow-up remains host integration and new native POV proof.
<!-- SECTION:NOTES:END -->
