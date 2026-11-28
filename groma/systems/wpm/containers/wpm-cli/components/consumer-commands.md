---
type: C4 Component
title: Consumer command surface
status: stable
groma:
  id: consumer-commands
  parent: wpm-cli
  code:
    - scanner: typescript
      file: src/vnext/consumer-cli.ts
      symbol: registerConsumerCommands
    - scanner: typescript
      file: src/vnext/helper.ts
description: Exposes shared package, setup, environment and work commands.
---

The existing WPM frontend and self-contained helper share one deterministic command surface. Native agents retain all orchestration, authentication and model ownership.

## Derived relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [src/vnext/consumer-cli.ts](../../../../../../src/vnext/consumer-cli.ts) | [src/cli.ts](../../../../../../src/cli.ts) | Invokes supplied callback: write | typescript |

## Relationships

| Source | Target | Description | Technology |
| --- | --- | --- | --- |
| [src/vnext/consumer-cli.ts](../../../../../../src/vnext/consumer-cli.ts) | [src/vnext/adapters/consumer.ts](../../../../../../src/vnext/adapters/consumer.ts) | Inspects portable work | TypeScript calls |
| [src/vnext/consumer-cli.ts](../../../../../../src/vnext/consumer-cli.ts) | [src/vnext/adapters/environment.ts](../../../../../../src/vnext/adapters/environment.ts) | Composes owned environments | TypeScript calls |
| [src/vnext/consumer-cli.ts](../../../../../../src/vnext/consumer-cli.ts) | [src/vnext/adapters/provision.ts](../../../../../../src/vnext/adapters/provision.ts) | Prepares optional equipment | TypeScript calls |
| [src/vnext/consumer-cli.ts](../../../../../../src/vnext/consumer-cli.ts) | [src/vnext/adapters/consumer-work.ts](../../../../../../src/vnext/adapters/consumer-work.ts) | Records external work | TypeScript calls |
