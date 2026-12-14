import type { Command } from "commander";
import { ValidationError } from "../core/errors.js";
import { withExamples } from "../help/examples.js";
import { type ApmTarget, inspectApmDistribution } from "./adapters/apm.js";
import { jsonFile } from "./adapters/consumer-files.js";
import { PackageWorkspace } from "./adapters/package-workspace.js";
import { VnextWorkspace } from "./adapters/workspace.js";
import { registerConsumerCommands } from "./consumer-cli.js";
import type { ExecutionRequirements } from "./core/execution.js";
import { packageSchema, stableJson } from "./core/model.js";
import { registerPackageCommands } from "./package-cli.js";
import { registerReleaseCommands } from "./release-cli.js";

interface CommonOptions {
  root: string;
  dryRun: boolean;
  package?: string;
  packageVersion?: string;
}
interface OperationOptions extends CommonOptions {
  prerequisite: string[];
  ac: string[];
  setup?: string;
}
interface GroupOptions extends CommonOptions {
  operation: string[];
  group: string[];
}
interface ApmOptions extends CommonOptions {
  executable: string;
  sha256: string;
  target?: string;
  distributionSha256?: string;
  check: boolean;
  upgrade: boolean;
  offline: boolean;
  authEnv: string[];
}
interface AddSetupOptions extends CommonOptions {
  as: string;
  backend?: string;
}

/** Register the additive vNext command tree without changing legacy command behavior. */
export function registerVnextCommands(
  program: Command,
  output: { write(text: string): void } = process.stdout,
): void {
  const vnext = program
    .command("vnext")
    .description("Author portable operation packages (explicit vNext source contract)");
  vnext
    .command("schema")
    .description("Print the versioned package.yml JSON Schema")
    .action(() => {
      output.write(stableJson(packageSchema));
    });
  vnext.option("--package <name>", "select a registered workspace package");
  vnext.option("--package-version <version>", "disambiguate multiple workspace versions");
  registerPackageCommands(vnext, output);
  registerReleaseCommands(vnext, output);
  registerConsumerCommands(
    vnext.command("consumer").description("Consume work and compose optional environments"),
    output,
  );
  vnext.option("--root <directory>", "package source directory", ".");
  vnext.option("--dry-run", "report intended effects without changing files or tasks", false);
  const execute = (
    command: Command,
    operation: (workspace: VnextWorkspace, options: CommonOptions) => unknown,
  ): void => {
    const options = command.optsWithGlobals<CommonOptions>();
    try {
      output.write(
        stableJson(
          operation(
            new VnextWorkspace(
              command.name() === "init"
                ? options.root
                : new PackageWorkspace(options.root).select(
                    options.root,
                    options.package,
                    options.packageVersion,
                  ),
            ),
            options,
          ),
        ),
      );
    } catch (error) {
      throw new ValidationError(error instanceof Error ? error.message : String(error));
    }
  };
  const init = vnext
    .command("init")
    .argument("<name>", "portable package name")
    .description("Create package.yml and a native authoring backlog");
  init.action((name: string) =>
    execute(init, (workspace, options) => workspace.init(name, options.dryRun)),
  );
  const view = vnext
    .command("view")
    .description("Inspect source declarations without activating an agent");
  view
    .option("--agent-support", "inspect worker setup support", false)
    .option("--target <agent>", "codex, claude-code or hermes")
    .option("--opening <method>", "project or session", "project");
  view.action(() =>
    execute(view, (workspace) => {
      const flags = view.opts<{ agentSupport: boolean; target?: string; opening: string }>();
      return flags.agentSupport
        ? Object.keys(workspace.view().workerSetup.setups).map((name) =>
            workspace.viewSetup(name, parseTarget(flags.target), parseOpening(flags.opening)),
          )
        : workspace.view();
    }),
  );
  withExamples(view, [
    { command: "wpm vnext --root ./brief view --agent-support --target codex --opening project" },
  ]);
  const check = vnext
    .command("check")
    .alias("validate")
    .description("Validate source, native tasks, paths and release content");
  check.action(() =>
    execute(check, (workspace) =>
      new PackageWorkspace(workspace.root).checkPackage(workspace.root),
    ),
  );
  const lock = vnext
    .command("lock")
    .description("Intentionally capture local source integrity (plain source needs no APM)");
  lock
    .option("--check", "check the dependency lock without writing", false)
    .option("--upgrade", "allow newer versions matching declarations", false)
    .option("--offline", "use only verified APM cache", false)
    .option("--executable <file>", "explicit approved APM executable")
    .option("--sha256 <digest>", "approved APM executable digest")
    .option("--distribution-sha256 <digest>", "approved full APM distribution digest")
    .option("--auth-env <name>", "explicit source authentication variable", collect, []);
  lock.action(() =>
    execute(lock, (workspace, options) => {
      const flags = lock.opts<ApmOptions>();
      const phases: unknown[] = [];
      const completed: string[] = [];
      let current = "package";
      try {
        for (const [name, definition] of Object.entries(workspace.view().workerSetup.setups)) {
          if (definition.backend !== "apm") continue;
          current = name;
          if (!flags.executable || !flags.sha256)
            throw new Error(
              "APM setups require explicit --executable and --sha256 for aggregate lock",
            );
          phases.push(
            workspace.apmPhase(
              name,
              "lock",
              undefined,
              {
                executable: flags.executable,
                sha256: flags.sha256,
                authEnv: flags.authEnv,
                distributionSha256: flags.distributionSha256,
              },
              options.dryRun,
              flags,
            ),
          );
          completed.push(name);
        }
        current = "package";
        if (flags.check && flags.upgrade) throw new Error("--check conflicts with --upgrade");
        const result =
          workspace.view().schemaVersion === 2 || flags.check || flags.upgrade
            ? new PackageWorkspace(options.root).lock(
                workspace.root,
                flags.check,
                flags.upgrade,
                options.dryRun,
              )
            : workspace.lock(options.dryRun);
        return phases.length ? { apm: phases, package: result } : result;
      } catch (error) {
        if (completed.length || current !== "package")
          throw new Error(
            `Aggregate lock failed at ${current}; completed APM setups: ${completed.join(", ") || "none"}; package lock not completed. ${error instanceof Error ? error.message : String(error)}`,
            { cause: error },
          );
        throw error;
      }
    }),
  );
  withExamples(lock, [{ command: "wpm vnext --root ./suite --package app lock --check" }]);
  const build = vnext
    .command("build")
    .description("Build a deterministic portable .tgz; no agent launch or publication");
  build.action(() =>
    execute(build, (workspace, options) =>
      new PackageWorkspace(options.root).build(workspace.root, options.dryRun),
    ),
  );
  const test = vnext
    .command("test")
    .description("Rehearse static recipient archive extraction in an owned temporary directory");
  test.action(() =>
    execute(test, (workspace, options) =>
      new PackageWorkspace(options.root).test(workspace.root, options.dryRun),
    ),
  );
  const operations = vnext
    .command("operation")
    .description("Native authoring tasks with stable package operation identities");
  for (const verb of ["add", "create"] as const) {
    const operationAdd = operations
      .command(verb)
      .argument("<id>", "stable operation identity")
      .argument("<title>", "native task title")
      .description(
        verb === "create"
          ? "Create an editable native task-backed draft"
          : "Create one native Backlog.md task",
      )
      .option(
        "--prerequisite <operation>",
        "existing operation required before this one",
        collect,
        [],
      )
      .option("--ac <outcome>", "observable acceptance outcome (repeatable)", collect, [])
      .option("--setup <name>", "explicit worker setup; omitted inherits package default")
      .option("--without-setup", "explicitly require no additional setup", false);
    operationAdd.action((id: string, title: string) =>
      execute(operationAdd, (workspace) => {
        const options = operationAdd.optsWithGlobals<
          OperationOptions & { withoutSetup: boolean }
        >();
        if (options.setup !== undefined && options.withoutSetup)
          throw new Error("--setup conflicts with --without-setup");
        const setup = options.withoutSetup ? null : options.setup;
        const input = {
          prerequisites: options.prerequisite,
          acceptanceCriteria: options.ac,
          dryRun: options.dryRun,
          draft: verb === "create",
        };
        return workspace.addOperation(id, title, setup === undefined ? input : { ...input, setup });
      }),
    );
    withExamples(operationAdd, [
      {
        command: `wpm vnext --root ./brief operation ${verb} brief "Produce a brief"${verb === "add" ? ' --ac "A readable brief exists"' : ""}`,
      },
    ]);
  }
  const operationList = operations
    .command("list")
    .description("List stable operation/task associations");
  operationList.action(() => execute(operationList, (workspace) => workspace.listOperations()));
  const operationView = operations
    .command("view")
    .argument("<id>")
    .description("Inspect native source, readiness and edit command");
  operationView.action((id: string) =>
    execute(operationView, (workspace) => workspace.viewOperation(id)),
  );
  const finalize = operations
    .command("finalize")
    .argument("<id>")
    .description("Validate authored instructions and finalize without completing recipient work");
  finalize.action((id: string) =>
    execute(finalize, (workspace, options) => workspace.finalizeOperation(id, options.dryRun)),
  );
  const setSetup = operations
    .command("set-setup")
    .description("Change only the operation setup association; preserve native task content")
    .argument("<id>", "stable operation identity")
    .option("--setup <name>", "select an existing named worker setup")
    .option("--inherit", "inherit the explicit default", false)
    .option("--without-setup", "disable setup inheritance", false);
  setSetup.action((id: string) =>
    execute(setSetup, (workspace, common) => {
      const options = setSetup.optsWithGlobals<
        CommonOptions & { setup?: string; inherit: boolean; withoutSetup: boolean }
      >();
      if (
        Number(options.setup !== undefined) +
          Number(options.inherit) +
          Number(options.withoutSetup) !==
        1
      )
        throw new Error("select exactly one of --setup, --inherit or --without-setup");
      return workspace.setOperationSetup(
        id,
        options.withoutSetup ? null : options.setup,
        common.dryRun,
      );
    }),
  );
  const operationDelete = operations
    .command("delete")
    .argument("<ids...>")
    .option("--yes", "confirm retirement of the explicit batch", false)
    .description("Archive unreferenced operation source without losing authored text");
  operationDelete.action((ids: string[]) =>
    execute(operationDelete, (workspace, options) => {
      if (!options.dryRun && !operationDelete.opts<{ yes: boolean }>().yes)
        throw new Error("operation delete requires --yes or --dry-run");
      return workspace.deleteOperations(ids, options.dryRun);
    }),
  );
  const requirements = operations
    .command("requirements")
    .description("View or declare optional execution requirements for one operation")
    .argument("<id>")
    .option("--file <path>", "declarative execution requirements JSON")
    .option("--clear", "remove explicit requirements", false);
  withExamples(requirements, [
    {
      command: "wpm vnext --root ./brief operation requirements review --file ./requirements.json",
    },
  ]);
  requirements.action((id: string) =>
    execute(requirements, (workspace, common) => {
      const flags = requirements.opts<{ file?: string; clear: boolean }>();
      if (flags.file && flags.clear) throw new Error("requirements file conflicts with --clear");
      if (!flags.file && !flags.clear) {
        const op = workspace.view().work.find((entry) => entry.operation === id);
        if (!op) throw new Error("unknown operation");
        return op.requirements ?? {};
      }
      return workspace.setRequirements(
        id,
        flags.file ? (jsonFile(flags.file) as ExecutionRequirements) : undefined,
        common.dryRun,
      );
    }),
  );
  const version = vnext
    .command("version")
    .argument("[value]")
    .option("--preid <identifier>", "identifier for an explicit prerelease increment")
    .description("Read, set or increment package version without tagging or publishing");
  version.action((value?: string) =>
    execute(version, (workspace, options) =>
      new PackageWorkspace(options.root).version(
        workspace.root,
        value,
        version.opts<{ preid?: string }>().preid,
        options.dryRun,
      ),
    ),
  );
  const groups = vnext
    .command("group")
    .description("Operation selections, independent of prerequisites");
  const groupSet = groups
    .command("set")
    .argument("<name>", "operation group name")
    .description("Create or replace a named operation selection")
    .option("--operation <id>", "direct operation member", collect, [])
    .option("--group <name>", "nested group member", collect, []);
  groupSet.action((name: string) =>
    execute(groupSet, (workspace) => {
      const options = groupSet.optsWithGlobals<GroupOptions>();
      return workspace.setGroup(name, options.operation, options.group, options.dryRun);
    }),
  );
  const groupList = groups
    .command("list")
    .description("List named operation selections and nested group membership");
  groupList.action(() => execute(groupList, (workspace) => workspace.view().groups));
  const groupView = groups
    .command("view")
    .argument("<name>")
    .description("Inspect direct and expanded group selection");
  groupView.action((name: string) => execute(groupView, (workspace) => workspace.viewGroup(name)));
  for (const action of ["add", "remove"] as const) {
    const command = groups
      .command(action)
      .description(
        action === "add"
          ? "Add direct references without changing prerequisites"
          : "Remove direct references and preserve source definitions",
      )
      .argument("<name>", "existing operation group")
      .option("--operation <id>", "direct member", collect, [])
      .option("--group <name>", "nested member", collect, []);
    command.action((name: string) =>
      execute(command, (workspace, common) => {
        const options = command.optsWithGlobals<GroupOptions>();
        return workspace.changeGroupMembers(
          name,
          options.operation,
          options.group,
          action,
          common.dryRun,
        );
      }),
    );
    withExamples(command, [
      { command: `wpm vnext --root ./brief group ${action} delivery --operation brief` },
    ]);
  }
  const groupDelete = groups
    .command("delete")
    .argument("<names...>")
    .option("--yes", "confirm deletion of the explicit batch", false)
    .description("Delete unreferenced group definitions and preserve operations");
  groupDelete.action((names: string[]) =>
    execute(groupDelete, (workspace, options) => {
      if (!options.dryRun && !groupDelete.opts<{ yes: boolean }>().yes)
        throw new Error("group delete requires --yes or --dry-run");
      return workspace.deleteGroups(names, options.dryRun);
    }),
  );
  const setups = vnext
    .command("worker-setup")
    .description("Source definitions for the recipient's existing agent");
  const environment = setups
    .command("environment")
    .description("Author and freeze optional worker equipment");
  for (const phase of ["init", "view", "check", "lock"] as const) {
    const command = environment.command(phase).argument("<setup>");
    command.description(
      {
        init: "Initialize an optional equipment recipe",
        view: "Inspect equipment and its recorded identities",
        check: "Check equipment against its explicit lock",
        lock: "Intentionally freeze equipment distribution identities",
      }[phase],
    );
    withExamples(command, [
      { command: `wpm vnext --root ./brief worker-setup environment ${phase} default` },
    ]);
    command.action((name: string) =>
      execute(command, (workspace, flags) => workspace.environment(name, phase, flags.dryRun)),
    );
  }
  const setupCreate = setups
    .command("create")
    .argument("[name]", "optional setup name; omitted creates the package default")
    .description("Create a WORKER.md draft; unnamed create sets the default")
    .option("--backend <backend>", "plain or apm", "plain");
  setupCreate.action((name?: string) =>
    execute(setupCreate, (workspace, options) =>
      workspace.createSetup(
        name,
        options.dryRun,
        parseBackend(setupCreate.opts<{ backend: string }>().backend),
      ),
    ),
  );
  const setupAdd = setups
    .command("add")
    .argument("<source>", "local setup directory or explicit APM remote reference")
    .description("Reference existing local source without copying or fetching")
    .requiredOption("--as <name>", "stable setup name")
    .option("--backend <backend>", "explicit plain or apm; otherwise detect known local source");
  setupAdd.action((source: string) =>
    execute(setupAdd, (workspace) => {
      const options = setupAdd.optsWithGlobals<AddSetupOptions>();
      if (options.backend !== undefined && options.backend !== "plain" && options.backend !== "apm")
        throw new Error("backend must be plain or apm");
      return workspace.addSetup(source, options.as, options.backend, options.dryRun);
    }),
  );
  const setupList = setups.command("list").description("List definitions, not agents");
  setupList.action(() =>
    execute(setupList, (workspace) =>
      Object.keys(workspace.view().workerSetup.setups).map((name) => workspace.viewSetup(name)),
    ),
  );
  const setupView = setups
    .command("view")
    .argument("[name]", "setup name; omitted selects only the declared default")
    .description("Read selected source or the declared package default");
  setupView
    .option("--agent-support", "show native support", false)
    .option("--target <agent>", "codex, claude-code or hermes")
    .option("--opening <method>", "project or session", "project");
  setupView.action((name?: string) =>
    execute(setupView, (workspace) => {
      const flags = setupView.opts<{ target?: string; opening: string }>();
      return workspace.viewSetup(name, parseTarget(flags.target), parseOpening(flags.opening));
    }),
  );
  const setupRemove = setups
    .command("remove")
    .argument("<names...>", "unused setup declarations to remove together")
    .description(
      "Remove unreferenced declarations after complete batch preflight; preserve source",
    );
  setupRemove.action((names: string[]) =>
    execute(setupRemove, (workspace, options) => workspace.removeSetups(names, options.dryRun)),
  );
  const apm = setups
    .command("apm")
    .description(
      "Explicit pinned APM 0.39.0 composition; no implicit installation or agent launch",
    );
  const inspectTool = apm
    .command("inspect-tool")
    .description("Inspect distribution bytes without executing APM; output is not approval")
    .requiredOption("--executable <file>", "absolute APM executable path");
  inspectTool.action(() => {
    const executable = inspectTool.opts<{ executable: string }>().executable;
    output.write(
      stableJson({
        ...inspectApmDistribution({ executable, sha256: "" }),
        approved: false,
        executed: false,
      }),
    );
  });
  withExamples(inspectTool, [
    { command: "wpm vnext worker-setup apm inspect-tool --executable /approved/apm" },
  ]);
  for (const phase of ["lock", "install", "compile", "check"] as const) {
    const command = apm
      .command(phase)
      .argument("<name>", "declared APM setup name")
      .description(
        phase === "lock"
          ? "Resolve the native lock without target deployment"
          : phase === "install"
            ? "Install primitives into an owned target project from its native lock"
            : "Compile native instructions into an already installed target project",
      )
      .requiredOption("--executable <file>", "absolute path to the approved APM 0.39.0 executable")
      .requiredOption("--sha256 <digest>", "approved SHA-256 of that executable")
      .option("--offline", "use exact verified prepared cache without invoking APM", false)
      .option("--distribution-sha256 <digest>", "approved full APM distribution digest")
      .option("--auth-env <name>", "explicit source authentication variable", collect, []);
    if (phase === "lock")
      command
        .option("--check", "read-only native lock check", false)
        .option("--upgrade", "upgrade native pins intentionally", false);
    if (phase !== "lock")
      command.requiredOption(
        "--target <agent>",
        "codex, claude-code or hermes; no target auto-detection",
      );
    command.action((name: string) =>
      execute(command, (workspace) => {
        const options = command.optsWithGlobals<ApmOptions>();
        const target = parseTarget(options.target);
        return workspace.apmPhase(
          name,
          phase,
          target,
          {
            executable: options.executable,
            sha256: options.sha256,
            authEnv: options.authEnv,
            distributionSha256: options.distributionSha256,
          },
          options.dryRun,
          options,
        );
      }),
    );
    withExamples(command, [
      {
        command: `wpm vnext --root ./brief worker-setup apm ${phase} research --executable /approved/apm --sha256 <approved-executable-digest> --distribution-sha256 <approved-distribution-digest>${phase === "lock" ? "" : " --target codex"}`,
        note: "Obtain and verify the pinned CLI distribution separately; this command never downloads an executable.",
      },
    ]);
  }

  withExamples(vnext, [
    {
      command: "wpm vnext --root ./brief init brief",
      note: "Start a plain package without installing or launching an agent.",
    },
  ]);
  withExamples(init, [{ command: "wpm vnext --root ./brief init brief" }]);
  withExamples(operations, [
    {
      command:
        'wpm vnext --root ./brief operation add brief "Produce a brief" --ac "A readable brief exists"',
    },
  ]);
  for (const [command, example] of [
    [operationView, "wpm vnext --root ./brief operation view brief"],
    [finalize, "wpm vnext --root ./brief operation finalize brief"],
    [setSetup, "wpm vnext --root ./brief operation set-setup brief --without-setup"],
    [operationDelete, "wpm vnext --root ./brief operation delete brief --dry-run"],
    [version, "wpm vnext --root ./brief version prerelease --preid beta"],
    [groupView, "wpm vnext --root ./brief group view delivery"],
    [groupDelete, "wpm vnext --root ./brief group delete delivery --yes"],
  ] as const)
    withExamples(command, [{ command: example }]);
  withExamples(groupSet, [
    {
      command: "wpm vnext --root ./brief group set install --operation brief",
      note: "Select an operation without changing its prerequisites.",
    },
  ]);
  withExamples(setupCreate, [
    {
      command: "wpm vnext --root ./brief worker-setup create research",
      note: "A named source draft leaves the package default unchanged.",
    },
  ]);
  withExamples(setupAdd, [
    { command: "wpm vnext --root ./brief worker-setup add ./shared/research --as research" },
  ]);
  withExamples(setupView, [{ command: "wpm vnext --root ./brief worker-setup view research" }]);
  withExamples(setupRemove, [
    {
      command: "wpm vnext --root ./brief worker-setup remove research spare",
      note: "Preflight the entire unused batch and preserve its authored files.",
    },
  ]);
}

function collect(value: string, previous: string[]): string[] {
  return [...new Set([...previous, value])];
}

function parseTarget(target?: string): ApmTarget | undefined {
  if (target === undefined) return undefined;
  if (target !== "codex" && target !== "claude-code" && target !== "hermes")
    throw new Error("target must be codex, claude-code or hermes");
  return target === "claude-code" ? "claude" : target;
}
function parseOpening(value: string): "project" | "session" {
  if (value !== "project" && value !== "session")
    throw new Error("opening must be project or session");
  return value;
}
function parseBackend(value: string): "plain" | "apm" {
  if (value !== "plain" && value !== "apm") throw new Error("backend must be plain or apm");
  return value;
}
