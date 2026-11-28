# Work-first Consumer qualification — 2026-11-28

This record separates observed behavior from preparation, installer acceptance and full native POV.
The exact final private candidate has its own source/artifact/toolchain receipt. Native observations
below bind the indicated probe artifacts; they do not certify every future build or platform.

## Observed scenarios

| Scenario | Runtime and installation | Observed outcome |
| --- | --- | --- |
| Plain direct consumption | Codex CLI 0.171.0, Linux ARM64, Node 26.12.1; fresh project-native wpm-consumer skill; ephemeral workspace-write session | Native skill read, saved-package inspection, direct assignment, brief, verification and completed receipt at revision 2; CLI exit 0; no APM or separate worker |
| Plain direct consumption | Existing authorized Hermes v0.23.0 modified fork, source 2bd378ed1b8d6bf2192cb26e0a55ff3091e6bd19, Python 3.14.9, SDK 2.54.0, openai-codex/gpt-6.1-sol, Linux x64, Node 26.12.1; disposable native profile | Native skill_view selected wpm-consumer, direct work completed with evidence hashes, receipt revision 2 and readback; clean final flow CLI exit 0 |
| Read-only continuation | Same Hermes profile, fresh native turn | Existing completed work and evidence were checked without repeating actions; receipt hashes matched; CLI exit 0 |
| Equipped filesystem worker | Current native delegation harness, prepared WPM/APM context and shipped Backlog.md 1.57.4, Linux ARM64 | Worker explicitly read prepared context/skill, used shipped tool and created exactly one native task; initial session cwd remained the parent |
| Replacement executor | Fresh second native worker, same mutable workspace | Reused TASK-1 and the existing brief; verified criterion 1/1 and set Done without initializing another backlog or creating another task |
| Native plugin installation | Codex CLI 0.171.0, disposable CODEX_HOME and local marketplace | marketplace add, plugin add and plugin list succeeded; installed/enabled version 0.1.0; this installer check is separate from project-skill behavioral discovery |
| Consumer packaging | Exact reviewed APM 0.39.0, private home/cache and scripts disabled | Actual lock/pack retained the emitted common/host consumer skills and standalone helper for Codex and Hermes; native overlay ownership remained separate |
| Worker context preparation | WPM ApmBackend with the same APM distribution | Actual lock, install and compile completed for codex and hermes with a nonempty local instruction/skill dependency |

The direct-client probes used helper SHA-256
`144238b090228f45b89a562fd9a0e1872566659d9f66d226faffd0267b2edef6`.
The earlier equipped-worker probe used helper
`8e776c85a2b0744d9eb72ed99e2bfb210e8ac549e9c583e1214c11e263f5927b`.
Its WPM release SHA-256 was
`865bcc169239707cb69cca99e7bcf0b9a17ff9018c45109c5985c0d6fcf1d452`, with logical content digest
`d740f619da93ab61498ed80e7636e02b450b30ba1d102fe85fbf00b637fa7902`.
Subsequent rejection-boundary tightening is covered by focused checks and the final full gate; a changed
helper/candidate must retain its own digest rather than inherit these byte-specific observations.

The shipped Backlog binary was 126,667,768 bytes and its gzip representation 58,324,722 bytes. Its
license was supplied independently. The external ledger preserved two assignments, handoff and final
revision 4; a late receipt from the first assignment was rejected. Native discovery of worker context
was not demonstrated: the equipped workers used explicit reading and tool workdirs. Their model was
inherited from the current harness, not independently pinned. The Codex direct session retained its
configured model/auth rather than receiving replacement credentials or a model override.

## Boundaries and host behavior

The first Hermes trial completed work after its host blocked an inline verification command; that
trial's CLI returned 1 and is not a clean command pass. A subsequent read-only check returned 0. The
host-specific skill now prefers native file tools or owned script files in one-shot sessions, and the
fresh direct flow returned 0 with policy unchanged. No approval setting was relaxed.

Hermes root config stayed at SHA-256
`713a9e5d90ccc03f3e0c0ba26a601315e1bdd6803a9611ce801a35c42a340bbc`; source HEAD stayed at the
installed fork above. Test profiles and workspaces are disposable, with evidence captured before
native lifecycle cleanup. No root credentials were copied, host source patched, or services restarted.
The earlier bootstrap incident and its filesystem limitations remain in the [POV checkpoint](vnext-consumer-feasibility.md).

Full native POV remains unqualified for the reviewed child routes; it is an operation-level capability
tracked by TASK-153.9. The project-native Codex skill route and native Hermes profile skill route are
the behaviorally exercised activation surfaces. Marketplace installation acceptance does not by itself
prove an authenticated model session loaded that installed cache. Other host/platform combinations,
Hermes MCP activation and temporary discovery overlays have no qualification claim here.

## Reproduction and retained evidence

Build with `npm run build`. Each emitted `dist/consumer/<host>/skills/wpm-consumer/` contains its native
skill and `scripts/helper.mjs`; run the latter with an existing Node 24+ runtime in a fresh directory
without WPM or node_modules. Follow the [consumer contract](vnext-consumer.md) for package inspection,
owned composition, setup preparation and ledger commands. For Codex's local marketplace format use
[the official plugin packaging guide](https://developers.openai.com/plugins/build/plugins).

Focused tests cover actual schema-3 graph release build, archive path limits, frozen imports including
dev-edge/cycle rejection, immutable resource integrity and size bounds, provided-tool version/root
bindings, no implicit MCP activation, pending composition, portable conflicts, repeated detach,
mutable backlog preservation, stale revisions and late receipts. The CLI help and linked executable
checks include the new build assembly script in their isolated producer.

Independent review reproduced and verified corrections for manifest handling, namespaced resource
paths, workspace validation/canonicalization, evidence-file hashing, preflight conflicts, retired
ownership, native-config bypasses and metadata case aliases. The existing exact Ajv equivalence
review was renewed on 25,561 cases; a unit guard detects divergence in imported schema validation.
No mutation scope/operator reductions or additional equivalence exceptions were introduced.

Raw probes, source fixtures, native transcripts, APM output, checks and candidate preparation logs stay
ignored under .quality/consumer-spike/. Final task notes and the inactive candidate receipt record the
committed source revision, actual final gate result and next action. Public distribution remains inactive.
