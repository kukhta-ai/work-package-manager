---
id: TASK-154
title: Resume package work without replay and verify portable review capture
status: In Progress
assignee: []
created_date: '2026-12-14T10:41:27Z'
updated_date: '2026-12-14T10:46:14Z'
labels: []
dependencies: []
references:
  - src/vnext/adapters/consumer-work.ts
  - src/vnext/adapters/consumer.ts
modified_files:
  - docs/vnext-consumer.md
  - package-lock.json
  - package.json
  - src/vnext/adapters/consumer-work.ts
  - src/vnext/adapters/consumer.ts
  - templates/consumer/SKILL.md
  - test/integration/consumer-imports.test.ts
  - test/integration/consumer-work.test.ts
  - test/integration/vnext-release-review.test.ts
ordinal: 163000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Previously completed operations cannot be silently reassigned or substituted with external claims
- [x] #2 Latest failed attempts prevent dependent actions until verified
- [ ] #3 Windows and POSIX exercise rejection of changed ancestors without renaming a locked directory
- [x] #4 A graph consumer can discover every frozen instance and dependency without loading all operation bodies
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Typechecks clean (tsc --noEmit) and Biome clean (biome ci)
- [ ] #2 Tests added and green (vitest): unit for pure logic, integration where it touches ports
- [ ] #3 Public functions documented; no dead code; the core import-boundary rule is not violated
<!-- DOD:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Base 7928afc. Independent review confirmed prerequisite and replay issues and reviewed the patch. Restored missing local SDK dependencies using the pinned Bun inputs. quality:doctor and quality:fast passed. 65 focused assertions passed on Linux. Windows confirmation depends on GitHub CI. See TASK-145 platform fixture correction on PR #8 (0f35fa1 equivalent to 88ed8ed).

Local quality:ci OSV flagged cross-spawn 7.0.6 and minimatch 11.0.1. Updated overrides to 7.1.2 and 11.0.13 within compatible majors, keeping scanner policy intact. Retesting.
<!-- SECTION:NOTES:END -->
