import { createHash, randomUUID } from "node:crypto";
import {
  closeSync,
  existsSync,
  fstatSync,
  lstatSync,
  openSync,
  readFileSync,
  realpathSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { stableJson } from "../core/model.js";

export function inside(parent: string, child: string): boolean {
  const part = relative(parent, child);
  return part === "" || (part !== ".." && !part.startsWith(`..${sep}`) && !isAbsolute(part));
}

/** Reject links in control/destination ancestors; approved source roots are explicit canonical paths. */
export function ordinaryPath(path: string): string {
  const absolute = resolve(path);
  let part = absolute;
  for (;;) {
    try {
      const stat = lstatSync(part);
      if (stat.isSymbolicLink() || (part !== absolute && !stat.isDirectory()))
        throw new Error("symbolic link or non-directory ancestor");
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }
    const parent = dirname(part);
    if (parent === part) break;
    part = parent;
  }
  return absolute;
}

export function digest(bytes: string | Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** Capture bounded regular bytes, checking descriptor identity against the pathname. */
export function regularBytes(path: string, maximum = 256 * 1024 * 1024): Buffer {
  ordinaryPath(path);
  const before = lstatSync(path);
  if (!before.isFile() || before.size > maximum) throw new Error("expected bounded regular file");
  const fd = openSync(path, "r");
  try {
    const opened = fstatSync(fd);
    if (opened.dev !== before.dev || opened.ino !== before.ino || opened.size !== before.size)
      throw new Error("file changed before capture");
    const bytes = readFileSync(fd);
    const after = lstatSync(path);
    if (
      bytes.length !== before.size ||
      after.dev !== before.dev ||
      after.ino !== before.ino ||
      after.mtimeMs !== before.mtimeMs ||
      after.ctimeMs !== before.ctimeMs ||
      realpathSync(path) !== resolve(path)
    )
      throw new Error("file changed during capture");
    return bytes;
  } finally {
    closeSync(fd);
  }
}

export function jsonFile(path: string): unknown {
  return JSON.parse(regularBytes(path, 8 * 1024 * 1024).toString("utf8")) as unknown;
}

/** Atomic owned metadata update; callers serialize writers and validate preimages. */
export function writeRecord(path: string, value: unknown): void {
  ordinaryPath(path);
  const temporary = `${path}.next`;
  writeFileSync(temporary, stableJson(value), { flag: "wx", mode: 0o600 });
  try {
    renameSync(temporary, path);
  } finally {
    if (existsSync(temporary)) unlinkSync(temporary);
  }
}

export function withWriter<T>(root: string, action: () => T): T {
  ordinaryPath(root);
  const lock = resolve(root, ".wpm-env-writer");
  const fd = openSync(lock, "wx", 0o600);
  const identity = fstatSync(fd);
  const contents = stableJson({ process: process.pid, request: randomUUID() });
  try {
    writeFileSync(fd, contents);
  } catch (error) {
    closeSync(fd);
    throw error;
  }
  const release = () => {
    closeSync(fd);
    const current = lstatSync(lock);
    if (
      current.dev !== identity.dev ||
      current.ino !== identity.ino ||
      current.isSymbolicLink() ||
      regularBytes(lock).toString("utf8") !== contents
    )
      throw new Error("writer reservation changed; preserved for inspection");
    unlinkSync(lock);
  };
  let result: T;
  try {
    result = action();
  } catch (error) {
    try {
      release();
    } catch (cleanup) {
      throw new AggregateError(
        [error, cleanup],
        "operation and writer reservation release failed",
        { cause: cleanup },
      );
    }
    throw error;
  }
  release();
  return result;
}
