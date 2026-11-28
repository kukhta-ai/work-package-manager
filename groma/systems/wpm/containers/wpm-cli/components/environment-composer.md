---
type: C4 Component
title: Owned environment composition
status: stable
groma:
  id: environment-composer
  parent: wpm-cli
  code:
    - scanner: typescript
      file: src/vnext/adapters/environment.ts
      symbol: EnvironmentComposer
    - scanner: typescript
      file: src/vnext/core/environment.ts
description: Composes approved local filesystem resources independently of packages and agent sessions.
---

Preflights recipient specifications, records ownership before effects, preserves mutable state on retry, and detaches unchanged owned content without following link targets.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [src/vnext/adapters/environment.ts](../../../../../../src/vnext/adapters/environment.ts) | [src/vnext/adapters/consumer-files.ts](../../../../../../src/vnext/adapters/consumer-files.ts) | Captures confined state | TypeScript calls |
