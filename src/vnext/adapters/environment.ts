import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readlinkSync,
  rmdirSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { type EnvironmentSpec, parseEnvironment } from "../core/environment.js";
import { assertPortablePath, stableJson } from "../core/model.js";
import {
  digest,
  inside,
  jsonFile,
  ordinaryPath,
  regularBytes,
  withWriter,
  writeRecord,
} from "./consumer-files.js";

interface Item {
  path: string;
  kind: "file" | "directory" | "link";
  sha256?: string;
  target?: string;
  sourceSha256?: string;
}
interface Inventory {
  schemaVersion: 1;
  specDigest: string;
  status: "pending" | "ready" | "detached";
  items: Item[];
}
interface Capture {
  inventory: Inventory;
  contents: Map<string, Buffer>;
  bytes: number;
}
const metadata = ".wpm-env.json";

function present(path: string): boolean {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return false;
    throw error;
  }
}
function destination(root: string, path: string): string {
  assertPortablePath(path);
  if (path.split("/").some((part) => part.toLowerCase().startsWith(".wpm-env")))
    throw new Error("reserved environment path");
  const result = resolve(root, path);
  if (!inside(root, result) || result === root) throw new Error("destination outside environment");
  ordinaryPath(dirname(result));
  return result;
}
function capture(spec: EnvironmentSpec, root: string): Capture {
  const roots = spec.approvedRoots.map((path) => {
    if (!isAbsolute(path) || ordinaryPath(path) !== path || !lstatSync(path).isDirectory())
      throw new Error("approved roots must be canonical directories");
    return path;
  });
  const items = new Map<string, Item>();
  const contents = new Map<string, Buffer>();
  let bytes = 0;
  const add = (item: Item, data?: Buffer): void => {
    assertPortablePath(item.path);
    if (
      items.has(item.path) &&
      item.kind === "directory" &&
      items.get(item.path)?.kind === "directory"
    )
      return;
    for (const path of items.keys()) {
      if (path.normalize("NFC").toLowerCase() === item.path.normalize("NFC").toLowerCase())
        throw new Error("colliding environment paths");
    }
    items.set(item.path, item);
    if (items.size > 20000) throw new Error("environment has too many entries");
    if (data) {
      bytes += data.length;
      if (bytes > 512 * 1024 * 1024) throw new Error("environment exceeds decoded size limit");
      contents.set(item.path, data);
    }
    const parent = item.path.split("/").slice(0, -1).join("/");
    if (parent) add({ path: parent, kind: "directory" });
  };
  const copy = (source: string, path: string): void => {
    ordinaryPath(source);
    const stat = lstatSync(source);
    if (stat.isDirectory()) {
      add({ path, kind: "directory" });
      for (const name of readdirSync(source).sort()) copy(join(source, name), `${path}/${name}`);
    } else {
      const data = regularBytes(source);
      add({ path, kind: "file", sha256: digest(data) }, data);
    }
  };
  for (const entry of spec.entries) {
    if (entry.mode === "directory") {
      add({ path: entry.destination, kind: "directory" });
      continue;
    }
    if (entry.mode === "generate") {
      const data = Buffer.from(entry.contents ?? "");
      add({ path: entry.destination, kind: "file", sha256: digest(data) }, data);
      continue;
    }
    const source = entry.source ?? "";
    if (
      !isAbsolute(source) ||
      ordinaryPath(source) !== source ||
      !roots.some((path) => inside(path, source))
    )
      throw new Error("source outside approved roots");
    const stat = lstatSync(source);
    if (!stat.isFile() && !stat.isDirectory())
      throw new Error("source is not a regular file or directory");
    if (inside(root, source)) throw new Error("environment cannot source itself");
    if (entry.mode === "copy") {
      if (inside(source, root)) throw new Error("copy source contains its destination");
      copy(source, entry.destination);
    } else if (entry.mode === "link") {
      add({
        path: entry.destination,
        kind: "link",
        target: source,
        ...(stat.isFile() ? { sourceSha256: digest(regularBytes(source)) } : {}),
      });
    } else {
      const data = Buffer.from(stableJson({ source, kind: stat.isFile() ? "file" : "directory" }));
      add({ path: entry.destination, kind: "file", sha256: digest(data) }, data);
    }
  }
  const sorted = [...items.values()].sort(
    (a, b) => a.path.split("/").length - b.path.split("/").length || (a.path < b.path ? -1 : 1),
  );
  for (const item of sorted) {
    destination(root, item.path);
    for (const other of sorted)
      if (other.path.startsWith(`${item.path}/`) && item.kind !== "directory")
        throw new Error("non-directory destination ancestor");
  }
  const inventory: Inventory = {
    schemaVersion: 1,
    status: "pending",
    specDigest: digest(stableJson(spec)),
    items: sorted,
  };
  if (Buffer.byteLength(stableJson({ ...inventory, status: "detached" })) > 8 * 1024 * 1024)
    throw new Error("environment inventory exceeds size limit");
  return { inventory, contents, bytes };
}

/** Recipient-side filesystem composer. It neither spawns agents nor executes supplied programs. */
export class EnvironmentComposer {
  private readonly root: string;
  constructor(root: string) {
    this.root = ordinaryPath(root);
  }

  private read(): Inventory {
    const value = jsonFile(join(this.root, metadata)) as Inventory;
    if (
      value?.schemaVersion !== 1 ||
      !["pending", "ready", "detached"].includes(value.status) ||
      !/^[a-f0-9]{64}$/.test(value.specDigest) ||
      !Array.isArray(value.items)
    )
      throw new Error("invalid environment inventory");
    const paths = new Set<string>();
    for (const item of value.items) {
      destination(this.root, item.path);
      if (
        paths.has(item.path) ||
        !["file", "directory", "link"].includes(item.kind) ||
        (item.kind === "file" && !/^[a-f0-9]{64}$/.test(item.sha256 ?? "")) ||
        (item.kind === "link" && (typeof item.target !== "string" || !isAbsolute(item.target)))
      )
        throw new Error("invalid environment inventory entry");
      paths.add(item.path);
    }
    return value;
  }

  private matches(item: Item): boolean {
    const path = destination(this.root, item.path);
    if (!present(path)) return false;
    const stat = lstatSync(path);
    if (item.kind === "directory") return stat.isDirectory() && !stat.isSymbolicLink();
    if (item.kind === "link") return stat.isSymbolicLink() && readlinkSync(path) === item.target;
    return stat.isFile() && digest(regularBytes(path)) === item.sha256;
  }

  /** Read-only full preflight; the approved-root list is recipient input, never package authority. */
  plan(value: unknown): unknown {
    const spec = parseEnvironment(value);
    const captured = capture(spec, this.root);
    if (present(this.root)) {
      const current = this.read();
      if (current.status === "detached" || current.specDigest !== captured.inventory.specDigest)
        throw new Error("environment belongs to another composition");
      if (current.status === "pending") {
        if (stableJson(current.items) !== stableJson(captured.inventory.items))
          throw new Error("pending environment sources changed");
        for (const item of current.items)
          if (present(destination(this.root, item.path)) && !this.matches(item))
            throw new Error("pending environment conflicts with existing content");
      }
    } else if (!lstatSync(dirname(this.root)).isDirectory())
      throw new Error("environment parent must exist");
    return {
      root: this.root,
      requiredBytes: captured.bytes,
      entries: captured.inventory.items,
      nativeContext: false,
    };
  }

  /** Apply or resume an exact composition without overwriting mutable owned state. */
  apply(value: unknown, dryRun = false): unknown {
    const spec = parseEnvironment(value);
    const plan = this.plan(spec);
    if (dryRun) return { dryRun: true, plan };
    const captured = capture(spec, this.root);
    if (!present(this.root)) {
      mkdirSync(this.root, { mode: 0o700 });
      writeFileSync(join(this.root, metadata), stableJson(captured.inventory), {
        flag: "wx",
        mode: 0o600,
      });
    }
    return withWriter(this.root, () => {
      this.plan(spec);
      const inventory = this.read();
      if (inventory.status === "ready") return { unchanged: true, ...this.inspect() };
      for (const item of captured.inventory.items) {
        const path = destination(this.root, item.path);
        if (present(path)) {
          if (!this.matches(item)) throw new Error("environment changed after preflight");
          continue;
        }
        if (item.kind === "directory") mkdirSync(path);
        else if (item.kind === "link")
          symlinkSync(
            item.target ?? "",
            path,
            lstatSync(item.target ?? "").isDirectory() ? "dir" : "file",
          );
        else
          writeFileSync(path, captured.contents.get(item.path) ?? Buffer.alloc(0), {
            flag: "wx",
            mode: 0o600,
          });
      }
      writeRecord(join(this.root, metadata), { ...captured.inventory, status: "ready" });
      return this.inspect();
    });
  }

  inspect(): { root: string; inventory: Inventory; nativeContext: false } {
    return { root: this.root, inventory: this.read(), nativeContext: false };
  }

  verify(): unknown {
    const inventory = this.read();
    const issues: { path: string; reason: string }[] = [];
    for (const item of inventory.items) {
      if (!this.matches(item)) issues.push({ path: item.path, reason: "missing or changed" });
      else if (item.kind === "link") {
        try {
          ordinaryPath(item.target ?? "");
          if (!existsSync(item.target ?? "")) throw new Error("missing target");
          if (item.sourceSha256 && digest(regularBytes(item.target ?? "")) !== item.sourceSha256)
            throw new Error("changed target");
        } catch {
          issues.push({ path: item.path, reason: "link target missing or changed" });
        }
      }
    }
    return {
      valid: inventory.status === "ready" && !issues.length,
      status: inventory.status,
      issues,
      nativeContext: false,
    };
  }

  /** Detach unchanged owned content; never recurse into links or delete mutable/foreign files. */
  detach(dryRun = false): unknown {
    const action = () => {
      const inventory = this.read();
      if (inventory.status === "detached") return { dryRun, removed: [], preserved: [] };
      const removed: string[] = [],
        preserved: string[] = [];
      for (const item of [...inventory.items].reverse()) {
        const path = destination(this.root, item.path);
        if (!present(path)) continue;
        if (!this.matches(item)) {
          preserved.push(item.path);
          continue;
        }
        if (item.kind === "directory") {
          if (readdirSync(path).length) {
            preserved.push(item.path);
            continue;
          }
          if (!dryRun) rmdirSync(path);
        } else if (!dryRun) unlinkSync(path);
        removed.push(item.path);
      }
      if (!dryRun) writeRecord(join(this.root, metadata), { ...inventory, status: "detached" });
      return { dryRun, removed, preserved };
    };
    return dryRun ? action() : withWriter(this.root, action);
  }
}
