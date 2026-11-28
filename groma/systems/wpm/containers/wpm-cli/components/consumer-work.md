---
type: C4 Component
title: External work ledger
status: stable
groma:
  id: consumer-work
  parent: wpm-cli
  code:
    - scanner: typescript
      file: src/vnext/adapters/consumer-work.ts
      symbol: ConsumerWork
description: Persists direct and delegated assignments, handoffs and digest-bound receipts.
---

Revision checks serialize changes. Native agents own execution; handoff preserves working state and rejects late receipts. Internal task managers remain separate.

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [src/vnext/adapters/consumer-work.ts](../../../../../../src/vnext/adapters/consumer-work.ts) | [src/vnext/core/execution.ts](../../../../../../src/vnext/core/execution.ts) | Checks operation requirements | TypeScript calls |
| [src/vnext/adapters/consumer-work.ts](../../../../../../src/vnext/adapters/consumer-work.ts) | [src/vnext/adapters/consumer-files.ts](../../../../../../src/vnext/adapters/consumer-files.ts) | Serializes work mutations | TypeScript calls |
