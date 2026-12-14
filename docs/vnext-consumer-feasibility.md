# Consumer native POV checkpoint — 2026-11-28

Baseline: `e6c3706391af592c01257d308af4e8d912f2a297`. Tasks: TASK-153, TASK-153.1 and TASK-153.2.
Verdict: **no full native-POV qualification on these reviewed routes**. Following the approved
work-first revision from wpm-pov-discussion.html, this gates only operations requiring native context
or a separate native root. Direct consumption, explicit-context filesystem POV and ordinary delegation
continue independently. The recorded negative evidence is unchanged.

## Observations and limits

| Route | Observation | Evidence level |
| --- | --- | --- |
| Current native child | Initial cwd was the parent checkout; the disposable POV skill was absent from its initial native catalog; per-child cwd/skill-root options were unavailable | Live negative probe of the current harness, not every Codex frontend |
| Codex CLI 0.171.0 native spawn | Reviewed spawn arguments have no cwd; child configuration resets cwd to the parent's turn after role configuration | Exact upstream source inspection, consistent with the live probe |
| Codex primary app-server threads | Generated `ThreadStartParams` has cwd | Schema only; a separate primary thread is not a qualified delegated worker |
| Hermes public lifecycle | A valid baseline request passes validation; `launch` with working_directory raises `SubagentLifecycleError` before child construction | Executed exact upstream source contract, no model and no installed-client qualification |
| Local Hermes launcher | Referenced executable is absent | Local launcher and settings were preserved; live qualification used an existing VPS demo instead |
| Existing VPS Hermes profile route | Native delegate_task returned the worker skill, but both final pwd and the registered section callback reported parent cwd | Live model-backed negative POV result on the exact installed fork below; no equipped-worker pass |
| APM 0.39.0 | Real lock/pack includes both common and target skill resources and the helper; Codex manifest is generated beside the producer source | Packaging only; no native plugin discovery or worker execution claim |
| APM Hermes preparation | Real lock/install/compile of local instruction + skill dependency produced AGENTS.md and .agents/skills/pov-marker/SKILL.md | Generated context only; WPM's Hermes adapter and native discovery remain pending |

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

After the initial empty-graph target check, a nonempty local fixture declared `targets: [hermes]`, a
root `.apm/instructions/worker.instructions.md` and `dependencies.apm: [./dep]`; the dependency supplied
`.apm/skills/pov-marker/SKILL.md`. Real `apm lock`, `apm install --target hermes --only apm --no-frozen`
and `apm compile --target hermes` succeeded. Both generated `AGENTS.md` and the deployed skill were
present. This proves the pinned APM's preparation path, not Hermes discovery/execution or WPM Hermes
authoring support. Plugin installation/runtime delivery remain unqualified.

## Required host integration

For operations requiring a full native POV, qualify a host-owned route that accepts an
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

The public delegation-provider `profile` route was tested on the user-authorized existing demo1
stand, using fresh disposable parent/worker profiles and its existing model authorization. The exact
installed runtime was Hermes v0.23.0, source `2bd378ed1b8d6bf2192cb26e0a55ff3091e6bd19`,
Python 3.14.9, OpenAI SDK 2.54.0, model `gpt-6.1-sol` through the native `openai-codex` provider.
This stand has pre-existing source modifications; the result qualifies only this runtime, not all
Hermes versions. No credentials were copied into the fixture.

The native CLI used the existing gateway. Its `delegate_task` created one leaf worker and returned its
result to the parent. The worker discovered the independently marked profile skill. A validated public
`register_system_prompt_section` plugin registered an `after_memory` section, bounded to 4000 characters,
and recorded the host's read-only session metadata before admitting digest-bound prepared context.
Both that callback (`platform=subagent`, correct worker profile) and the final worker `pwd` reported
the **parent** workspace. The callback correctly rejected this mismatched context; the instruction
marker was absent. The native command exited 0, but the full POV gate failed. Earlier trials with
invalid plugin position/size were fixture errors and are excluded from this host verdict.

A separate installed-source experiment explains the result: `delegated_profile_scope` selects the
worker's terminal cwd, while an inherited parent session-cwd override still controls
`resolve_context_cwd()`. The installed child constructor also sets `skip_context_files=True`.
A WPM plugin must not hide this mismatch by injecting worker claims into a parent-rooted context.

The concrete Hermes integration request is a **host-owned prepared-workspace option** for native
profile delegation. It must establish the selected workspace before prompt construction, scope/reset
inherited session cwd for the child, align context resolution and terminal/file tools, and allow
explicit discovery of prepared instructions and skills. Native parent linking, credential routing,
permissions, cancellation and result delivery must remain intact. Report the effective workspace and
context provenance to the parent. This can be a public lifecycle/extension API; WPM must not import
private constructors or implement another agent loop.

For Codex, the equivalent request is an optional validated workspace/context override on native child
spawn, applied after role defaults and before initial context discovery. A denied/out-of-scope workspace
must fail without creating a child or widening the parent's authority. Both hosts need a regression
scenario with distinct parent/worker markers, pwd and file-tool checks, inherited permission rejection,
result delivery and cancellation. A standalone primary thread or manual context bootstrap does not
satisfy this request.

## Operational limits and verification

SSH access was restored by selecting the current forwarded agent socket per invocation; the old process
had retained a stale socket. No SSH configuration or host trust policy was changed. Root Hermes config
SHA-256 remained `713a9e5d90ccc03f3e0c0ba26a601315e1bdd6803a9611ce801a35c42a340bbc`,
and source HEAD remained the installed revision above. The existing gateway stayed active at PID 808;
its login endpoint returned HTTP 200, with normal redirects from `/` and `/health`.

During diagnosis, an unguarded native bootstrap import triggered an existing update follow-up that
prepared dependencies and attempted Node/UI builds; those builds failed. The probe was interrupted by
its verified PID. Generated dependency/build state may have changed; absence of incidental filesystem
changes is **not** claimed. No source update, root configuration change or service restart was performed.
Subsequent invocations used the ready interpreter with per-process `HERMES_DISABLE_LAZY_INSTALLS=1`.
Raw transcripts and compact callback/final-result evidence were retained in ignored working memory.
All six created native profiles were removed through the native profile lifecycle; its deletion
tombstones were retained. The three recorded model-test workspaces and the source-scope fixture were
removed after evidence capture. The pre-existing user profile remained; gateway/relay were still active,
gateway PID was still 808 and login returned HTTP 200 after cleanup.

On committed checkpoint `d464993c1e407b7001a65bf91312713ac0c5abbc`, full `npm run quality:ci`
passed: 184 test files, 2792 passed tests and two existing host-specific skips; the required type, style,
architecture, security and mutation bands passed. Focused inspection tests passed 8/8, native instruction
checks passed, and independent review confirmed the corrected isolated Python import. These are WPM
checkpoint checks, not consumer/native qualification. No release candidate or `quality:release` pass is
claimed. Only full-native-POV scenarios remain gated; next action for those scenarios is host integration and a
new live POV proof. Filesystem composition and other Consumer scenarios proceed independently.

Acceptance remains the real packaged skill + supplied Backlog.md scenario described in
[the consumer contract](vnext-consumer.md), followed by handoff and replacement-worker continuation.
No upstream issue or message has been sent; publication and global agent changes remain inactive.
