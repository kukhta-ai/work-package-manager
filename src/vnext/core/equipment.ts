import { Ajv } from "ajv";
import { assertPortablePath, assertSourcePath } from "./model.js";

export interface EquipmentRecipe {
  schemaVersion: 1;
  imports?: { dependency: string; setup: string }[];
  files: {
    destination: string;
    source?: string;
    contents?: string;
    mode: "copy" | "generate" | "directory";
  }[];
  tools: Record<
    string,
    {
      mode: "vendored" | "provided";
      version: string;
      provenance: string;
      runtimeDependencies: string[];
      platforms: Record<string, { source: string }>;
    }
  >;
}
const validate = new Ajv({ allErrors: true }).compile<EquipmentRecipe>({
  type: "object",
  additionalProperties: false,
  required: ["schemaVersion", "files", "tools"],
  properties: {
    schemaVersion: { const: 1 },
    imports: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["dependency", "setup"],
        properties: {
          dependency: { type: "string", pattern: "^[a-z][a-z0-9-]*$" },
          setup: { type: "string", pattern: "^[a-z][a-z0-9-]*$" },
        },
      },
    },
    files: {
      type: "array",
      maxItems: 10000,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["destination", "mode"],
        properties: {
          destination: { type: "string" },
          source: { type: "string", minLength: 1 },
          contents: { type: "string" },
          mode: { enum: ["copy", "generate", "directory"] },
        },
      },
    },
    tools: {
      type: "object",
      propertyNames: { pattern: "^[a-z][a-z0-9-]*$" },
      additionalProperties: {
        type: "object",
        additionalProperties: false,
        required: ["mode", "version", "provenance", "runtimeDependencies", "platforms"],
        properties: {
          mode: { enum: ["vendored", "provided"] },
          version: { type: "string", minLength: 1 },
          provenance: { type: "string", minLength: 1 },
          runtimeDependencies: { type: "array", uniqueItems: true, items: { type: "string" } },
          platforms: {
            type: "object",
            propertyNames: { pattern: "^(linux|darwin|win32)-(arm64|x64)$" },
            additionalProperties: {
              type: "object",
              additionalProperties: false,
              required: ["source"],
              properties: { source: { type: "string" } },
            },
          },
        },
      },
    },
  },
});

/** Author-side equipment is portable data; it cannot name recipient absolute paths or execute code. */
export function parseEquipment(value: unknown): EquipmentRecipe {
  if (!validate(value))
    throw new Error(`invalid environment recipe: ${JSON.stringify(validate.errors)}`);
  const paths = new Map<string, string>();
  for (const file of value.files) {
    assertPortablePath(file.destination);
    const key = file.destination.normalize("NFC").toLowerCase();
    if (
      [".codex", ".claude", ".hermes", ".mcp.json", ".env", ".npmrc", ".ssh", ".aws"].some((part) =>
        key.split("/").includes(part),
      ) ||
      key.includes(".agents/plugins/")
    )
      throw new Error("native configuration requires an explicit host action");
    if (
      paths.has(key) ||
      key.startsWith("tools/") ||
      key === "tools" ||
      key.split("/").some((p) => p.startsWith(".wpm-env") || p.startsWith("wpm-repo-"))
    )
      throw new Error("conflicting or reserved recipe destination");
    paths.set(key, file.mode);
    if (
      (file.mode === "copy") !== (file.source !== undefined) ||
      (file.mode === "generate") !== (file.contents !== undefined)
    )
      throw new Error("invalid recipe file mode");
    if (file.source) {
      assertSourcePath(file.source);
      if (!file.source.startsWith("payload/"))
        throw new Error("recipe resources must be explicit payload sources");
    }
  }
  for (const path of paths.keys()) {
    const ancestors = path.split("/");
    ancestors.pop();
    while (ancestors.length) {
      const mode = paths.get(ancestors.join("/"));
      if (mode !== undefined && mode !== "directory") throw new Error("overlapping recipe files");
      ancestors.pop();
    }
  }
  for (const [name, tool] of Object.entries(value.tools)) {
    if ((tool.mode === "vendored") !== Object.keys(tool.platforms).length > 0)
      throw new Error("vendored tools need platforms; provided tools do not contain distributions");
    for (const variant of Object.values(tool.platforms)) {
      assertSourcePath(variant.source);
      if (!variant.source.startsWith("payload/"))
        throw new Error("tool distributions must be payload sources");
    }
    if (
      tool.runtimeDependencies.includes(name) ||
      (!value.imports?.length &&
        tool.runtimeDependencies.some((dep) => !Object.hasOwn(value.tools, dep)))
    )
      throw new Error("missing or recursive runtime tool dependency");
  }
  const visiting = new Set<string>(),
    done = new Set<string>();
  const visit = (name: string): void => {
    if (visiting.has(name)) throw new Error("tool runtime dependency cycle");
    if (done.has(name)) return;
    visiting.add(name);
    for (const dep of value.tools[name]?.runtimeDependencies ?? []) visit(dep);
    visiting.delete(name);
    done.add(name);
  };
  for (const name of Object.keys(value.tools)) visit(name);
  return value;
}
