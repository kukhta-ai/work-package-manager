# Consumer: portable work and optional environments

Status: work-first Consumer implemented and privately qualified at code revision `e7fd650`; exact candidate and host evidence are recorded in [qualification](vnext-consumer-qualification.md). Source schemas 1/2 and existing releases remain
supported; their setup semantics are unchanged. Capability qualification is specific to host/runtime
and scenario. A native-cwd limitation does not block plain consumption or filesystem composition.

## Ownership and optional capabilities

An operation describes work and observable acceptance criteria. Setup supplies additional means;
an executor performs the work; a filesystem environment organizes resources. None implies the others.
An operation without setup is a complete package operation. Omitted setup inherits the explicit default;
`setup: null` disables inheritance. The personal agent chooses direct execution and/or native delegation
within the operation requirements and existing user authorization.

Consumer capabilities are independent: package consumption is the base, while setup provisioning,
filesystem composition and native delegation are optional. The host owns models, authentication,
sessions, permissions, communication, cancellation and termination. WPM has no reasoning loop,
scheduler, autonomous retry or rollback engine. Backlog.md owns internal tasks; the external work ledger
tracks package operations and results without synchronizing a second copy of task content.

The bundled Codex/Hermes consumer skill and self-contained JavaScript helper are emitted under
`dist/consumer/<host>/skills/wpm-consumer/`. The Codex layout also has its native plugin manifest.
The helper requires an existing Node.js 24+ runtime and neither global WPM nor recipient APM.
Native installation/discovery is a separate qualification; emitting a directory does not prove it.
The equivalent development frontend is `wpm vnext consumer`.

## Package consumption and execution constraints

`package inspect/verify <artifact> [--operation <id> | --group <id>] [--instance <id>]` reads verified
TGZ/ZIP/directory releases without authoring source or executing content. Integrity and publisher trust
remain distinct. A group selects operations; prerequisite completion is recorded independently.

Source schema 3 adds optional operation `requirements`: `independent`, `workspace: dedicated`,
`nativeContext`, and named `tools`. Author with `operation requirements <id> --file <json>`; omission
views the declaration, `--clear` removes it. Existing schemas reject these new fields. No spawn commands,
model configuration or mandatory execution-mode enumeration enter the portable source.

Requirements are checked per operation. Prepared files do not imply native discovery; capability flags
are explicit recipient attestations, not WPM certification of host behavior. A dedicated assignment
workspace must be an existing ready owned composition. Independent executors cannot be the personal
agent or the actor that completed prerequisite work. Unsupported requirements stop that operation;
there is no silent downgrade to manual context loading.

Compiled schema-3 leaves reuse the existing schema-2 frozen graph envelope and its namespace/inventory
validation. This avoids changing graph resolution or migrating existing package identities. Only new
source features emit a schema-3 leaf; plain packages retain their existing representation.

## Environment Composer

The Composer works with a work package or with recipient-selected local resources alone:

```sh
node <skill>/scripts/helper.mjs --root <new-environment> env plan --spec <json>
node <skill>/scripts/helper.mjs --root <new-environment> env apply --spec <json>
node <skill>/scripts/helper.mjs --root <environment> env inspect
node <skill>/scripts/helper.mjs --root <environment> env verify
node <skill>/scripts/helper.mjs --root <environment> env detach
```

The version-1 spec contains explicit canonical `approvedRoots` and entries with portable `destination`,
`mode`, and mode-specific `source` or `contents`. Modes are `link`, `copy`, `generate`, `reference`,
`directory`. Generate writes supplied text; it never executes a generator. Source paths and access
approval come from the recipient, not the package. The chosen root is new or an exact owned composition.
Separate and nested environments are supported; attaching to an existing discovery directory is not.

Local links may expose approved repositories, documents and tools without copying. Skills/instructions
can be copied where native link support is unknown. A starter backlog is copied into mutable private
state, never linked to its immutable template. Symlinks do not impose read-only access, isolation or
permission to escape a sandbox. Package archives continue to reject symlinks and local absolute paths.

Preflight rejects collisions, unsafe paths, source links and existing foreign roots before application.
The inventory records the exact spec and planned content before file creation. Interrupted application
resumes only against the same spec and unchanged sources. Reapplication of a ready composition preserves
mutable files. Writers serialize through an explicit reservation; an interrupted reservation requires
inspection, not automatic deletion. Detach removes only unchanged owned files/links, never follows a
link to delete its target, and retains changed files, foreign content and nonempty directories.

`inspect/verify` report filesystem state separately from native context. Explicitly reading a nested
AGENTS.md and choosing a tool workdir is an allowed filesystem-POV mode when the operation permits it.
It is not a claim that the harness changed its session root or discovered skills natively.

## Equipped setup and resources

`worker-setup environment init/view/check/lock <setup>` manages a version-1 optional equipment recipe
referenced by the schema-3 setup definition. It declares mutable file templates, generated text,
direct runtime dependency setup imports and named tools. Only vendored and explicitly provided tools
are accepted. Tool versions, provenance, runtime dependencies and platform variants are independent of
WPM/APM versions. Missing tools and runtime-dependency cycles fail explicitly.

Recipe file/distribution sources are declared portable payload paths. `lock` captures exact encoded and
decoded identities; check/build never install or execute tools. Vendored single-file distributions use
gzip; templates use identity encoding. The content-addressed `payload/r/<sha256>` pool deduplicates
resources within a package and fits the existing 100-byte namespaced USTAR path limit. Imported resources
are deduplicated again in the receiving environment's decoded store. The archive remains bounded at
64 MiB; decoded resources are bounded at 256 MiB/file and 512 MiB/environment. Nested archives are not
expanded implicitly. `release build --platform <platform>` selects distributions without changing the
locked source identity; absent platform selection retains all authored variants subject to size limits.

Imports name a direct available non-dev dependency alias and setup in the frozen graph. Only files/tools
are composed this way; context composition remains APM-owned. Import cycles, conflicting destinations,
conflicting tool identities and unavailable edges fail. Dependency inclusion does not execute operations.

`setup prepare <artifact> --setup <name> --resources <directory> --target codex|hermes --platform <os-arch>`
verifies resources, reports disk needs, stages decoded bytes outside mutable state and applies an owned
composition. Provided-tool bindings contain canonical paths and exact declared versions, authorized by
recipient approved roots. No tool-version subprocess is run implicitly. Vendored executable permission
requires explicit `--allow-tool-execution`; provided tool permissions are untouched. Package recipes reject native/private configuration paths and repository development skill scopes.
Connection prerequisites are returned as secret-free declarations for explicit host action; the helper
does not install/configure/authenticate MCP connections. Private state and repository development skills
remain excluded from package resources.

Hermes is an explicit APM install/compile target. Instructions and skills follow the same receipt-bound
preparation path. Hermes MCP projection remains unsupported and fails explicitly; generated instructions
and skills do not prove their discovery in a native session.

## Work instances and continuation

`work open/status/assign/handoff/receipt` records immutable selected work, its digest, user intent,
allowed effect scopes, external prerequisite attestations, assignments and receipts. A direct executor
is supported without any environment or child session. Assignment session handles are optional opaque
references. Mutations require the expected revision and serialize writers. Evidence is a bounded regular
work-root-relative file; receipts bind its digest. Semantic acceptance remains the personal agent's job.

An operation cannot have two active assignments; an environment cannot be simultaneously assigned to
two active executors. Stop the previous actor before handoff, retain its backlog and results, and assign
a replacement with compatible context. Late receipts are rejected. Cross-host continuation reuses durable
work and recomposes context; private agent session history and credentials do not move. WPM never retries
external effects automatically and does not promise rollback.

## Delivery and qualification

Qualification grows by scenario: plain/direct work; supplied tools; prepared context; native delegation
without custom POV; standalone/multi-resource Composer; nested filesystem POV; equipped worker; mixed
execution; replacement-agent continuation. Every result records exact host/runtime/platform and separates
static preparation, explicit loading and native discovery. See [native observations](vnext-consumer-feasibility.md).

Temporary discovery overlays are deferred until after the base Consumer. Their future delivery requires
separate consent, proven discovery behavior and a conflict/session-impact protocol. No parent discovery
scope or permanent settings are changed by the base Composer. Unsupported native POV requirements remain
a host integration task; they no longer stop unrelated Consumer capabilities.

Observed installed-client and filesystem-worker scenarios are recorded in [Consumer qualification](vnext-consumer-qualification.md).

## Receiving a collection

Inspect the graph without an instance selector for a compact `instances` index. Its
entries expose the full id, name, version, root flag and included dependency IDs.
The operation bodies shown belong only to the root. Use the full `--instance`
ID when opening selected work in a separate private directory per instance.
A content edge is not an instruction to run another package. A recipient can
authorize work across multiple instances in one request. Use its scope and the
acceptance criteria to choose work and continue independent tasks.

Resume existing work with `work status` before taking action. Only prerequisites
outside the selection may be attested at open. The latest attempt determines
completion. A successful operation cannot be reassigned within that work record.
Before retrying a failed attempt, inspect its actual effects. Open a new work
record for a separately authorized update or repair, preserving earlier evidence.
