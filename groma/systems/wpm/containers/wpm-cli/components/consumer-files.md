---
type: C4 Component
title: Consumer filesystem IO
status: stable
groma:
  id: consumer-files
  parent: wpm-cli
  code:
    - scanner: typescript
      file: src/vnext/adapters/consumer-files.ts
description: Provides confined regular-byte capture and owned metadata writer reservations.
---

Shared filesystem effects support environment and external work adapters. Explicit path and identity checks reject static link escapes; these checks do not implement a sandbox.
