---
type: C4 Component
title: Portable work inspection
status: stable
groma:
  id: consumer
  parent: wpm-cli
  code:
    - scanner: typescript
      file: src/vnext/adapters/consumer.ts
      symbol: consumeRelease
description: Reads verified release operations and reports optional capability requirements.
---

Selects frozen package instances, operations and groups without author source or package execution. Prepared bytes and recipient capability attestations remain separate from native host qualification.
