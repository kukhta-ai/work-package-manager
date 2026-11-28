import {
  existsSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EnvironmentComposer } from "../../src/vnext/adapters/environment.js";
import { stableJson } from "../../src/vnext/core/model.js";
import { withTempDir } from "../helpers/tmpdir.js";

describe("recipient filesystem composition", () => {
  it("composes local resources without a package, preserves mutable work on retry and detach", async () => {
    await withTempDir((temp) => {
      const source = join(temp, "source"),
        root = join(temp, "worker");
      mkdirSync(source);
      writeFileSync(join(source, "task.md"), "starter");
      const spec = {
        schemaVersion: 1,
        approvedRoots: [source],
        entries: [
          { destination: "target", mode: "link", source },
          { destination: "backlog/task.md", mode: "copy", source: join(source, "task.md") },
          { destination: "AGENTS.md", mode: "generate", contents: "prepared" },
          { destination: "references.json", mode: "reference", source },
          { destination: "output", mode: "directory" },
        ],
      };
      const composer = new EnvironmentComposer(root);
      expect(composer.plan(spec)).toMatchObject({ nativeContext: false });
      expect(existsSync(root)).toBe(false);
      composer.apply(spec, true);
      expect(existsSync(root)).toBe(false);
      composer.apply(spec);
      expect(readlinkSync(join(root, "target"))).toBe(source);
      expect(composer.verify()).toMatchObject({ valid: true, nativeContext: false });
      writeFileSync(join(root, "backlog/task.md"), "actual work");
      writeFileSync(join(root, "output/report.md"), "result");
      composer.apply(spec);
      expect(readFileSync(join(root, "backlog/task.md"), "utf8")).toBe("actual work");
      expect(composer.verify()).toMatchObject({ valid: false });
      composer.detach();
      expect(readFileSync(join(root, "backlog/task.md"), "utf8")).toBe("actual work");
      expect(readFileSync(join(root, "output/report.md"), "utf8")).toBe("result");
      expect(readFileSync(join(source, "task.md"), "utf8")).toBe("starter");
      expect(existsSync(join(root, "target"))).toBe(false);
      writeFileSync(join(root, "AGENTS.md"), "prepared");
      expect(composer.detach()).toMatchObject({ removed: [] });
      expect(readFileSync(join(root, "AGENTS.md"), "utf8")).toBe("prepared");
    });
  });

  it.each([
    "../escape",
    "target/../escape",
    ".wpm-env.json",
    ".WPM-ENV.JSON",
    ".WPM-ENV-WRITER",
    "C:/escape",
  ])("rejects unsafe destination %s before effects", async (destination) => {
    await withTempDir((temp) => {
      const root = join(temp, "worker");
      expect(() =>
        new EnvironmentComposer(root).apply({
          schemaVersion: 1,
          approvedRoots: [],
          entries: [{ destination, mode: "generate", contents: "bad" }],
        }),
      ).toThrow();
      expect(existsSync(root)).toBe(false);
    });
  });

  it("rejects foreign roots, source escapes, copy links and case-folded collisions without writes", async () => {
    await withTempDir((temp) => {
      const source = join(temp, "source"),
        outside = join(temp, "outside");
      mkdirSync(source);
      mkdirSync(outside);
      writeFileSync(join(outside, "secret"), "private");
      symlinkSync(join(outside, "secret"), join(source, "link"), "file");
      const cases = [
        [{ destination: "copy", mode: "copy", source }],
        [{ destination: "secret", mode: "copy", source: join(outside, "secret") }],
        [
          { destination: "same", mode: "directory" },
          { destination: "SAME", mode: "directory" },
        ],
        [
          { destination: "target", mode: "link", source },
          { destination: "target/injected", mode: "generate", contents: "bad" },
        ],
      ];
      for (const entries of cases) {
        const root = join(temp, "worker");
        expect(() =>
          new EnvironmentComposer(root).apply({
            schemaVersion: 1,
            approvedRoots: [source],
            entries,
          }),
        ).toThrow();
        expect(existsSync(root)).toBe(false);
      }
      const root = join(temp, "foreign");
      mkdirSync(root);
      writeFileSync(join(root, "AGENTS.md"), "user");
      expect(() =>
        new EnvironmentComposer(root).apply({ schemaVersion: 1, approvedRoots: [], entries: [] }),
      ).toThrow();
      expect(readFileSync(join(root, "AGENTS.md"), "utf8")).toBe("user");
    });
  });

  it("preserves replacement links and refuses an interrupted writer", async () => {
    await withTempDir((temp) => {
      const source = join(temp, "source"),
        other = join(temp, "other"),
        root = join(temp, "worker");
      mkdirSync(source);
      mkdirSync(other);
      const composer = new EnvironmentComposer(root);
      const spec = {
        schemaVersion: 1,
        approvedRoots: [source],
        entries: [{ destination: "target", mode: "link", source }],
      };
      composer.apply(spec);
      writeFileSync(join(root, ".wpm-env-writer"), "interrupted");
      expect(() => composer.apply(spec)).toThrow();
      rmSync(join(root, ".wpm-env-writer"));
      rmSync(join(root, "target"));
      symlinkSync(other, join(root, "target"), "dir");
      expect(composer.detach()).toMatchObject({ preserved: ["target"] });
      expect(readlinkSync(join(root, "target"))).toBe(other);
    });
  });

  it("resumes an exact pending composition but rejects changed sources", async () => {
    await withTempDir((temp) => {
      const source = join(temp, "source"),
        root = join(temp, "worker");
      mkdirSync(source);
      writeFileSync(join(source, "template"), "one");
      const spec = {
        schemaVersion: 1,
        approvedRoots: [source],
        entries: [{ destination: "state", mode: "copy", source: join(source, "template") }],
      };
      const composer = new EnvironmentComposer(root);
      composer.apply(spec);
      const path = join(root, ".wpm-env.json"),
        record = JSON.parse(readFileSync(path, "utf8")) as { status: string };
      record.status = "pending";
      writeFileSync(path, JSON.stringify(record));
      rmSync(join(root, "state"));
      writeFileSync(join(source, "template"), "two");
      expect(() => composer.apply(spec)).toThrow(/sources changed/);
      expect(existsSync(join(root, "state"))).toBe(false);
      writeFileSync(join(source, "template"), "one");
      composer.apply(spec);
      expect(readFileSync(join(root, "state"), "utf8")).toBe("one");
    });
  });
});

it("reserves inventory headroom for the longest lifecycle status before creating a root", async () =>
  withTempDir((temp) => {
    const root = join(temp, "worker");
    const overhead =
      Buffer.byteLength(
        stableJson({
          schemaVersion: 1,
          status: "pending",
          specDigest: "a".repeat(64),
          items: [{ path: "x", kind: "directory" }],
        }),
      ) - 1;
    const destination = "x".repeat(8 * 1024 * 1024 - overhead);
    expect(() =>
      new EnvironmentComposer(root).plan({
        schemaVersion: 1,
        approvedRoots: [],
        entries: [{ destination, mode: "directory" }],
      }),
    ).toThrow("environment inventory exceeds size limit");
    expect(existsSync(root)).toBe(false);
  }));
