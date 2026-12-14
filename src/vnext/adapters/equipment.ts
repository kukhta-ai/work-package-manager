import { gunzipSync, gzipSync } from "node:zlib";
import { type EquipmentRecipe, parseEquipment } from "../core/equipment.js";
import { stableJson } from "../core/model.js";
import { digest } from "./consumer-files.js";
import type { PackageFile } from "./package-archive.js";

interface Resource {
  path: string;
  encoding: "identity" | "gzip";
  encodedSha256: string;
  decodedSha256: string;
  encodedSize: number;
  decodedSize: number;
}
export interface PreparedEquipment {
  schemaVersion: 1;
  recipe: EquipmentRecipe;
  resources: Record<string, Resource>;
}

/** Freeze declared single-file distributions and templates; compression never executes them. */
export function captureEquipment(
  raw: Uint8Array,
  read: (path: string) => Buffer,
): { descriptor: PreparedEquipment; files: PackageFile[] } {
  const recipe = parseEquipment(JSON.parse(Buffer.from(raw).toString("utf8")));
  const resources: Record<string, Resource> = {};
  const pool = new Map<string, PackageFile>();
  let total = 0;
  const capture = (source: string, encoding: "identity" | "gzip") => {
    if (Object.hasOwn(resources, source)) return;
    const decoded = read(source);
    if (decoded.length > 256 * 1024 * 1024) throw new Error("decoded resource exceeds file limit");
    total += decoded.length;
    if (total > 512 * 1024 * 1024) throw new Error("decoded environment exceeds limit");
    const encoded = encoding === "gzip" ? gzipSync(decoded, { level: 6 }) : decoded;
    const sha = digest(encoded),
      path = `payload/r/${sha}`;
    resources[source] = {
      path,
      encoding,
      encodedSha256: sha,
      decodedSha256: digest(decoded),
      encodedSize: encoded.length,
      decodedSize: decoded.length,
    };
    pool.set(path, { path, bytes: encoded });
  };
  for (const file of recipe.files) if (file.source) capture(file.source, "identity");
  for (const tool of Object.values(recipe.tools))
    for (const variant of Object.values(tool.platforms)) capture(variant.source, "gzip");
  return { descriptor: { schemaVersion: 1, recipe, resources }, files: [...pool.values()] };
}

/** Validate a compiled descriptor and all encoded/decoded bytes, including expansion limits. */
export function validateEquipment(value: unknown, files: PackageFile[]): PreparedEquipment {
  const descriptor = value as PreparedEquipment;
  if (
    descriptor?.schemaVersion !== 1 ||
    !descriptor.resources ||
    typeof descriptor.resources !== "object" ||
    Array.isArray(descriptor.resources) ||
    Object.keys(descriptor).some((k) => !["schemaVersion", "recipe", "resources"].includes(k))
  )
    throw new Error("invalid compiled environment");
  const recipe = parseEquipment(descriptor.recipe);
  const sources = new Set(recipe.files.flatMap((file) => (file.source ? [file.source] : [])));
  for (const tool of Object.values(recipe.tools))
    for (const variant of Object.values(tool.platforms)) sources.add(variant.source);
  if (Object.keys(descriptor.resources).length !== sources.size)
    throw new Error("environment resource inventory differs");
  let total = 0;
  for (const source of sources) {
    const resource = descriptor.resources[source];
    if (
      !resource ||
      Object.keys(resource).some(
        (key) =>
          ![
            "path",
            "encoding",
            "encodedSha256",
            "decodedSha256",
            "encodedSize",
            "decodedSize",
          ].includes(key),
      ) ||
      !["identity", "gzip"].includes(resource.encoding) ||
      !/^[a-f0-9]{64}$/.test(resource.encodedSha256) ||
      !/^[a-f0-9]{64}$/.test(resource.decodedSha256) ||
      resource.path !== `payload/r/${resource.encodedSha256}` ||
      !Number.isSafeInteger(resource.decodedSize) ||
      resource.decodedSize < 0 ||
      resource.decodedSize > 256 * 1024 * 1024
    )
      throw new Error("invalid environment resource");
    total += resource.decodedSize;
    if (total > 512 * 1024 * 1024) throw new Error("decoded environment exceeds limit");
    const file = files.find((entry) => entry.path === resource.path);
    if (
      !file ||
      file.bytes.length !== resource.encodedSize ||
      digest(file.bytes) !== resource.encodedSha256
    )
      throw new Error("encoded resource integrity mismatch");
    const bytes = decodeResource(file.bytes, resource);
    if (bytes.length !== resource.decodedSize || digest(bytes) !== resource.decodedSha256)
      throw new Error("decoded resource integrity mismatch");
  }
  return descriptor;
}

export function decodeResource(bytes: Uint8Array, resource: Resource): Buffer {
  return resource.encoding === "gzip"
    ? gunzipSync(bytes, { maxOutputLength: Math.max(1, resource.decodedSize) })
    : Buffer.from(bytes);
}

export function equipmentLock(descriptor: PreparedEquipment): string {
  return stableJson({ schemaVersion: 1, descriptor });
}

/** Select supplied platform bytes while retaining the separately locked author source identity. */
export function selectEquipmentPlatform(files: PackageFile[], platform: string): PackageFile[] {
  if (!/^(linux|darwin|win32)-(arm64|x64)$/.test(platform))
    throw new Error("unsupported release platform");
  const keep = new Set<string>();
  const selected = files.map((file) => {
    if (!/^worker-setup\/[^/]+\/environment\.json$/.test(file.path)) return file;
    const descriptor = validateEquipment(JSON.parse(file.bytes.toString("utf8")), files);
    const recipe = structuredClone(descriptor.recipe);
    for (const [name, tool] of Object.entries(recipe.tools)) {
      if (tool.mode !== "vendored") continue;
      const variant = tool.platforms[platform];
      if (!variant) throw new Error(`tool ${name} has no ${platform} distribution`);
      tool.platforms = { [platform]: variant };
    }
    const need = new Set(recipe.files.flatMap((entry) => (entry.source ? [entry.source] : [])));
    for (const tool of Object.values(recipe.tools))
      for (const variant of Object.values(tool.platforms)) need.add(variant.source);
    const resources = Object.fromEntries(
      Object.entries(descriptor.resources).filter(([source]) => need.has(source)),
    );
    for (const resource of Object.values(resources)) keep.add(resource.path);
    return {
      path: file.path,
      bytes: Buffer.from(stableJson({ ...descriptor, recipe, resources })),
    };
  });
  return selected.filter((file) => !file.path.startsWith("payload/r/") || keep.has(file.path));
}
