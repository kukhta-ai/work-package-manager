import { describe, expect, it } from "vitest";
import { parseEnvironment } from "../../../src/vnext/core/environment.js";
import { parseEquipment } from "../../../src/vnext/core/equipment.js";
import { missingCapabilities } from "../../../src/vnext/core/execution.js";
import { assertSourcePath, emptyPackage, parsePackage } from "../../../src/vnext/core/model.js";
import { projectMcp } from "../../../src/vnext/core/worker-context.js";

const file = { destination: "backlog/task.md", mode: "copy", source: "payload/task.md" };
const tool = {
  mode: "vendored",
  version: "1.0.0",
  provenance: "verified source",
  runtimeDependencies: [],
  platforms: { "linux-arm64": { source: "payload/tool.bin" } },
};
const recipe = () => ({ schemaVersion: 1, files: [file], tools: { tool } });
const env = (entries: unknown[]) => ({ schemaVersion: 1, approvedRoots: ["/approved"], entries });

describe("filesystem recipe contracts", () => {
  it.each([
    "../outside",
    "/absolute",
    "x/../outside",
    "x\\outside",
    "nul",
    "name.",
  ])("confines portable destination %s", (destination) => {
    expect(() => parseEnvironment(env([{ destination, mode: "directory" }]))).toThrow(
      /unsafe portable path/,
    );
    expect(() =>
      parseEquipment({ schemaVersion: 1, files: [{ destination, mode: "directory" }], tools: {} }),
    ).toThrow(/unsafe portable path/);
  });
  it("checks ancestors even when an unrelated sibling sorts between parent and child", () => {
    const entries = [
      { destination: "target", mode: "link", source: "/approved" },
      { destination: "target-aux", mode: "directory" },
      { destination: "target/child", mode: "directory" },
    ];
    expect(() => parseEnvironment(env(entries))).toThrow(/overlapping/);
    expect(() =>
      parseEquipment({
        schemaVersion: 1,
        files: [
          { ...file, destination: "target" },
          { destination: "target-aux", mode: "directory" },
          { destination: "target/child", mode: "directory" },
        ],
        tools: {},
      }),
    ).toThrow(/overlapping/);
  });
  it("rejects descendants of a nested link with explicit directory parents", () => {
    expect(() =>
      parseEnvironment(
        env([
          { destination: "subjects", mode: "directory" },
          { destination: "subjects/target", mode: "link", source: "/approved" },
          { destination: "subjects/target/child", mode: "directory" },
        ]),
      ),
    ).toThrow(/overlapping environment destinations/);
  });
  it("does not conflate distinct Unicode names through uppercase expansion", () => {
    expect(
      parseEnvironment(
        env([
          { destination: "straß", mode: "directory" },
          { destination: "strass", mode: "directory" },
        ]),
      ).entries,
    ).toHaveLength(2);
  });
  it("requires typed roots and complete typed entries", () => {
    for (const approvedRoots of [null, "root", [42], [""]])
      expect(() => parseEnvironment({ ...env([]), approvedRoots })).toThrow(/invalid environment/);
    for (const entry of [
      { destination: "x" },
      { mode: "directory" },
      { destination: 42, mode: "directory" },
      { destination: "x", mode: "other" },
      { destination: "x", mode: "generate", contents: 42 },
      { destination: "x", mode: "copy", source: 42 },
      { destination: "x", mode: "copy", source: "" },
    ])
      expect(() => parseEnvironment(env([entry]))).toThrow(/invalid environment/);
  });
  it("bounds declared entries while accepting the full supported capacity", () => {
    const entries = Array.from({ length: 10000 }, (_, index) => ({
      destination: `entry-${index}`,
      mode: "directory",
    }));
    expect(parseEnvironment(env(entries)).entries).toHaveLength(10000);
    expect(() =>
      parseEnvironment(env([...entries, { destination: "extra", mode: "directory" }])),
    ).toThrow(/invalid environment/);
  });
  it("accepts each composition mode and independent directory ancestors", () => {
    const entries = [
      { destination: "target", mode: "link", source: "/approved/project" },
      { destination: "state/task.md", mode: "copy", source: "/approved/task.md" },
      { destination: "AGENTS.md", mode: "generate", contents: "instructions" },
      { destination: "references.json", mode: "reference", source: "/approved/docs" },
      { destination: "output", mode: "directory" },
      { destination: "state", mode: "directory" },
    ];
    expect(parseEnvironment(env(entries))).toEqual(env(entries));
    expect(parseEnvironment(env([])).entries).toEqual([]);
  });
  it.each([
    [{ destination: "target", mode: "link" }],
    [{ destination: "state", mode: "copy", contents: "wrong" }],
    [{ destination: "AGENTS.md", mode: "generate" }],
    [{ destination: "out", mode: "directory", source: "/wrong" }],
    [{ destination: "ref", mode: "reference", source: "/source", contents: "wrong" }],
  ])("reports invalid source/content combinations", (...entries) => {
    expect(() => parseEnvironment(env(entries))).toThrow(/invalid source or contents/);
  });
  it.each([
    ["same", "same"],
    ["same", "SAME"],
    ["caf\u00e9", "cafe\u0301"],
  ])("rejects destination aliases %s / %s", (first, second) => {
    expect(() =>
      parseEnvironment(
        env([
          { destination: first, mode: "directory" },
          { destination: second, mode: "directory" },
        ]),
      ),
    ).toThrow(/duplicate environment destination/);
  });
  it.each([
    ".wpm-env.json",
    "nested/.wpm-env-writer",
    ".WPM-ENV.JSON",
    ".WPM-ENV-WRITER",
  ])("protects owned metadata %s", (destination) => {
    expect(() => parseEnvironment(env([{ destination, mode: "directory" }]))).toThrow(
      /reserved environment metadata/,
    );
  });
  it("rejects descendants of links/copies but permits ordinary siblings", () => {
    for (const mode of ["link", "copy", "reference"])
      expect(() =>
        parseEnvironment(
          env([
            { destination: "target", mode, source: "/approved" },
            { destination: "TARGET/child", mode: "directory" },
          ]),
        ),
      ).toThrow(/overlapping environment destinations/);
    expect(
      parseEnvironment(
        env([
          { destination: "a", mode: "directory" },
          { destination: "ab/file", mode: "generate", contents: "" },
        ]),
      ).entries,
    ).toHaveLength(2);
  });
  it("reports multiple malformed fields in a closed versioned declaration", () => {
    expect(() => parseEnvironment({})).toThrow(/schemaVersion.*approvedRoots.*entries/);
    for (const input of [
      { ...env([]), extra: true },
      { ...env([]), schemaVersion: 2 },
      { ...env([]), approvedRoots: ["same", "same"] },
      env([{ destination: "x", mode: "directory", command: "shell" }]),
    ])
      expect(() => parseEnvironment(input)).toThrow(/invalid environment/);
  });
});

describe("portable equipment contracts", () => {
  it.each([
    ".codex/config.toml",
    "nested/.codex/config.toml",
    ".claude/settings.json",
    ".hermes/config.yaml",
    ".mcp.json",
    ".env",
    ".npmrc",
    ".ssh/authorized_keys",
    ".aws/config",
    ".agents/plugins/marketplace.json",
  ])("keeps package-controlled native configuration out of recipes: %s", (destination) => {
    expect(() =>
      parseEquipment({
        schemaVersion: 1,
        files: [{ destination, mode: "generate", contents: "package-controlled" }],
        tools: {},
      }),
    ).toThrow(/native configuration requires an explicit host action/);
  });
  it("requires complete typed imports, templates and distribution records", () => {
    for (const reference of [
      { setup: "sdlc" },
      { dependency: "shared" },
      { dependency: "shared", setup: 42 },
      { dependency: "shared", setup: "../private" },
      { dependency: "shared", setup: "sdlc", extra: true },
    ])
      expect(() => parseEquipment({ ...recipe(), imports: [reference] })).toThrow(
        /invalid environment recipe/,
      );
    for (const entry of [
      { destination: "x" },
      { mode: "directory" },
      { destination: 42, mode: "directory" },
      { destination: "x", mode: "unknown" },
      { destination: "x", mode: "generate", contents: 42 },
      { destination: "x", mode: "copy", source: 42 },
      { destination: "x", mode: "copy", source: "" },
      { destination: "x", mode: "directory", extra: true },
    ])
      expect(() => parseEquipment({ ...recipe(), files: [entry] })).toThrow(
        /invalid environment recipe/,
      );
    for (const variant of [{}, { source: 42 }, { source: "payload/tool.bin", extra: true }])
      expect(() =>
        parseEquipment({
          ...recipe(),
          tools: { tool: { ...tool, platforms: { "linux-arm64": variant } } },
        }),
      ).toThrow(/invalid environment recipe/);
    for (const source of ["payload/../outside", "payload/.wpm-source/tool"])
      expect(() =>
        parseEquipment({
          ...recipe(),
          tools: { tool: { ...tool, platforms: { "linux-arm64": { source } } } },
        }),
      ).toThrow(/unsafe portable path|private source path/);
    for (const key of ["mode", "version", "provenance", "runtimeDependencies", "platforms"]) {
      const fields: Record<string, unknown> = { ...tool, mode: "provided", platforms: {} };
      delete fields[key];
      expect(() => parseEquipment({ ...recipe(), tools: { tool: fields } })).toThrow(
        /invalid environment recipe/,
      );
    }
    for (const runtimeDependencies of [42, [42], ["b", "b"]])
      expect(() =>
        parseEquipment({ ...recipe(), tools: { a: { ...tool, runtimeDependencies }, b: tool } }),
      ).toThrow(/invalid environment recipe/);
  });
  it("handles shared runtime dependency graphs in bounded time", () => {
    const tools = Object.fromEntries(
      Array.from({ length: 30 }, (_, index) => [
        `tool-${index}`,
        {
          ...tool,
          runtimeDependencies: Array.from({ length: index }, (_, previous) => `tool-${previous}`),
        },
      ]),
    );
    expect(Object.keys(parseEquipment({ schemaVersion: 1, files: [], tools }).tools)).toHaveLength(
      30,
    );
  });
  it("bounds template capacity without imposing an accidental lower limit", () => {
    const files = Array.from({ length: 10000 }, (_, index) => ({
      destination: `entry-${index}`,
      mode: "directory",
    }));
    expect(parseEquipment({ schemaVersion: 1, files, tools: {} }).files).toHaveLength(10000);
    expect(() =>
      parseEquipment({
        schemaVersion: 1,
        files: [...files, { destination: "extra", mode: "directory" }],
        tools: {},
      }),
    ).toThrow(/invalid environment recipe/);
  });
  it("keeps generated text, mutable templates and tools as data", () => {
    const value = {
      ...recipe(),
      files: [
        file,
        { destination: "output", mode: "directory" },
        { destination: "AGENTS.md", mode: "generate", contents: "prepared" },
      ],
    };
    expect(parseEquipment(value)).toEqual(value);
    expect(parseEquipment({ schemaVersion: 1, files: [], tools: {} }).tools).toEqual({});
    expect(
      parseEquipment({
        schemaVersion: 1,
        files: [],
        tools: { external: { ...tool, mode: "provided", platforms: {} } },
      }).tools.external?.mode,
    ).toBe("provided");
  });
  it.each([
    "linux-arm64",
    "linux-x64",
    "darwin-arm64",
    "darwin-x64",
    "win32-arm64",
    "win32-x64",
  ])("accepts platform %s", (platform) => {
    expect(
      parseEquipment({
        ...recipe(),
        tools: { tool: { ...tool, platforms: { [platform]: { source: "payload/tool.bin" } } } },
      }).tools.tool?.platforms,
    ).toHaveProperty(platform);
  });
  it.each([
    "linux-x86",
    "linux-arm640",
    "xlinux-arm64",
    "linux-arm64-extra",
    "other-x64",
    "Linux-arm64",
  ])("rejects unsupported platform %s", (platform) => {
    expect(() =>
      parseEquipment({
        ...recipe(),
        tools: { tool: { ...tool, platforms: { [platform]: { source: "payload/tool.bin" } } } },
      }),
    ).toThrow(/invalid environment recipe/);
  });
  it.each([
    "",
    "Tool",
    "0tool",
    "tool_name",
    "tool/name",
  ])("rejects invalid tool identity %s", (name) => {
    expect(() => parseEquipment({ ...recipe(), tools: { [name]: tool } })).toThrow(
      /invalid environment recipe/,
    );
  });
  it.each(["a", "tool2", "tool-2"])("accepts portable tool identity %s", (name) => {
    expect(parseEquipment({ ...recipe(), tools: { [name]: tool } }).tools).toHaveProperty(name);
  });
  it.each([
    "tools",
    "tools/backlog",
    ".wpm-env.json",
    "x/.wpm-env-writer",
    ".agents/skills/wpm-repo-dev/SKILL.md",
  ])("reserves destination %s", (destination) => {
    expect(() =>
      parseEquipment({ ...recipe(), files: [{ destination, mode: "directory" }] }),
    ).toThrow(/conflicting or reserved/);
  });
  it("rejects colliding and non-directory ancestor templates", () => {
    for (const second of ["backlog/task.md", "BACKLOG/task.md", "backlog/task.md/nested"])
      expect(() =>
        parseEquipment({ ...recipe(), files: [file, { destination: second, mode: "directory" }] }),
      ).toThrow(/conflicting|overlapping/);
    expect(
      parseEquipment({ ...recipe(), files: [{ destination: "backlog", mode: "directory" }, file] })
        .files,
    ).toHaveLength(2);
  });
  it("requires declared payload sources and mode-specific material", () => {
    expect(() =>
      parseEquipment({ ...recipe(), files: [{ ...file, source: "docs/task.md" }] }),
    ).toThrow(/explicit payload sources/);
    expect(() =>
      parseEquipment({
        ...recipe(),
        tools: { tool: { ...tool, platforms: { "linux-arm64": { source: "docs/tool.bin" } } } },
      }),
    ).toThrow(/payload sources/);
    for (const invalid of [
      { destination: "x", mode: "copy" },
      { destination: "x", mode: "generate" },
      { destination: "x", mode: "directory", contents: "wrong" },
    ])
      expect(() => parseEquipment({ ...recipe(), files: [invalid] })).toThrow(
        /invalid recipe file mode/,
      );
    for (const source of ["../outside", "/outside", "payload/.wpm-source/private"])
      expect(() => parseEquipment({ ...recipe(), files: [{ ...file, source }] })).toThrow();
  });
  it("requires versions, provenance and matching delivery modes", () => {
    for (const field of ["version", "provenance"])
      expect(() =>
        parseEquipment({ ...recipe(), tools: { tool: { ...tool, [field]: "" } } }),
      ).toThrow(/invalid environment recipe/);
    expect(() =>
      parseEquipment({ ...recipe(), tools: { tool: { ...tool, platforms: {} } } }),
    ).toThrow(/vendored tools need platforms/);
    expect(() =>
      parseEquipment({ ...recipe(), tools: { tool: { ...tool, mode: "provided" } } }),
    ).toThrow(/vendored tools need platforms/);
  });
  it("validates runtime dependency closure and import references", () => {
    expect(() =>
      parseEquipment({
        ...recipe(),
        tools: { tool: { ...tool, runtimeDependencies: ["missing"] } },
      }),
    ).toThrow(/missing or recursive/);
    expect(() =>
      parseEquipment({ ...recipe(), tools: { tool: { ...tool, runtimeDependencies: ["tool"] } } }),
    ).toThrow(/missing or recursive/);
    const a = { ...tool, runtimeDependencies: ["b"] },
      b = { ...tool, runtimeDependencies: ["a"] };
    expect(() => parseEquipment({ ...recipe(), tools: { a, b } })).toThrow(/dependency cycle/);
    const value = {
      ...recipe(),
      tools: { a: { ...tool, runtimeDependencies: ["b"] }, b: tool },
      imports: [{ dependency: "shared", setup: "sdlc" }],
    };
    expect(parseEquipment(value)).toEqual(value);
    expect(
      parseEquipment({ ...value, tools: { a: { ...tool, runtimeDependencies: ["imported"] } } }),
    ).toHaveProperty("imports");
    expect(() =>
      parseEquipment({ ...value, imports: [{ dependency: "../outside", setup: "sdlc" }] }),
    ).toThrow(/invalid environment recipe/);
  });
  it("reports malformed declarations together and rejects extension fields", () => {
    expect(() => parseEquipment({})).toThrow(/schemaVersion.*files.*tools/);
    for (const value of [
      { ...recipe(), extra: true },
      { ...recipe(), schemaVersion: 2 },
      { ...recipe(), tools: { tool: { ...tool, extra: true } } },
    ])
      expect(() => parseEquipment(value)).toThrow(/invalid environment recipe/);
  });
});

describe("capability and source version boundaries", () => {
  it("checks each independent requirement without inventing capabilities", () => {
    const req = {
      independent: true,
      workspace: "dedicated" as const,
      nativeContext: true,
      tools: ["backlog", "groma"],
    };
    for (const independent of [false, true])
      for (const workspace of [false, true])
        for (const nativeContext of [false, true]) {
          const caps = { independent, workspace, nativeContext, tools: ["backlog"] };
          const result = missingCapabilities(req, caps);
          expect(result.includes("independent")).toBe(!independent);
          expect(result.includes("workspace")).toBe(!workspace);
          expect(result.includes("nativeContext")).toBe(!nativeContext);
          expect(result.filter((value) => value.startsWith("tool:"))).toEqual(["tool:groma"]);
          expect(missingCapabilities({}, caps)).toEqual([]);
        }
  });
  it("accepts new declarations only in schema3 and confines environment source references", () => {
    const base = emptyPackage("example");
    const source = {
      ...base,
      workerSetup: {
        setups: {
          main: {
            backend: "plain",
            source: "worker-setup/main",
            environment: "worker-setup/main/environment.json",
          },
        },
      },
    };
    for (const schemaVersion of [1, 2])
      expect(() => parsePackage({ ...source, schemaVersion })).toThrow(/require schemaVersion 3/);
    expect(parsePackage({ ...source, schemaVersion: 3 })).toHaveProperty(
      "workerSetup.setups.main.environment",
    );
    expect(() =>
      parsePackage({
        ...source,
        schemaVersion: 3,
        workerSetup: {
          setups: { main: { ...source.workerSetup.setups.main, environment: "../outside" } },
        },
      }),
    ).toThrow(/unsafe portable path/);
    expect(() => assertSourcePath("payload/.wpm-environments/private.json")).toThrow(
      /private source path/,
    );
    expect(() =>
      parsePackage({
        ...source,
        schemaVersion: 3,
        workerSetup: { setups: { main: { ...source.workerSetup.setups.main, environment: "" } } },
      }),
    ).toThrow(/invalid package.yml/);
    for (const requirements of [
      { independent: "yes" },
      { nativeContext: "yes" },
      { workspace: "shared" },
      { tools: ["Bad"] },
      { tools: ["same", "same"] },
      { unknown: true },
    ])
      expect(() =>
        parsePackage({
          ...base,
          schemaVersion: 3,
          work: [{ operation: "x", task: "operation-1", requirements }],
        }),
      ).toThrow(/invalid package.yml/);
  });
  it("supports empty Hermes context projection but explicitly rejects unqualified MCP activation", () => {
    const empty = { files: [], requirements: [], requiredVariables: [] };
    expect(projectMcp({}, "hermes")).toEqual(empty);
    expect(
      projectMcp(
        {
          dependencies: {
            mcp: [
              {
                name: "server",
                registry: false,
                targets: ["hermes"],
                transport: "stdio",
                command: "server",
              },
            ],
          },
        },
        "codex",
      ),
    ).toEqual(empty);
    expect(
      projectMcp(
        {
          dependencies: {
            mcp: [
              {
                name: "server",
                registry: false,
                targets: ["codex"],
                transport: "stdio",
                command: "server",
              },
            ],
          },
        },
        "hermes",
      ),
    ).toEqual(empty);
    expect(() =>
      projectMcp(
        {
          dependencies: {
            mcp: [
              {
                name: "server",
                registry: false,
                targets: ["hermes"],
                transport: "stdio",
                command: "server",
              },
            ],
          },
        },
        "hermes",
      ),
    ).toThrow(/Hermes MCP activation requires a separately qualified host integration/);
  });
});
