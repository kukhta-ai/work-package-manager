import { describe, expect, it } from "vitest";
import { parseEnvironment } from "../../../src/vnext/core/environment.js";
import { parseEquipment } from "../../../src/vnext/core/equipment.js";
import { missingCapabilities } from "../../../src/vnext/core/execution.js";
import { emptyPackage, parsePackage } from "../../../src/vnext/core/model.js";

describe("optional work execution capabilities", () => {
  it("keeps setup independent from delegation and native discovery", () => {
    expect(
      missingCapabilities(
        {},
        { independent: false, workspace: false, nativeContext: false, tools: [] },
      ),
    ).toEqual([]);
    expect(
      missingCapabilities(
        { nativeContext: true, workspace: "dedicated", independent: true, tools: ["backlog"] },
        { independent: false, workspace: true, nativeContext: false, tools: ["backlog"] },
      ),
    ).toEqual(["independent", "nativeContext"]);
  });
  it("requires the explicit new source contract without migrating plain work", () => {
    const plain = emptyPackage("example");
    expect(parsePackage(plain).schemaVersion).toBe(1);
    const source = {
      ...plain,
      work: [
        {
          operation: "review",
          task: "operation-1",
          setup: null,
          requirements: { independent: true },
        },
      ],
    };
    expect(() => parsePackage(source)).toThrow(/schemaVersion 3/);
    expect(parsePackage({ ...source, schemaVersion: 3 }).work[0]?.setup).toBe(null);
  });
  it("rejects executable generators and network provisioning modes", () => {
    expect(() =>
      parseEnvironment({
        schemaVersion: 1,
        approvedRoots: [],
        entries: [{ destination: "x", mode: "generate", command: "shell" }],
      }),
    ).toThrow();
    expect(() =>
      parseEquipment({
        schemaVersion: 1,
        files: [],
        tools: {
          tool: {
            mode: "network",
            version: "1",
            provenance: "source",
            runtimeDependencies: [],
            platforms: {},
          },
        },
      }),
    ).toThrow();
  });
});
