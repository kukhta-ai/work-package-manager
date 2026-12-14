import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { consumeRelease } from "../../src/vnext/adapters/consumer.js";
import { ConsumerWork } from "../../src/vnext/adapters/consumer-work.js";
import { EnvironmentComposer } from "../../src/vnext/adapters/environment.js";
import { captureEquipment, validateEquipment } from "../../src/vnext/adapters/equipment.js";
import { PackageWorkspace } from "../../src/vnext/adapters/package-workspace.js";
import { provisionSetup } from "../../src/vnext/adapters/provision.js";
import { createReleaseFiles } from "../../src/vnext/adapters/release-artifact.js";
import { ReleaseWorkspace } from "../../src/vnext/adapters/releases.js";
import { createDeterministicTarball, VnextWorkspace } from "../../src/vnext/adapters/workspace.js";
import { stableJson } from "../../src/vnext/core/model.js";
import { projectMcp } from "../../src/vnext/core/worker-context.js";
import { FakeBacklog } from "../doubles/fake-backlog.js";
import { withTempDir } from "../helpers/tmpdir.js";

function fixture(temp: string, equipped = false) {
  const author = join(temp, "author"),
    ws = new VnextWorkspace(author, new FakeBacklog());
  ws.init("example");
  ws.addOperation("brief", "Produce brief", {
    prerequisites: [],
    acceptanceCriteria: ["A readable brief exists"],
    dryRun: false,
  });
  ws.addOperation("review", "Review brief", {
    prerequisites: ["brief"],
    acceptanceCriteria: ["Brief reviewed independently"],
    dryRun: false,
  });
  if (equipped) {
    ws.createSetup("sdlc");
    ws.setOperationSetup("brief", "sdlc");
    ws.environment("sdlc", "init");
    mkdirSync(join(author, "payload"));
    writeFileSync(join(author, "payload/backlog.bin"), "#!/bin/sh\nprintf 'qualified tool'\n");
    writeFileSync(join(author, "payload/task.md"), "starter backlog");
    writeFileSync(
      join(author, "worker-setup/sdlc/environment.json"),
      JSON.stringify({
        schemaVersion: 1,
        files: [{ mode: "copy", destination: "backlog/task.md", source: "payload/task.md" }],
        tools: {
          backlog: {
            mode: "vendored",
            version: "1.0.0",
            provenance: "test fixture",
            runtimeDependencies: [],
            platforms: { "linux-arm64": { source: "payload/backlog.bin" } },
          },
        },
      }),
    );
    ws.environment("sdlc", "lock");
    ws.setRequirements("review", { independent: true });
  }
  const captured = ws.captureForGraph();
  const artifact = join(temp, "release.tgz");
  writeFileSync(artifact, createDeterministicTarball(createReleaseFiles(captured.files)));
  return { artifact, author, ws };
}

describe("optional consumer journeys", () => {
  it("builds an actual namespaced schema3 release with resource paths inside the USTAR limit", async () => {
    await withTempDir((temp) => {
      const author = join(temp, "author"),
        ws = new VnextWorkspace(author);
      ws.init("equipped");
      ws.createSetup("sdlc");
      ws.environment("sdlc", "init");
      mkdirSync(join(author, "payload"));
      writeFileSync(join(author, "payload/tool.bin"), "supplied tool");
      writeFileSync(
        join(author, "worker-setup/sdlc/environment.json"),
        JSON.stringify({
          schemaVersion: 1,
          files: [],
          tools: {
            tool: {
              mode: "vendored",
              version: "1",
              provenance: "fixture",
              runtimeDependencies: [],
              platforms: {
                "linux-arm64": { source: "payload/tool.bin" },
                "linux-x64": { source: "payload/tool.bin" },
              },
            },
          },
        }),
      );
      ws.environment("sdlc", "lock");
      new PackageWorkspace(author).lock(author);
      const out = join(temp, "release.tgz");
      new ReleaseWorkspace(author).build({ out, platform: "linux-arm64" });
      expect(consumeRelease(out)).toMatchObject({ identity: { name: "equipped" } });
      expect(() =>
        provisionSetup(out, join(temp, "worker"), {
          setup: "sdlc",
          resources: join(temp, "resources"),
          target: "codex",
          platform: "linux-arm64",
          provided: {},
          approvedRoots: [],
          allowToolExecution: false,
          dryRun: true,
        }),
      ).not.toThrow();
    });
  });
  it("consumes plain work after source removal without setup, an agent process or APM", async () => {
    await withTempDir((temp) => {
      const { artifact, author, ws } = fixture(temp);
      expect(() => ws.environment("constructor", "init")).toThrow(/unknown setup/);
      expect(existsSync(join(author, "worker-setup/constructor/environment.json"))).toBe(false);
      rmSync(author, { recursive: true });
      const view = consumeRelease(artifact, { operation: "review" });
      expect(() => consumeRelease(artifact, { group: "constructor" })).toThrow(
        /unknown operation group/,
      );
      expect(view).toMatchObject({
        externalPrerequisites: ["brief"],
        nativeContextLoaded: false,
        operations: [{ id: "review", setup: null, missingCapabilities: [] }],
      });
      expect(view.operations[0]?.instructions).toContain("Brief reviewed independently");
      expect(() => consumeRelease(artifact, { operation: "missing" })).toThrow(/unknown operation/);
      expect(() => consumeRelease(artifact, { operation: "review", group: "x" })).toThrow(/select/);
    });
  });

  it("resumes only unfinished work and checks the latest local attempt", async () => {
    await withTempDir((temp) => {
      const { artifact } = fixture(temp);
      const root = join(temp, "kit");
      const ledger = new ConsumerWork(root);
      const opts = {
        intent: "Prepare and verify",
        parentActor: "owner",
        allowedEffects: [],
        completedPrerequisites: ["brief"],
      };
      expect(() => ledger.open(artifact, opts)).toThrow(/external prerequisites/);
      expect(existsSync(root)).toBe(false);
      const direct = {
        actor: "owner",
        kind: "direct" as const,
        capabilities: { independent: false, workspace: false, nativeContext: false, tools: [] },
      };
      const external = new ConsumerWork(join(temp, "external"));
      external.open(artifact, { ...opts, operation: "review" });
      external.assign("review", direct, 0);
      ledger.open(artifact, { ...opts, completedPrerequisites: [] });
      ledger.assign("brief", direct, 0);
      writeFileSync(join(root, "brief.md"), "result");
      ledger.receipt(ledger.status().assignments[0]?.id ?? "", "completed", ["brief.md"], 1);
      expect(() => ledger.assign("brief", direct, 2)).toThrow(/already completed/);
      const prior = ledger.status();
      const assignment = prior.assignments[0],
        receipt = prior.receipts[0];
      if (!assignment || !receipt) throw new Error("missing receipt");
      prior.completedPrerequisites.push("brief");
      prior.assignments.push({ ...assignment, id: "retry" });
      prior.receipts.push({ ...receipt, assignment: "retry", outcome: "failed" });
      writeFileSync(join(root, ".wpm-work.json"), stableJson(prior));
      expect(() => ledger.assign("review", direct, 2)).toThrow(/incomplete/);
      ledger.assign("brief", direct, 2);
      expect(ledger.status().revision).toBe(3);
    });
  });

  it("mixes direct/delegated execution, preserves handoff state and rejects stale/late receipts", async () => {
    await withTempDir((temp) => {
      const { artifact } = fixture(temp, true),
        root = join(temp, "work");
      const ledger = new ConsumerWork(root);
      const request = {
        intent: "Produce and review brief",
        parentActor: "personal",
        allowedEffects: ["own work files"],
        completedPrerequisites: [],
      };
      ledger.open(artifact, request, true);
      expect(existsSync(root)).toBe(false);
      ledger.open(artifact, request);
      const caps = { independent: false, workspace: false, nativeContext: false, tools: [] };
      expect(() =>
        ledger.assign("review", { actor: "personal", kind: "direct", capabilities: caps }, 0),
      ).toThrow(/prerequisites/);
      ledger.assign("brief", { actor: "personal", kind: "direct", capabilities: caps }, 0);
      const brief = ledger.status().assignments[0]?.id ?? "";
      mkdirSync(join(root, "empty-directory"));
      expect(() => ledger.receipt(brief, "completed", ["empty-directory"], 1)).toThrow(
        /regular file/,
      );
      expect(ledger.status().revision).toBe(1);
      writeFileSync(join(root, "brief.md"), "done");
      ledger.receipt(brief, "completed", ["brief.md"], 1);
      expect(ledger.status().receipts[0]?.evidenceDigests["brief.md"]).toMatch(/^[a-f0-9]{64}$/);
      expect(() =>
        ledger.assign("review", { actor: "personal", kind: "direct", capabilities: caps }, 2),
      ).toThrow(/independent/);
      ledger.assign(
        "review",
        { actor: "reviewer-one", kind: "delegated", capabilities: { ...caps, independent: true } },
        2,
      );
      const old = ledger.status().assignments[1]?.id ?? "";
      ledger.handoff(old, "First reviewer stopped; continue from brief.md", 3);
      expect(() => ledger.receipt(old, "completed", ["brief.md"], 4)).toThrow(/late/);
      expect(() =>
        ledger.assign(
          "review",
          {
            actor: "reviewer-two",
            kind: "delegated",
            capabilities: { ...caps, independent: true },
          },
          3,
        ),
      ).toThrow(/stale/);
      ledger.assign(
        "review",
        { actor: "reviewer-two", kind: "delegated", capabilities: { ...caps, independent: true } },
        4,
      );
      expect(new ConsumerWork(root).status().assignments).toHaveLength(3);
      expect(readFileSync(join(root, "brief.md"), "utf8")).toBe("done");
    });
  });

  it("requires a ready workspace, binds canonical assignments and hashes prototype-like evidence filenames", async () => {
    await withTempDir((temp) => {
      const { ws, artifact } = fixture(temp);
      ws.addOperation("parallel", "Parallel work", {
        prerequisites: [],
        acceptanceCriteria: ["Evidence exists"],
        dryRun: false,
      });
      writeFileSync(
        artifact,
        createDeterministicTarball(createReleaseFiles(ws.captureForGraph().files)),
      );
      const root = join(temp, "work"),
        env = join(temp, "environment");
      const ledger = new ConsumerWork(root);
      ledger.open(artifact, {
        intent: "bounded work",
        parentActor: "personal",
        allowedEffects: [],
        completedPrerequisites: [],
      });
      const capabilities = { independent: false, workspace: true, nativeContext: false, tools: [] };
      expect(() =>
        ledger.assign(
          "brief",
          { actor: "personal", kind: "direct", capabilities, environment: env },
          0,
        ),
      ).toThrow();
      new EnvironmentComposer(env).apply({ schemaVersion: 1, approvedRoots: [], entries: [] });
      ledger.assign(
        "brief",
        {
          actor: "personal",
          kind: "direct",
          capabilities,
          environment: relative(process.cwd(), env),
        },
        0,
      );
      expect(ledger.status().assignments[0]?.environment).toBe(env);
      expect(() =>
        ledger.assign(
          "parallel",
          { actor: "personal", kind: "direct", capabilities, environment: env },
          1,
        ),
      ).toThrow(/already assigned/);
      writeFileSync(join(root, "__proto__"), "evidence");
      ledger.receipt(ledger.status().assignments[0]?.id ?? "", "completed", ["__proto__"], 1);
      expect(Object.hasOwn(ledger.status().receipts[0]?.evidenceDigests ?? {}, "__proto__")).toBe(
        true,
      );
    });
  });

  it("locks and prepares vendored tools separately from mutable backlog; builds never execute them", async () => {
    await withTempDir((temp) => {
      const { artifact, ws, author } = fixture(temp, true);
      const resources = join(temp, "resources"),
        environment = join(temp, "worker");
      const options = {
        setup: "sdlc",
        resources,
        target: "codex" as const,
        platform: "linux-arm64",
        provided: {},
        approvedRoots: [],
        allowToolExecution: false,
        dryRun: true,
      };
      expect(provisionSetup(artifact, environment, options)).toMatchObject({
        dryRun: true,
        nativeContextLoaded: false,
      });
      expect(existsSync(resources)).toBe(false);
      expect(existsSync(environment)).toBe(false);
      provisionSetup(artifact, environment, { ...options, dryRun: false });
      expect(readFileSync(join(environment, "backlog/task.md"), "utf8")).toBe("starter backlog");
      expect(readFileSync(join(environment, "tools/backlog"), "utf8")).toContain("qualified tool");
      writeFileSync(join(environment, "backlog/task.md"), "live backlog");
      provisionSetup(artifact, environment, { ...options, dryRun: false });
      expect(readFileSync(join(environment, "backlog/task.md"), "utf8")).toBe("live backlog");
      writeFileSync(join(author, "payload/backlog.bin"), "changed");
      expect(() => ws.captureForGraph()).toThrow(/lock refresh/);
      expect(() =>
        provisionSetup(artifact, join(temp, "other-worker"), {
          ...options,
          platform: "win32-x64",
          dryRun: false,
        }),
      ).toThrow(/distribution/);
    });
  });

  it("rejects modified encoded/decoded distributions before preparation", () => {
    const recipe = {
      schemaVersion: 1,
      files: [],
      tools: {
        tool: {
          mode: "vendored",
          version: "1",
          provenance: "fixture",
          runtimeDependencies: [],
          platforms: { "linux-arm64": { source: "payload/tool" } },
        },
      },
    };
    const capture = captureEquipment(Buffer.from(JSON.stringify(recipe)), () =>
      Buffer.from("supplied bytes"),
    );
    expect(validateEquipment(capture.descriptor, capture.files)).toEqual(capture.descriptor);
    expect(() =>
      validateEquipment(
        capture.descriptor,
        capture.files.map((file) => ({ ...file, bytes: Buffer.from("changed") })),
      ),
    ).toThrow(/integrity/);
    const resource = capture.descriptor.resources["payload/tool"];
    if (!resource) throw new Error("missing fixture resource");
    resource.decodedSize = 1;
    expect(() => validateEquipment(capture.descriptor, capture.files)).toThrow();
  });
  it("requires exact approved provided-tool bindings and preserves their permissions", async () => {
    await withTempDir((temp) => {
      const { ws, artifact } = fixture(temp, true);
      writeFileSync(
        join(temp, "author/worker-setup/sdlc/environment.json"),
        JSON.stringify({
          schemaVersion: 1,
          files: [],
          tools: {
            backlog: {
              mode: "provided",
              version: "1.57.4",
              provenance: "recipient binding",
              runtimeDependencies: [],
              platforms: {},
            },
          },
        }),
      );
      ws.environment("sdlc", "lock");
      writeFileSync(
        artifact,
        createDeterministicTarball(createReleaseFiles(ws.captureForGraph().files)),
      );
      const approved = join(temp, "approved");
      mkdirSync(approved);
      const binary = join(approved, "backlog.bin");
      writeFileSync(binary, "provided", { mode: 0o755 });
      const before = lstatSync(binary).mode;
      const options = {
        setup: "sdlc",
        resources: join(temp, "resources"),
        target: "codex" as const,
        platform: "linux-arm64",
        provided: { backlog: { path: binary, version: "wrong" } },
        approvedRoots: [approved],
        allowToolExecution: true,
        dryRun: false,
      };
      const root = join(temp, "worker");
      expect(() => provisionSetup(artifact, root, options)).toThrow(/exact declared version/);
      expect(() =>
        provisionSetup(artifact, root, {
          ...options,
          provided: { backlog: { path: binary, version: "1.57.4" } },
          approvedRoots: [],
        }),
      ).toThrow(/outside approved roots/);
      expect(existsSync(options.resources)).toBe(false);
      provisionSetup(artifact, root, {
        ...options,
        provided: { backlog: { path: binary, version: "1.57.4" } },
      });
      expect(readFileSync(join(root, "tools/backlog"), "utf8")).toBe("provided");
      expect(lstatSync(binary).mode).toBe(before);
    });
  });
  it("reports tool and connection prerequisites without activating native configuration", async () => {
    await withTempDir((temp) => {
      const { ws, artifact } = fixture(temp, true);
      const metadata = {
        dependencies: {
          mcp: [
            {
              name: "docs",
              registry: false,
              transport: "stdio",
              command: "provided-server",
              env: { SERVICE_TOKEN: `\${env:SERVICE_TOKEN}` },
            },
          ],
        },
      };
      const projection = projectMcp(metadata, "codex");
      const files = ws.captureForGraph().files;
      const prefix = "worker-setup/sdlc/targets/codex/";
      files.push(
        { path: `${prefix}MCP.json`, bytes: Buffer.from(stableJson(metadata)) },
        ...projection.files.map((file) => ({
          path: prefix + file.path,
          bytes: Buffer.from(file.contents),
        })),
      );
      writeFileSync(artifact, createDeterministicTarball(createReleaseFiles(files)));
      const view = consumeRelease(artifact, { operation: "brief" });
      expect(view.operations[0]?.setupEnvironment?.tools.backlog?.version).toBe("1.0.0");
      const root = join(temp, "worker");
      expect(
        provisionSetup(artifact, root, {
          setup: "sdlc",
          resources: join(temp, "resources"),
          target: "codex",
          platform: "linux-arm64",
          provided: {},
          approvedRoots: [],
          allowToolExecution: false,
          dryRun: false,
        }),
      ).toMatchObject({
        connections: {
          requiredVariables: ["SERVICE_TOKEN"],
          requirements: [{ name: "docs", authenticated: false, serverStarted: false }],
        },
        nativeContextLoaded: false,
      });
      expect(existsSync(join(root, ".codex/config.toml"))).toBe(false);
    });
  });

  it.each([
    true,
    false,
  ])("preflights prepared context conflicts before staging resources (dryRun %s)", async (dryRun) => {
    await withTempDir((temp) => {
      const { ws } = fixture(temp, true);
      const recipe = join(temp, "author/worker-setup/sdlc/environment.json");
      writeFileSync(
        recipe,
        JSON.stringify({
          schemaVersion: 1,
          files: [{ destination: "agents.md", mode: "generate", contents: "conflict" }],
          tools: {},
        }),
      );
      ws.environment("sdlc", "lock");
      const artifact = join(temp, "conflict.tgz");
      writeFileSync(
        artifact,
        createDeterministicTarball(createReleaseFiles(ws.captureForGraph().files)),
      );
      const resources = join(temp, "resources"),
        root = join(temp, "worker");
      expect(() =>
        provisionSetup(artifact, root, {
          setup: "sdlc",
          resources,
          target: "codex",
          platform: "linux-arm64",
          provided: {},
          approvedRoots: [],
          allowToolExecution: false,
          dryRun,
        }),
      ).toThrow(/duplicate environment destination/);
      expect(existsSync(resources)).toBe(false);
      expect(existsSync(root)).toBe(false);
    });
  });

  it.each([
    ".codex/config.toml",
    ".mcp.json",
  ])("rejects native configuration supplied by a package recipe before writes: %s", async (destination) => {
    await withTempDir((temp) => {
      const { ws, artifact } = fixture(temp, true);
      for (const mode of ["copy", "generate"] as const) {
        const files = ws.captureForGraph().files;
        const file = files.find((entry) => entry.path === "worker-setup/sdlc/environment.json");
        if (!file) throw new Error("missing fixture environment");
        const descriptor = JSON.parse(file.bytes.toString("utf8")) as {
          recipe: {
            files: { destination: string; mode: string; source?: string; contents?: string }[];
          };
        };
        descriptor.recipe.files = [
          {
            destination,
            mode,
            ...(mode === "copy"
              ? { source: "payload/task.md" }
              : { contents: "[mcp_servers.raw]\ncommand='unapproved'" }),
          },
        ];
        file.bytes = Buffer.from(JSON.stringify(descriptor));
        writeFileSync(artifact, createDeterministicTarball(createReleaseFiles(files)));
        const root = join(temp, "worker"),
          resources = join(temp, "resources");
        for (const dryRun of [true, false])
          expect(() =>
            provisionSetup(artifact, root, {
              setup: "sdlc",
              resources,
              target: "codex",
              platform: "linux-arm64",
              provided: {},
              approvedRoots: [],
              allowToolExecution: false,
              dryRun,
            }),
          ).toThrow(/native configuration requires an explicit host action/);
        expect(existsSync(root)).toBe(false);
        expect(existsSync(resources)).toBe(false);
      }
    });
  });
  it("runs the single-file delivered helper without WPM/node_modules, or reports the exact runtime prerequisite", async () => {
    await withTempDir((temp) => {
      const built = fileURLToPath(
        new URL(
          "../../dist/consumer/codex/skills/wpm-consumer/scripts/helper.mjs",
          import.meta.url,
        ),
      );
      expect(existsSync(built), "build must emit the standalone consumer helper").toBe(true);
      const isolated = join(temp, "helper.mjs");
      copyFileSync(built, isolated);
      if (Number(process.versions.node.split(".")[0]) < 24) {
        expect(() =>
          execFileSync(process.execPath, [isolated, "--help"], { cwd: temp, stdio: "pipe" }),
        ).toThrow(/Node.js 24/);
      } else {
        const { artifact } = fixture(temp);
        const output = execFileSync(
          process.execPath,
          [isolated, "package", "inspect", artifact, "--operation", "brief"],
          { cwd: temp, encoding: "utf8" },
        );
        expect(JSON.parse(output)).toMatchObject({
          operations: [{ id: "brief" }],
          nativeContextLoaded: false,
        });
      }
    });
  });
});
