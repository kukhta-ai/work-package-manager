---
type: C4 Component
title: Versioned equipment compilation
status: stable
groma:
  id: worker-equipment
  parent: wpm-cli
  code:
    - scanner: typescript
      file: src/vnext/adapters/equipment.ts
    - scanner: typescript
      file: src/vnext/core/equipment.ts
    - scanner: typescript
      file: src/vnext/adapters/environment-imports.ts
      symbol: resolveEnvironmentImports
description: Captures portable recipes and verifies encoded/decoded resources and frozen imports.
---

Authoring explicitly locks distribution identities and runtime dependencies. Releases reuse the package graph and deduplicate bounded resources; direct runtime imports compose files/tools without executing dependency operations.
