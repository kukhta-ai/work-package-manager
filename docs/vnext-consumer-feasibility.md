# Consumer native POV checkpoint — 2026-11-28

Baseline: `e6c3706391af592c01257d308af4e8d912f2a297`. Tasks: TASK-153, TASK-153.1 and TASK-153.2.
Verdict: **no equipped native-worker qualification**. Continue host integration research; do not start
the execution layer or claim the complete consumer is delivered.

## Observations and limits

| Route | Observation | Evidence level |
| --- | --- | --- |
| Current native child | Initial cwd was the parent checkout; the disposable POV skill was absent from its initial native catalog; per-child cwd/skill-root options were unavailable | Live negative probe of the current harness, not every Codex frontend |
| Codex CLI 0.171.0 native spawn | Reviewed spawn arguments have no cwd; child configuration resets cwd to the parent's turn after role configuration | Exact upstream source inspection, consistent with the live probe |
| Codex primary app-server threads | Generated `ThreadStartParams` has cwd | Schema only; a separate primary thread is not a qualified delegated worker |
| Hermes public lifecycle | A valid baseline request passes validation; `launch` with working_directory raises `SubagentLifecycleError` before child construction | Executed exact upstream source contract, no model and no installed-client qualification |
| Local Hermes launcher | Referenced executable is absent | Installed runtime unavailable; launcher and settings were preserved |
| APM 0.39.0 | Real lock/pack includes both common and target skill resources and the helper; Codex manifest is generated beside the producer source | Packaging only; no native plugin discovery or worker execution claim |

Codex upstream commit: `ccf9be8cc458bd6b8336fe84d68d8893f2691a5e` (`rust-v0.171.0`).
Hermes upstream commit: `4957e8e4e95502c23a92d3731efb603b91b2b473` (main resolved once for this probe).
Reviewed source inventories are pinned in `quality/consumer-pov-sources.json`. They are inspection
fixtures, not production dependencies or authorization to install arbitrary agent distributions.

The Hermes probe imports only reviewed upstream modules and standard-library dependencies in Python
isolated mode with site initialization disabled (`-I -S -B`), from a fresh directory containing the
captured inventory and generated empty package initializers. Imported module paths are checked against
that directory. It does not import the local
Hermes fork, substitute delegation internals, create a real child, authenticate or call a model.

## Reproduction

Use explicit trusted executable paths. A cached source root contains `codex/` and `hermes-agent/` with
the files from the pin inventory. All captured bytes are verified before any source import. Foreign
Python initializers and modules in the cache are excluded from the staged import tree. Generated empty
initializers prevent unrelated regular packages from shadowing the staged Python packages.

```sh
node scripts/qualify-consumer-pov.mjs \
  --source-root .quality/consumer-spike/upstream \
  --output-parent .quality/consumer-spike \
  --codex-bin /usr/local/bin/codex \
  --python-bin /usr/bin/python3
```

The existing output parent must be an ignored local working-memory directory. Each inspection creates
a new owned child directory; it never adopts old staging. Add `--fetch-sources` with a new source-root
to explicitly download exact pinned files from their official repositories. Downloads are size/time
bounded and hash-checked; an existing source-root is preserved rather than overwritten.

Exit **2** means inspection completed with the native gate unsatisfied. Exit **1** means a prerequisite
or probe failed. This source/schema tool never returns behavioral qualification. A source pin/client
version update requires a new review and live experiment, not inherited readiness.

Raw sources, generated schemas, transcripts, APM fixtures and command output remain ignored under
`.quality/consumer-spike/`. Compact observations belong here and in the task notes.

## Packaging result

The already-qualified APM 0.39.0 distribution was rechecked before use:

- entry SHA-256: `94c45665833ea998977f9e723358dfdf35841c94ce8d26d842ece586052303d0`;
- distribution SHA-256: `67045aa213fd8e2a9b4365f797b14d114dee39c5367cb9de3b63f161ef5bf3bb`.

An isolated project declared `targets: [codex]`, an empty APM dependency list, two root skill bundles
and `scripts/helper.mjs` inside the common skill. Native `apm lock` and `apm pack` succeeded with
`APM_NO_SCRIPTS=1`, private HOME/APM/cache paths and no credential forwarding. The bundle contains both
skills, its helper, root plugin metadata and an embedded lock. The generated `.codex-plugin/plugin.json`
is in the producer project, outside the default bundle: the eventual native assembler must preserve it
as a separately inventoried overlay. Do not rewrite APM's embedded lock to claim ownership of that overlay.

An empty-graph `apm install --target hermes --only apm` also returned success. It is **not** proof of
Hermes context compilation, discovery or native execution. Plugin installation/runtime delivery and
real Hermes authoring remain unqualified.

## Required host integration

Before continuing the equipped-worker vertical slice, qualify a host-owned route that accepts an
explicit worker workspace, discovers that workspace's instructions/skills at fresh child creation and
returns a child handle/result to the original parent. It must preserve existing model authorization
and parent permissions, expose actual cwd/context provenance, keep parent configuration unchanged, and
retain native lifecycle/cancellation ownership.

For Codex this needs a supported per-child workspace/context override or a public native integration
with equivalent ownership. Merely starting an app-server primary thread with cwd does not establish
parent delegation, result delivery, or permission inheritance.

For Hermes this needs a supported workspace override in its public child lifecycle or another qualified
public extension. Removing the rejection alone is insufficient: construction, tool cwd, skill discovery,
profile scoping and permissions must agree. Do not import private child constructors into WPM.

Acceptance remains the real packaged skill + supplied Backlog.md scenario described in
[the consumer contract](vnext-consumer.md), followed by handoff and replacement-worker continuation.
No upstream issue or message has been sent; publication and global agent changes remain inactive.
