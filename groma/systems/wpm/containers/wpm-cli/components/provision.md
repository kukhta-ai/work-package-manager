---
type: C4 Component
title: Recipient setup provisioning
status: stable
groma:
  id: provision
  parent: wpm-cli
  code:
    - scanner: typescript
      file: src/vnext/adapters/provision.ts
      symbol: provisionSetup
description: Verifies and stages prepared package resources before filesystem composition.
---

Platform-specific vendored tools and recipient-provided bindings are resolved without installation or execution. Prepared context does not certify native discovery or connection authentication.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [src/vnext/adapters/provision.ts](../../../../../../src/vnext/adapters/provision.ts) | [src/vnext/adapters/environment.ts](../../../../../../src/vnext/adapters/environment.ts) | Materializes prepared composition | TypeScript calls |
| [src/vnext/adapters/provision.ts](../../../../../../src/vnext/adapters/provision.ts) | [src/vnext/adapters/environment-imports.ts](../../../../../../src/vnext/adapters/environment-imports.ts) | Resolves frozen equipment | TypeScript calls |
