import type { EquipmentRecipe } from "../core/equipment.js";
import { stableJson } from "../core/model.js";
import { digest } from "./consumer-files.js";
import { type PreparedEquipment, validateEquipment } from "./equipment.js";
import type { PackageFile } from "./package-archive.js";

interface Graph {
  root: string;
  nodes: Record<string, { edges: { name: string; kind: string; target?: string }[] }>;
}

/** Compose files/tools only through direct frozen runtime edges; context remains APM-owned. */
export function resolveEnvironmentImports(
  files: PackageFile[],
  setup: string,
  instance?: string,
): { descriptor: PreparedEquipment; files: PackageFile[] } | undefined {
  const contract = JSON.parse(
    files.find((file) => file.path === "contract.json")?.bytes.toString("utf8") ?? "null",
  ) as { schemaVersion: number; graph?: Graph };
  const graph = contract.schemaVersion === 2 ? contract.graph : undefined;
  const pool = new Map<string, PackageFile>();
  const resources: PreparedEquipment["resources"] = {};
  const tools: EquipmentRecipe["tools"] = {};
  const entries: EquipmentRecipe["files"] = [];
  const active = new Set<string>(),
    done = new Set<string>();
  const visit = (name: string, id?: string): boolean => {
    const key = `${id ?? "root"}:${name}`;
    if (active.has(key)) throw new Error("environment import cycle");
    if (done.has(key)) return true;
    const prefix = id ? `packages/${id.slice(0, 16)}/` : "";
    const own = files
      .filter((file) => file.path.startsWith(prefix))
      .map((file) => ({ path: file.path.slice(prefix.length), bytes: file.bytes }));
    const file = own.find((entry) => entry.path === `worker-setup/${name}/environment.json`);
    if (!file) return false;
    const descriptor = validateEquipment(JSON.parse(file.bytes.toString("utf8")), own);
    active.add(key);
    for (const reference of descriptor.recipe.imports ?? []) {
      const node = id ? graph?.nodes[id] : undefined;
      const edge = node?.edges.find(
        (entry) => entry.name === reference.dependency && entry.kind !== "devDependencies",
      );
      if (!edge?.target || !visit(reference.setup, edge.target))
        throw new Error("environment import needs a direct available runtime dependency setup");
    }
    const names: Record<string, string> = {};
    for (const [source, resource] of Object.entries(descriptor.resources)) {
      const locator = `payload/imports/${digest(key)}/${source.slice("payload/".length)}`;
      names[source] = locator;
      resources[locator] = resource;
      const bytes = own.find((entry) => entry.path === resource.path)?.bytes;
      if (!bytes) throw new Error("missing imported resource");
      pool.set(resource.path, { path: resource.path, bytes });
    }
    for (const entry of descriptor.recipe.files)
      entries.push(entry.source ? { ...entry, source: names[entry.source] ?? "" } : entry);
    for (const [name, tool] of Object.entries(descriptor.recipe.tools)) {
      const remapped = {
        ...tool,
        platforms: Object.fromEntries(
          Object.entries(tool.platforms).map(([platform, variant]) => [
            platform,
            { source: names[variant.source] ?? "" },
          ]),
        ),
      };
      if (Object.hasOwn(tools, name) && stableJson(tools[name]) !== stableJson(remapped))
        throw new Error("conflicting imported tool");
      tools[name] = remapped;
    }
    active.delete(key);
    done.add(key);
    return true;
  };
  if (!visit(setup, instance ?? graph?.root)) return undefined;
  const descriptor: PreparedEquipment = {
    schemaVersion: 1,
    recipe: { schemaVersion: 1, files: entries, tools },
    resources,
  };
  validateEquipment(descriptor, [...pool.values()]);
  return { descriptor, files: [...pool.values()] };
}
