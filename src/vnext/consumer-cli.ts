import { type Command, Option } from "commander";
import { ValidationError } from "../core/errors.js";
import { withExamples } from "../help/examples.js";
import { consumeRelease } from "./adapters/consumer.js";
import { jsonFile } from "./adapters/consumer-files.js";
import { ConsumerWork } from "./adapters/consumer-work.js";
import { EnvironmentComposer } from "./adapters/environment.js";
import { provisionSetup } from "./adapters/provision.js";
import type { ExecutionCapabilities } from "./core/execution.js";
import { stableJson } from "./core/model.js";

interface Flags {
  root: string;
  dryRun: boolean;
  spec: string;
  operation?: string;
  group?: string;
  instance?: string;
  intent: string;
  actor: string;
  allowEffect: string[];
  completedPrerequisite: string[];
  revision: string;
  kind: "direct" | "delegated";
  environment?: string;
  session?: string;
  independent: boolean;
  nativeContext: boolean;
  tool: string[];
  note: string;
  outcome: "completed" | "failed";
  evidence: string[];
}
function collect(value: string, previous: string[]): string[] {
  return [...previous, value];
}
function capabilities(flags: Flags): ExecutionCapabilities {
  return {
    independent: flags.independent ?? false,
    nativeContext: flags.nativeContext ?? false,
    workspace: !!flags.environment,
    tools: flags.tool ?? [],
  };
}
function selectors(command: Command): Command {
  return command
    .option("--operation <id>", "select one operation")
    .option("--group <id>", "select one group")
    .option("--instance <id>", "select a frozen package instance");
}

/** Shared command surface for the bundled helper and optional WPM development frontend. */
export function registerConsumerCommands(
  parent: Command,
  output: { write(text: string): void },
): void {
  const exampleRoot =
    parent.name() === "wpm-helper"
      ? "node <skill>/scripts/helper.mjs --root ./work"
      : "wpm vnext --root ./work consumer";
  const guide = (command: Command, description: string, example: string): void => {
    command.description(description);
    withExamples(command, [{ command: `${exampleRoot} ${example}` }]);
  };
  const run = (command: Command, action: (flags: Flags) => unknown) => {
    try {
      output.write(stableJson(action(command.optsWithGlobals<Flags>())));
    } catch (error) {
      throw new ValidationError(error instanceof Error ? error.message : String(error));
    }
  };
  const packages = parent
    .command("package")
    .description("Read immutable portable work without executing it");
  for (const name of ["inspect", "verify"]) {
    const command = selectors(packages.command(name).argument("<artifact>"));
    guide(
      command,
      name === "inspect"
        ? "Inspect selected portable work and its requirements"
        : "Verify saved release integrity without executing it",
      `package ${name} ./release.tgz`,
    );
    if (name === "verify")
      command.option(
        "--expected-digest <sha256>",
        "externally expected artifact identity; required for legacy integrity",
      );
    command.action((artifact: string) =>
      run(command, (flags) => {
        const view = consumeRelease(artifact, flags);
        if (name !== "verify") return view;
        const expected = command
          .opts<{ expectedDigest?: string }>()
          .expectedDigest?.replace(/^sha256:/, "")
          .toLowerCase();
        if (
          expected !== undefined &&
          (!/^[a-f0-9]{64}$/.test(expected) ||
            expected !== (view.artifactDigest ?? view.contentDigest))
        )
          throw new Error("expected release digest differs");
        if (view.integrity === "unrecorded" && !expected)
          throw new Error(
            "legacy release integrity is unrecorded; provide an externally expected release digest",
          );
        return {
          ...view,
          verification: {
            status: "verified",
            integrity:
              view.integrity === "recorded" ? "manifest-verified" : "external-digest-verified",
            publisherTrust: "unverified",
          },
        };
      }),
    );
  }
  const setup = parent
    .command("setup")
    .description("Provision optional prepared context and declared tools");
  const prepare = setup
    .command("prepare")
    .argument("<artifact>")
    .requiredOption("--setup <name>", "selected optional setup")
    .requiredOption(
      "--resources <directory>",
      "fresh or matching private decoded-resource directory",
    )
    .addOption(new Option("--target <host>").choices(["codex", "hermes"]).makeOptionMandatory())
    .requiredOption("--platform <platform>", "exact tool platform, for example linux-arm64")
    .option("--instance <id>", "frozen package instance")
    .option("--provided <file>", "recipient tool bindings JSON with path and exact version")
    .option("--approve-root <path>", "approved canonical provided-tool source root", collect, [])
    .option(
      "--allow-tool-execution",
      "authorize executable mode on declared vendored entrypoints",
      false,
    );
  prepare.action((artifact: string) =>
    run(prepare, (flags) => {
      const own = prepare.opts<{
        setup: string;
        resources: string;
        target: "codex" | "hermes";
        platform: string;
        instance?: string;
        provided?: string;
        approveRoot: string[];
        allowToolExecution: boolean;
      }>();
      return provisionSetup(artifact, flags.root, {
        ...own,
        provided: own.provided
          ? (jsonFile(own.provided) as Record<string, { path: string; version: string }>)
          : {},
        approvedRoots: own.approveRoot,
        dryRun: flags.dryRun,
      });
    }),
  );
  guide(
    prepare,
    "Prepare verified setup resources and an owned worker environment",
    "setup prepare ./release.tgz --setup sdlc --resources ./resources --target codex --platform linux-arm64",
  );
  const env = parent
    .command("env")
    .description("Compose approved local files independently of packages or agents");
  for (const name of ["plan", "apply"]) {
    const command = env
      .command(name)
      .requiredOption("--spec <file>", "recipient-authored environment JSON");
    guide(
      command,
      name === "plan"
        ? "Preflight a recipient-authored filesystem composition"
        : "Apply or resume an owned filesystem composition",
      `env ${name} --spec ./environment.json`,
    );
    command.action(() =>
      run(command, (flags) => {
        const composer = new EnvironmentComposer(flags.root);
        const spec = jsonFile(flags.spec);
        return name === "plan" ? composer.plan(spec) : composer.apply(spec, flags.dryRun);
      }),
    );
  }
  for (const name of ["inspect", "verify", "detach"] as const) {
    const command = env.command(name);
    guide(
      command,
      {
        inspect: "Inspect an owned environment inventory",
        verify: "Check owned content and reference integrity",
        detach: "Detach unchanged owned content while preserving working state",
      }[name],
      `env ${name}`,
    );
    command.action(() =>
      run(command, (flags) => {
        const composer = new EnvironmentComposer(flags.root);
        return name === "detach" ? composer.detach(flags.dryRun) : composer[name]();
      }),
    );
  }
  const work = parent
    .command("work")
    .description("Record external work; agents retain execution and consent ownership");
  const open = selectors(work.command("open").argument("<artifact>"))
    .requiredOption("--intent <text>", "authorized user intent")
    .requiredOption("--actor <id>", "personal agent identity for this work")
    .option("--allow-effect <effect>", "authorized target/effect scope", collect, [])
    .option("--completed-prerequisite <id>", "externally verified prerequisite", collect, []);
  open.action((artifact: string) =>
    run(open, (flags) =>
      new ConsumerWork(flags.root).open(
        artifact,
        {
          ...flags,
          parentActor: flags.actor,
          allowedEffects: flags.allowEffect,
          completedPrerequisites: flags.completedPrerequisite,
        },
        flags.dryRun,
      ),
    ),
  );
  guide(
    open,
    "Create an external work instance bound to selected portable work",
    'work open ./release.tgz --operation brief --intent "Produce a brief" --actor personal',
  );
  const status = work.command("status");
  guide(status, "Read work assignments, receipts and the current revision", "work status");
  status.action(() => run(status, (flags) => new ConsumerWork(flags.root).status()));
  const revision = (command: Command) =>
    command.requiredOption("--revision <number>", "expected work revision");
  const number = (value: string) => {
    const result = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(result))
      throw new Error("invalid work revision");
    return result;
  };
  const assign = revision(work.command("assign").argument("<operation>"))
    .requiredOption("--actor <id>", "executor identity")
    .addOption(
      new Option("--kind <kind>", "execution ownership")
        .choices(["direct", "delegated"])
        .default("direct"),
    )
    .option("--environment <path>", "prepared workspace, when needed")
    .option("--session <handle>", "opaque native session reference")
    .option("--independent", "recipient attests an independent executor", false)
    .option("--native-context", "recipient attests actual native discovery", false)
    .option("--tool <name>", "recipient-verified available tool", collect, []);
  assign.action((operation: string) =>
    run(assign, (flags) =>
      new ConsumerWork(flags.root).assign(
        operation,
        { ...flags, capabilities: capabilities(flags) },
        number(flags.revision),
        flags.dryRun,
      ),
    ),
  );
  guide(
    assign,
    "Record a direct or delegated executor without launching it",
    "work assign brief --actor personal --kind direct --revision 0",
  );
  const handoff = revision(work.command("handoff").argument("<assignment>")).requiredOption(
    "--note <text>",
    "continuation evidence and confirmation previous actor stopped writing",
  );
  handoff.action((id: string) =>
    run(handoff, (flags) =>
      new ConsumerWork(flags.root).handoff(id, flags.note, number(flags.revision), flags.dryRun),
    ),
  );
  guide(
    handoff,
    "Record continuation after the previous executor stops writing",
    'work handoff <assignment-id> --note "Previous executor stopped; reuse existing backlog" --revision 1',
  );
  const receipt = revision(work.command("receipt").argument("<assignment>"))
    .addOption(
      new Option("--outcome <outcome>").choices(["completed", "failed"]).makeOptionMandatory(),
    )
    .requiredOption("--evidence <path>", "work-root-relative evidence file", collect, []);
  receipt.action((id: string) =>
    run(receipt, (flags) =>
      new ConsumerWork(flags.root).receipt(
        id,
        flags.outcome,
        flags.evidence,
        number(flags.revision),
        flags.dryRun,
      ),
    ),
  );
  guide(
    receipt,
    "Record an active assignment result with file evidence hashes",
    "work receipt <assignment-id> --outcome completed --evidence brief.md --revision 1",
  );
}
