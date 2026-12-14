import { chmodSync, existsSync, lstatSync, mkdirSync, statfsSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  type EnvironmentEntry,
  type EnvironmentSpec,
  parseEnvironment,
} from "../core/environment.js";
import { assertSlug, stableJson } from "../core/model.js";
import { projectMcp } from "../core/worker-context.js";
import {
  digest,
  inside,
  jsonFile,
  ordinaryPath,
  regularBytes,
  withWriter,
  writeRecord,
} from "./consumer-files.js";
import { EnvironmentComposer } from "./environment.js";
import { resolveEnvironmentImports } from "./environment-imports.js";
import { decodeResource } from "./equipment.js";
import { validateReleaseFiles } from "./package-workspace.js";
import { assertPortableTree } from "./portable-tree.js";
import { readReleaseArtifact } from "./release-artifact.js";

interface ProvisionOptions {
  setup: string;
  resources: string;
  target: "codex" | "hermes";
  platform: string;
  provided: Record<string, { path: string; version: string }>;
  approvedRoots: string[];
  allowToolExecution: boolean;
  instance?: string;
  dryRun: boolean;
}

/** Prepare package resources, then compose an optional environment; never launch supplied tools. */
export function provisionSetup(
  artifactPath: string,
  environmentRoot: string,
  options: ProvisionOptions,
): unknown {
  assertSlug(options.setup);
  if (
    !["codex", "hermes"].includes(options.target) ||
    !/^(linux|darwin|win32)-(arm64|x64)$/.test(options.platform)
  )
    throw new Error("unsupported target or platform");
  const environment = ordinaryPath(environmentRoot),
    resources = ordinaryPath(options.resources);
  if (inside(environment, resources) || inside(resources, environment))
    throw new Error("resources and mutable environment roots must be separate");
  const artifact = readReleaseArtifact(resolve(artifactPath));
  const outer = validateReleaseFiles(
    artifact.files.filter((file) => file.path !== "release-manifest.json"),
  );
  const graph =
    outer.schemaVersion === 2
      ? (outer.graph as { root: string; nodes: Record<string, unknown> })
      : undefined;
  const id = options.instance ?? graph?.root;
  if (id && !graph?.nodes[id]) throw new Error("unknown package instance");
  const prefix = id ? `packages/${id.slice(0, 16)}/` : "";
  const own = artifact.files
    .filter((file) => file.path.startsWith(prefix))
    .map((file) => ({ path: file.path.slice(prefix.length), bytes: file.bytes }));
  const setupPrefix = `worker-setup/${options.setup}/`;
  const worker = own.find((file) => file.path === `${setupPrefix}WORKER.md`);
  if (!worker) throw new Error("unknown prepared setup");
  const equipment = resolveEnvironmentImports(
    artifact.files.filter((file) => file.path !== "release-manifest.json"),
    options.setup,
    id,
  );
  const descriptor = equipment?.descriptor;
  const staged = new Map<string, Buffer>();
  const entries: EnvironmentEntry[] = [];
  const roots = [resources, ...options.approvedRoots];
  if (descriptor) {
    const need = new Set(
      descriptor.recipe.files.flatMap((file) => (file.source ? [file.source] : [])),
    );
    for (const [name, tool] of Object.entries(descriptor.recipe.tools)) {
      if (tool.mode === "provided") {
        const provided = options.provided[name];
        if (!provided || provided.version !== tool.version)
          throw new Error(`provided tool ${name} needs exact declared version ${tool.version}`);
        const path = ordinaryPath(provided.path);
        if (
          !options.approvedRoots.some((root) => ordinaryPath(root) === root && inside(root, path))
        )
          throw new Error("provided tool outside approved roots");
        regularBytes(path);
        entries.push({ destination: `tools/${name}`, mode: "link", source: path });
      } else {
        const variant = tool.platforms[options.platform];
        if (!variant) throw new Error(`tool ${name} has no ${options.platform} distribution`);
        need.add(variant.source);
        const resource = descriptor.resources[variant.source];
        if (!resource) throw new Error("missing tool resource");
        entries.push({
          destination: `tools/${name}`,
          mode: "link",
          source: join(resources, resource.decodedSha256),
        });
      }
    }
    for (const source of need) {
      const resource = descriptor.resources[source];
      if (!resource) throw new Error("missing resource");
      const bytes = equipment?.files.find((file) => file.path === resource.path)?.bytes;
      if (!bytes) throw new Error("missing encoded resource");
      staged.set(resource.decodedSha256, decodeResource(bytes, resource));
    }
    for (const file of descriptor.recipe.files) {
      if (file.mode === "copy") {
        const resource = descriptor.resources[file.source ?? ""];
        if (!resource) throw new Error("missing template resource");
        entries.push({
          destination: file.destination,
          mode: "copy",
          source: join(resources, resource.decodedSha256),
        });
      } else entries.push({ ...file });
    }
  }
  const nativePrefix = `${setupPrefix}targets/${options.target}/`;
  const native = own.filter((file) => file.path.startsWith(nativePrefix));
  const connectionMetadata = native.find((file) => file.path === `${nativePrefix}MCP.json`);
  const connections = projectMcp(
    connectionMetadata ? JSON.parse(connectionMetadata.bytes.toString("utf8")) : {},
    options.target,
  );
  const agentContext = native.find((file) => file.path === `${nativePrefix}AGENTS.md`);
  const instructions = Buffer.concat([
    worker.bytes,
    Buffer.from("\n"),
    agentContext?.bytes ?? Buffer.alloc(0),
  ]);
  staged.set(digest(instructions), instructions);
  if (!entries.some((entry) => entry.destination === "AGENTS.md"))
    entries.push({
      destination: "AGENTS.md",
      mode: "copy",
      source: join(resources, digest(instructions)),
    });
  for (const file of native) {
    const destination = file.path.slice(nativePrefix.length);
    if (destination === "AGENTS.md") continue;
    // Connection declarations are not activated through filesystem composition.
    if (
      destination === "MCP.json" ||
      destination === ".mcp.json" ||
      destination === ".codex/config.toml"
    )
      continue;
    const sha = digest(file.bytes);
    staged.set(sha, file.bytes);
    entries.push({ destination, mode: "copy", source: join(resources, sha) });
  }
  const spec: EnvironmentSpec = { schemaVersion: 1, approvedRoots: roots, entries };
  parseEnvironment(spec);
  assertPortableTree(
    entries.map((entry) => ({
      path: entry.destination,
      kind: entry.mode === "directory" ? "directory" : "file",
    })),
  );
  const expandedPaths = new Set(
    entries.flatMap((entry) =>
      entry.destination.split("/").map((_, index, parts) => parts.slice(0, index + 1).join("/")),
    ),
  );
  if (expandedPaths.size > 20000) throw new Error("environment has too many entries");
  for (const root of options.approvedRoots) {
    if (ordinaryPath(root) !== root || !lstatSync(root).isDirectory())
      throw new Error("approved roots must be canonical directories");
  }
  if (
    !lstatSync(dirname(environment)).isDirectory() ||
    !lstatSync(dirname(resources)).isDirectory()
  )
    throw new Error("environment and resources parents must exist");
  const subject = digest(
    stableJson({
      content: artifact.contentDigest,
      instance: id ?? null,
      setup: options.setup,
      target: options.target,
      platform: options.platform,
      files: [...staged.keys()].sort(),
    }),
  );
  const record = { schemaVersion: 1, subject, files: [...staged.keys()].sort() };
  if (existsSync(environment)) {
    const current = new EnvironmentComposer(environment).inspect().inventory;
    if (current.status === "detached" || current.specDigest !== digest(stableJson(spec)))
      throw new Error("environment belongs to another composition");
  }
  const metadata = join(resources, ".wpm-resources.json");
  const validateExisting = () => {
    if (stableJson(jsonFile(metadata)) !== stableJson(record))
      throw new Error("resource directory belongs to another preparation");
    for (const [name, bytes] of staged)
      if (
        existsSync(join(resources, name)) &&
        digest(regularBytes(join(resources, name))) !== digest(bytes)
      )
        throw new Error("prepared resource changed");
  };
  if (existsSync(resources)) validateExisting();
  const missingResources = [...staged].filter(([name]) => !existsSync(join(resources, name)));
  const cacheBytes = missingResources.reduce((sum, [, bytes]) => sum + bytes.length, 0);
  const workspaceBytes = entries.reduce(
    (sum, entry) =>
      sum +
      (entry.mode === "generate"
        ? Buffer.byteLength(entry.contents ?? "")
        : entry.mode === "copy"
          ? (staged.get((entry.source ?? "").split(/[\\/]/).at(-1) ?? "")?.length ?? 0)
          : 0),
    0,
  );
  const environmentDevice = existsSync(environment) ? environment : dirname(environment);
  const resourcesDevice = existsSync(resources) ? resources : dirname(resources);
  const environmentDisk = statfsSync(environmentDevice);
  const workspaceRequired =
    existsSync(environment) &&
    new EnvironmentComposer(environment).inspect().inventory.status === "ready"
      ? 32 * 1024
      : workspaceBytes +
        [...expandedPaths].reduce(
          (sum, path) => sum + Buffer.byteLength(path) + 256 + environmentDisk.bsize,
          0,
        ) +
        64 * 1024;
  if (environmentDisk.bavail * environmentDisk.bsize < workspaceRequired)
    throw new Error("insufficient environment disk space");
  const disk = statfsSync(resourcesDevice);
  const cacheRequired =
    cacheBytes +
    Buffer.byteLength(stableJson(spec)) +
    Buffer.byteLength(stableJson(record)) +
    (missingResources.length + 4) * disk.bsize +
    64 * 1024;
  const requiredBytes = cacheRequired + workspaceRequired;
  const sharedDisk = lstatSync(environmentDevice).dev === lstatSync(resourcesDevice).dev;
  if (disk.bavail * disk.bsize < (sharedDisk ? requiredBytes : cacheRequired))
    throw new Error(`insufficient resource disk space; need ${requiredBytes} bytes`);
  if (options.dryRun)
    return {
      dryRun: true,
      requiredBytes,
      spec,
      toolchain: descriptor?.recipe.tools ?? {},
      connections,
      nativeContextLoaded: false,
    };
  if (!existsSync(resources)) {
    mkdirSync(resources, { mode: 0o700 });
    writeFileSync(metadata, stableJson(record), { flag: "wx", mode: 0o600 });
  }
  withWriter(resources, () => {
    validateExisting();
    for (const [name, bytes] of staged)
      if (!existsSync(join(resources, name)))
        writeFileSync(join(resources, name), bytes, { flag: "wx", mode: 0o600 });
    if (options.allowToolExecution && descriptor)
      for (const tool of Object.values(descriptor.recipe.tools)) {
        const source = tool.platforms[options.platform]?.source;
        if (tool.mode !== "vendored" || !source) continue;
        const resource = descriptor.resources[source];
        if (!resource) throw new Error("missing executable resource");
        chmodSync(ordinaryPath(join(resources, resource.decodedSha256)), 0o700);
      }
    writeRecord(join(resources, "environment-spec.json"), spec);
  });
  return {
    requiredBytes,
    resources,
    toolchain: descriptor?.recipe.tools ?? {},
    connections,
    environment: new EnvironmentComposer(environment).apply(spec),
    nativeContextLoaded: false,
    requiredHostActions: [
      "Load context explicitly or qualify native discovery",
      "Configure and authenticate any declared connections in the host",
    ],
  };
}
