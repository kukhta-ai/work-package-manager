import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { consumeRelease } from "../../src/vnext/adapters/consumer.js";
import { PackageWorkspace } from "../../src/vnext/adapters/package-workspace.js";
import { provisionSetup } from "../../src/vnext/adapters/provision.js";
import { ReleaseWorkspace } from "../../src/vnext/adapters/releases.js";
import { VnextWorkspace } from "../../src/vnext/adapters/workspace.js";
import { withTempDir } from "../helpers/tmpdir.js";

function recipe(
  directory: string,
  files: unknown[],
  imports: { dependency: string; setup: string }[] = [],
) {
  const ws = new VnextWorkspace(directory);
  writeFileSync(
    join(directory, "worker-setup/sdlc/environment.json"),
    JSON.stringify({ schemaVersion: 1, files, tools: {}, imports }),
  );
  ws.environment("sdlc", "lock");
}
function setup(temp: string) {
  const graph = new PackageWorkspace(temp);
  graph.init();
  for (const name of ["app", "lib"]) {
    graph.create(name);
    const ws = new VnextWorkspace(join(temp, "packages", name));
    ws.createSetup("sdlc");
    ws.environment("sdlc", "init");
    ws.environment("sdlc", "lock");
  }
  return { graph, app: join(temp, "packages/app"), lib: join(temp, "packages/lib") };
}

describe("frozen environment imports", () => {
  it("prepares templates through a direct runtime dependency without executing dependency operations", async () => {
    await withTempDir((temp) => {
      const { graph, app, lib } = setup(temp);
      mkdirSync(join(lib, "payload"));
      writeFileSync(join(lib, "payload/state.md"), "starter");
      recipe(lib, [{ destination: "backlog/state.md", mode: "copy", source: "payload/state.md" }]);
      recipe(app, [], [{ dependency: "lib", setup: "sdlc" }]);
      graph.editDependency(app, "lib", { source: "workspace", range: "*" }, "dependencies", true);
      graph.lock(app);
      const artifact = join(temp, "release.tgz");
      new ReleaseWorkspace(temp).build({ name: "app", out: artifact });
      const { instances } = consumeRelease(artifact);
      expect(instances).toHaveLength(2);
      const dependency = instances?.find((item) => item.name === "lib");
      if (!dependency) throw new Error("missing dependency");
      expect(dependency).toMatchObject({ root: false, dependencies: [], version: "0.1.0" });
      expect(instances?.find((item) => item.root)).toMatchObject({
        name: "app",
        dependencies: [dependency.id],
      });
      const leaf = consumeRelease(artifact, { instance: dependency.id });
      expect(leaf.instances).toBeUndefined();
      const result = provisionSetup(artifact, join(temp, "worker"), {
        setup: "sdlc",
        resources: join(temp, "resources"),
        target: "codex",
        platform: "linux-arm64",
        provided: {},
        approvedRoots: [],
        allowToolExecution: false,
        dryRun: true,
      }) as { spec: { entries: { destination: string; mode: string }[] } };
      expect(
        result.spec.entries.find((entry) => entry.destination === "backlog/state.md"),
      ).toMatchObject({ mode: "copy" });
    });
  });

  it.each([
    "dev",
    "cycle",
    "conflict",
  ] as const)("rejects %s imports before release publication", async (scenario) => {
    await withTempDir((temp) => {
      const { graph, app, lib } = setup(temp);
      recipe(
        app,
        scenario === "conflict"
          ? [{ destination: "same.txt", mode: "generate", contents: "app" }]
          : [],
        [{ dependency: "lib", setup: "sdlc" }],
      );
      recipe(
        lib,
        scenario === "conflict"
          ? [{ destination: "same.txt", mode: "generate", contents: "lib" }]
          : [],
        scenario === "cycle" ? [{ dependency: "app", setup: "sdlc" }] : [],
      );
      graph.editDependency(
        app,
        "lib",
        { source: "workspace", range: "*" },
        scenario === "dev" ? "devDependencies" : "dependencies",
        true,
      );
      if (scenario === "cycle")
        graph.editDependency(lib, "app", { source: "workspace", range: "*" }, "dependencies", true);
      graph.lock(app);
      const artifact = join(temp, "invalid.tgz");
      expect(() => new ReleaseWorkspace(temp).build({ name: "app", out: artifact })).toThrow();
      expect(existsSync(artifact)).toBe(false);
    });
  });
});
