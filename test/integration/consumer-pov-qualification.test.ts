import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  captureReviewedSources,
  stageReviewedSources,
} from "../../scripts/qualify-consumer-pov.mjs";

const roots: string[] = [];
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "wpm-consumer-source-test-"));
  roots.push(root);
  const cache = join(root, "cache");
  const pin = {
    repository: "example/agent",
    revision: "a".repeat(40),
    path: "agent/contract.py",
    sha256: createHash("sha256").update("reviewed source\n").digest("hex"),
  };
  const path = join(cache, "agent", pin.path);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, "reviewed source\n");
  return { root, cache, pin, path };
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("consumer source-contract qualification boundary", () => {
  it("stages only reviewed bytes and excludes foreign Python initializers and helpers", () => {
    const { root, cache, pin } = fixture();
    writeFileSync(join(cache, "agent", "agent", "__init__.py"), "raise RuntimeError('foreign')\n");
    writeFileSync(join(cache, "agent", "agent", "contract_extra.py"), "foreign\n");
    const destination = join(root, "owned");
    stageReviewedSources(destination, captureReviewedSources(cache, [pin]));
    expect(readFileSync(join(destination, "agent", pin.path), "utf8")).toBe("reviewed source\n");
    expect(readFileSync(join(destination, "agent", "agent", "__init__.py"), "utf8")).toBe("");
    expect(existsSync(join(destination, "agent", "agent", "contract_extra.py"))).toBe(false);
  });

  it("rejects changed source before any executable or Python import", () => {
    const { cache, pin, path } = fixture();
    writeFileSync(path, "modified source\n");
    expect(() => captureReviewedSources(cache, [pin])).toThrow("digest differs");
  });

  it("rejects oversized source without reading it as executable code", () => {
    const { cache, pin, path } = fixture();
    writeFileSync(path, Buffer.alloc(1024 * 1024 + 1));
    expect(() => captureReviewedSources(cache, [pin])).toThrow("bounded regular file");
  });

  it("rejects a directory in place of a pinned module", () => {
    const { cache, pin, path } = fixture();
    rmSync(path);
    mkdirSync(path);
    expect(() => captureReviewedSources(cache, [pin])).toThrow("bounded regular file");
  });

  it.each([
    "../escape.py",
    "agent/../escape.py",
    "agent\\escape.py",
  ])("rejects a noncanonical reviewed path %s", (path) => {
    const { cache, pin } = fixture();
    expect(() => captureReviewedSources(cache, [{ ...pin, path }])).toThrow("source path");
  });

  it("does not adopt or replace an existing staging directory", () => {
    const { root, cache, pin } = fixture();
    const destination = join(root, "foreign");
    mkdirSync(destination);
    writeFileSync(join(destination, "keep.txt"), "preserve");
    expect(() => stageReviewedSources(destination, captureReviewedSources(cache, [pin]))).toThrow();
    expect(readFileSync(join(destination, "keep.txt"), "utf8")).toBe("preserve");
  });
});
