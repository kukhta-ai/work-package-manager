# Consumer and equipped worker environments

Status: approved direction, native-feasibility checkpoint. The consumer is not implemented or
release-qualified. Source/compiled schema 3 and environment CLI commands below are planned, not accepted
by the current CLI. Existing source/release contracts remain unchanged.

## Ownership

WPM delivers portable work and the environment needed to perform it. The user's existing Personal Agent
owns intent interpretation, operation selection, consent, native delegation and semantic acceptance.
The native harness owns authorization, sessions, discovery, communication and worker termination.

The Consumer Plugin provides common and host-specific skills plus minimal deterministic mechanisms:
release verification, prerequisite resolution, environment preparation, external work records and
receipt structure validation. It has no reasoning loop, session scheduler or automatic retry engine.
It does not require a global WPM CLI. APM is a build-time context composer, not a recipient prerequisite.

Backlog.md, Groma, BMAD or another workflow may be supplied by a package. These are worker dependencies,
independent of the authoring toolchain and consumer infrastructure. WPM records external operations;
the supplied task manager owns internal tasks. No bidirectional task synchronization is introduced.
The target environment is separate from both the package and the worker workspace.

## Worker Environment contract

A setup recipe includes prepared context, toolchain, workspace template, workflow and requirements.
The first implementation supports vendored and explicitly provided tools. Network resolution and
agent-provisioned tools remain future capabilities, with unsupported modes rejected explicitly.

Source schema 3 will refer to version-1 environment recipes and toolchain locks. Compiled contract 3
will represent one root, its package instances, environment descriptors and a shared resource pool.
Existing source and compiled contracts 1/2 remain readable without automatic migration; packages not
using environment features retain their current build representation.

Recipes import toolchain/workspace components explicitly by direct runtime dependency alias and setup
name, against the frozen package graph. Conflicting files and environment-import cycles fail. Package
inclusion never executes operations. APM composes context during authoring; the consumer does not merge
arbitrary native configuration. Dev dependencies cannot supply recipient resources.

The lock binds exact versions, platform variants, distribution provenance, file hashes, runtime
dependencies and entrypoints. Vendored files use identity or gzip encoding with encoded/decoded
hashes and sizes. Shared blobs are deduplicated. The outer release retains its 64 MiB uncompressed
limit; decoded resources are independently bounded at 256 MiB per file and 512 MiB per environment.
Nested archives do not implicitly expand. Execution bits apply only to declared owned entrypoints
after execution authorization. Integrity is not publisher trust.

The measured Linux ARM64 Backlog.md 1.57.4 binary is 126,667,768 bytes; gzip level 6 produces 58,324,722
bytes. A single-platform equipped fixture can therefore fit the existing outer limit without raising
it. Build must calculate the actual complete inventory; this observation does not guarantee arbitrary
multi-platform or multi-tool packages fit. Prepare reports required disk space before writing.

Planned author surface:

- `worker-setup environment init/view/check/lock <setup>`;
- explicit `hermes` support in the existing APM preparation phases;
- `release build --platform <platform>` when supplying platform-dependent tools.

Ordinary check/build do not install tools or execute packaged code. A starter worker backlog is
explicit authored runtime material, never a copy of `.wpm-source/backlog`. Repository developer skills
and private state remain excluded. Tool versions are independent of WPM/APM versions.

## Consumer behavior

The Consumer Skill combines the user's existing request with package inspection. Consent binds the
package digest, selected work, target, constraints and allowed effects; it does not require every
implementation step to be known before the worker investigates the target. Existing authorization is
reused. New effects outside that intent require a handoff to the Personal Agent.

Immutable package bytes, prepared context and mutable workspace have separate ownership. Workspace
templates initialize fresh owned state and never overwrite an existing worker backlog on resume.
Tools are exposed only to the worker environment. Secrets remain host/runtime references, not copied
credentials. A cwd is not a sandbox, prepared files are not proof of native discovery, and MCP
configuration is not authentication.

The external Work Instance records package/operation identities, intent, permissions, environment
versions, mutable workspace locations, assignment IDs, handoffs, receipts and evidence. Native session
handles are optional opaque references. Atomic writes and revision checks prevent conflicting state;
late receipts from superseded assignments are not accepted automatically. A new worker can reuse the
same working backlog. WPM does not restart external actions after a crash or promise rollback.

Sequential execution is the first qualification fixture, not a format invariant. Different assignments
and receipts can coexist; native orchestration and target-write conflicts remain explicit. Update/repair
may reference previous receipts. Readable operations and bootstrap instructions preserve utility without
the plugin. Bootstrap and manual opening are compatibility modes, not equivalent native qualification.

## Delivery and implementation order

1. Inspect native capabilities on exact Codex/Hermes versions and perform a bounded native probe.
2. Verify APM 0.39.0 plugin packaging and determine native overlay/runtime delivery in isolated fixtures.
3. Prove a real WPM/APM package whose native worker discovers a new skill and uses supplied Backlog.md.
4. Stabilize environment contracts, import composition and authoring/release interfaces.
5. Add persistent external records, workspace-preserving replacement and handoff/recovery.
6. Independently review and qualify the actual installed plugins on each supported harness/platform.

Common and host-specific consumer skills are the primary orchestration adapter. Hermes-specific code
may use public extension points without reimplementing its lifecycle. Registering a trusted plugin's
capabilities is distinct from a work package changing the user's permanent settings.

APM has two build pipelines: consumer plugin composition and worker-context preparation. The initial
helper representation is bundled JavaScript using a qualified host runtime or a private bundled
runtime; Bun/SEA are candidates, not contract requirements. APM output ownership remains separate from
thin native overlays. No APM `pack --target` dependency is introduced.

The native POV gate is architectural: if neither reviewed host route supports a separate native worker
workspace with fresh discovery, execution-layer development stops for a host API change. A standalone
primary thread, shell `cd`, explicit Markdown loading or an independent `codex exec` process cannot
close the gate. See [the checkpoint](vnext-consumer-feasibility.md).
