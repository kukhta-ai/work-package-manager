import { join, resolve } from "node:path";
import type { PackageGraph } from "../core/dependencies.js";
import {
  type ExecutionCapabilities,
  type ExecutionRequirements,
  missingCapabilities,
} from "../core/execution.js";
import type { PreparedEquipment } from "./equipment.js";
import { validateReleaseFiles } from "./package-workspace.js";
import { readReleaseArtifact } from "./release-artifact.js";

interface SavedOperation {
  id: string;
  prerequisites: string[];
  setup: string | null;
  requirements?: ExecutionRequirements;
}
interface SavedContract {
  operations: SavedOperation[];
  groups: Record<string, { operations: string[]; groups: string[] }>;
}

/** Read validated immutable work, without source workspaces, APM, native sessions or execution. */
export function consumeRelease(
  path: string,
  selectors: { operation?: string; group?: string; instance?: string } = {},
  capabilities: ExecutionCapabilities = {
    independent: false,
    workspace: false,
    nativeContext: false,
    tools: [],
  },
) {
  if (selectors.operation && selectors.group)
    throw new Error("select an operation or group, not both");
  const artifact = readReleaseArtifact(resolve(path));
  const outer = validateReleaseFiles(
    artifact.files.filter((file) => file.path !== "release-manifest.json"),
  );
  let prefix = "";
  const graph = outer.schemaVersion === 2 ? (outer.graph as PackageGraph) : undefined;
  if (graph) {
    const id = selectors.instance ?? graph.root;
    if (!Object.hasOwn(graph.nodes, id)) throw new Error("unknown package instance");
    prefix = `packages/${id.slice(0, 16)}/`;
  } else if (selectors.instance) throw new Error("plain package has no instance selector");
  const text = (name: string): string => {
    const file = artifact.files.find((entry) => entry.path === `${prefix}${name}`);
    if (!file) throw new Error(`missing prepared content: ${name}`);
    return file.bytes.toString("utf8");
  };
  const contract = JSON.parse(text("contract.json")) as SavedContract;
  let selected = contract.operations.map((operation) => operation.id);
  if (selectors.operation) selected = [selectors.operation];
  if (selectors.group) {
    selected = [];
    const visit = (id: string) => {
      const group = Object.hasOwn(contract.groups, id) ? contract.groups[id] : undefined;
      if (!group) throw new Error("unknown operation group");
      selected.push(...group.operations);
      for (const child of group.groups) visit(child);
    };
    visit(selectors.group);
    selected = [...new Set(selected)];
  }
  const operations = selected.map((id) => {
    const operation = contract.operations.find((entry) => entry.id === id);
    if (!operation) throw new Error(`unknown operation: ${id}`);
    const equipmentFile = operation.setup
      ? artifact.files.find(
          (entry) => entry.path === `${prefix}worker-setup/${operation.setup}/environment.json`,
        )
      : undefined;
    const equipment = equipmentFile
      ? (JSON.parse(equipmentFile.bytes.toString("utf8")) as PreparedEquipment)
      : undefined;
    return {
      ...operation,
      instructions: text(`operations/${id}.md`),
      setupInstructions: operation.setup ? text(`worker-setup/${operation.setup}/WORKER.md`) : null,
      setupEnvironment: equipment
        ? {
            tools: equipment.recipe.tools,
            imports: equipment.recipe.imports ?? [],
            files: equipment.recipe.files.map((file) => ({
              destination: file.destination,
              mode: file.mode,
            })),
          }
        : null,
      missingCapabilities: missingCapabilities(operation.requirements ?? {}, capabilities),
    };
  });
  return {
    schemaVersion: 1 as const,
    identity: artifact.identity,
    contentDigest: artifact.contentDigest,
    artifactDigest: artifact.artifactDigest,
    integrity: artifact.manifestPresent ? "recorded" : "unrecorded",
    publisherTrust: "unverified",
    ...(graph && !selectors.instance
      ? {
          instances: Object.entries(graph.nodes).map(([id, node]) => ({
            id,
            name: node.record.name,
            version: node.record.version,
            root: id === graph.root,
            dependencies: node.edges.flatMap((edge) => (edge.target ? [edge.target] : [])),
          })),
        }
      : {}),
    selection: {
      ...(selectors.operation ? { operation: selectors.operation } : {}),
      ...(selectors.group ? { group: selectors.group } : {}),
      ...(selectors.instance ? { instance: selectors.instance } : {}),
    },
    operations,
    externalPrerequisites: [
      ...new Set(
        operations.flatMap((op) => op.prerequisites).filter((id) => !selected.includes(id)),
      ),
    ],
    capabilities: { ...capabilities, provenance: "recipient-declared; not host qualification" },
    execution: "personal-agent-owned",
    nativeContextLoaded: false,
    artifact: join(resolve(path)),
  };
}
