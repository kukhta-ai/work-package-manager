import { Ajv } from "ajv";
import { assertPortablePath } from "./model.js";

export interface EnvironmentEntry {
  destination: string;
  mode: "link" | "copy" | "generate" | "reference" | "directory";
  source?: string;
  contents?: string;
}
export interface EnvironmentSpec {
  schemaVersion: 1;
  approvedRoots: string[];
  entries: EnvironmentEntry[];
}

const validate = new Ajv({ allErrors: true }).compile<EnvironmentSpec>({
  type: "object",
  additionalProperties: false,
  required: ["schemaVersion", "approvedRoots", "entries"],
  properties: {
    schemaVersion: { const: 1 },
    approvedRoots: { type: "array", uniqueItems: true, items: { type: "string", minLength: 1 } },
    entries: {
      type: "array",
      maxItems: 10000,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["destination", "mode"],
        properties: {
          destination: { type: "string" },
          mode: { enum: ["link", "copy", "generate", "reference", "directory"] },
          source: { type: "string", minLength: 1 },
          contents: { type: "string" },
        },
      },
    },
  },
});

/** Validate a recipient-authored composition, independently of packages and agent sessions. */
export function parseEnvironment(value: unknown): EnvironmentSpec {
  if (!validate(value)) throw new Error(`invalid environment: ${JSON.stringify(validate.errors)}`);
  const paths = new Map<string, string>();
  for (const entry of value.entries) {
    assertPortablePath(entry.destination);
    if (entry.destination.split("/").some((part) => part.toLowerCase().startsWith(".wpm-env")))
      throw new Error("reserved environment metadata path");
    const key = entry.destination.normalize("NFC").toLowerCase();
    if (paths.has(key)) throw new Error("duplicate environment destination");
    paths.set(key, entry.mode);
    const source = ["link", "copy", "reference"].includes(entry.mode);
    if (
      source !== (entry.source !== undefined) ||
      (entry.mode === "generate") !== (entry.contents !== undefined)
    )
      throw new Error("environment mode has invalid source or contents");
  }
  for (const path of paths.keys()) {
    const ancestors = path.split("/");
    ancestors.pop();
    while (ancestors.length) {
      const mode = paths.get(ancestors.join("/"));
      if (mode !== undefined && mode !== "directory")
        throw new Error("overlapping environment destinations");
      ancestors.pop();
    }
  }
  return value;
}
