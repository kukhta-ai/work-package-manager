import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { decodeJson } from "./json.mjs";

/** @typedef {{repository: string, revision: string, path: string, sha256: string}} SourcePin */
/** @typedef {{codexVersion: string, sources: SourcePin[]}} Pins */

const pinsPath = fileURLToPath(new URL("../quality/consumer-pov-sources.json", import.meta.url));

/** Capture only the reviewed regular files, never a cache's Python package initializers.
 * @param {string} sourceRoot
 * @param {SourcePin[]} sources
 * @returns {{pin: SourcePin, bytes: Buffer}[]}
 */
export function captureReviewedSources(sourceRoot, sources) {
  const root = resolve(sourceRoot);
  return sources.map((pin) => {
    const segments = [pin.repository.split("/").at(-1), ...pin.path.split("/")];
    let path = root;
    for (const segment of segments) {
      if (!segment || segment === "." || segment === ".." || segment.includes("\\"))
        throw new Error("Invalid reviewed source path");
      path = join(path, segment);
      if (lstatSync(path).isSymbolicLink()) throw new Error("Reviewed source contains a link");
    }
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.size > 1024 * 1024)
      throw new Error("Reviewed source must be a bounded regular file");
    const bytes = readFileSync(path);
    if (createHash("sha256").update(bytes).digest("hex") !== pin.sha256)
      throw new Error(`Reviewed source digest differs: ${pin.path}`);
    return { pin, bytes };
  });
}

/** Copy a captured inventory into a new owned directory; foreign cache files never become imports.
 * @param {string} destination
 * @param {{pin: SourcePin, bytes: Buffer}[]} captured
 */
export function stageReviewedSources(destination, captured) {
  mkdirSync(destination);
  for (const { pin, bytes } of captured) {
    const repository = join(destination, pin.repository.split("/").at(-1) ?? "");
    const path = join(repository, pin.path);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: "wx" });
    // Regular owned packages win over unrelated namespace/regular packages on sys.path.
    if (path.endsWith(".py")) {
      for (let parent = dirname(path); parent !== repository; parent = dirname(parent)) {
        const initializer = join(parent, "__init__.py");
        if (!existsSync(initializer)) writeFileSync(initializer, "", { flag: "wx" });
      }
    }
  }
}

/** Fetch exact reviewed commits into a new cache. No tools, dependencies or instructions execute.
 * @param {string} destination
 * @param {SourcePin[]} sources
 */
async function fetchSources(destination, sources) {
  mkdirSync(destination);
  for (const pin of sources) {
    const url = `https://raw.githubusercontent.com/${pin.repository}/${pin.revision}/${pin.path}`;
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok || !response.body) throw new Error(`Source fetch failed: ${response.status}`);
    /** @type {Uint8Array[]} */
    const chunks = [];
    let size = 0;
    for await (const incoming of response.body) {
      const chunk = /** @type {unknown} */ (incoming);
      if (!(chunk instanceof Uint8Array)) throw new Error("Invalid source response chunk");
      size += chunk.length;
      if (size > 1024 * 1024) throw new Error("Reviewed source exceeds fetch limit");
      chunks.push(chunk);
    }
    const bytes = Buffer.concat(chunks);
    if (createHash("sha256").update(bytes).digest("hex") !== pin.sha256)
      throw new Error(`Downloaded source digest differs: ${pin.path}`);
    const path = join(destination, pin.repository.split("/").at(-1) ?? "", pin.path);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: "wx" });
  }
}

/** @param {string} executable @param {string[]} args @param {string} cwd @param {NodeJS.ProcessEnv} env */
function run(executable, args, cwd, env) {
  if (!isAbsolute(executable)) throw new Error("Explicit absolute executable required");
  const result = spawnSync(executable, args, {
    cwd,
    env,
    encoding: "utf8",
    timeout: 60_000,
    maxBuffer: 4 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Probe failed: ${result.stderr || result.stdout}`);
  return result.stdout;
}

const hermesProbe = `
import sys, json
from types import SimpleNamespace
sys.path.insert(0, sys.argv[1])
from agent import subagent_lifecycle as lifecycle
from tools import daemon_pool
from agent import interrupt_compat
from pathlib import Path
for module in (lifecycle, daemon_pool, interrupt_compat):
    if not Path(module.__file__).resolve().is_relative_to(Path(sys.argv[1]).resolve()):
        raise SystemExit("Imported module is outside reviewed stage")
SubagentLifecycleService = lifecycle.SubagentLifecycleService
SubagentLaunchRequest = lifecycle.SubagentLaunchRequest
SubagentLifecycleError = lifecycle.SubagentLifecycleError
parent = SimpleNamespace(session_id="wpm-disposable-probe")
service = SubagentLifecycleService(lambda: parent)
service._validate_request(SubagentLaunchRequest(goal="inspect fixture"), parent)
try:
    service.launch(SubagentLaunchRequest(goal="inspect fixture", working_directory=sys.argv[1]))
except SubagentLifecycleError as error:
    print(json.dumps({"baselineRequestValid": True, "workingDirectoryRejected": True, "diagnostic": str(error)}))
else:
    raise SystemExit("Unexpected acceptance: requalify before continuing")
`;

/** Run source-contract and schema probes, never a model, plugin installation or agent execution loop.
 * A successful inspection is deliberately not native-agent qualification.
 * @param {{sourceRoot: string, outputParent: string, codexBin: string, pythonBin: string}} options
 */
export function inspectConsumerPov(options) {
  const pins = /** @type {Pins} */ (decodeJson(readFileSync(pinsPath, "utf8")));
  const captured = captureReviewedSources(options.sourceRoot, pins.sources);
  const output = mkdtempSync(join(resolve(options.outputParent), "consumer-pov-"));
  stageReviewedSources(join(output, "sources"), captured);
  const home = join(output, "home");
  mkdirSync(home);
  const env = {
    PATH: process.env.PATH,
    ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
    HOME: home,
    USERPROFILE: home,
    CODEX_HOME: home,
    XDG_CONFIG_HOME: home,
    XDG_CACHE_HOME: home,
    TMPDIR: output,
    TEMP: output,
    TMP: output,
  };
  const version = run(options.codexBin, ["--version"], output, env).trim();
  if (version !== pins.codexVersion) throw new Error(`Unreviewed Codex version: ${version}`);
  const schemaRoot = join(output, "schema");
  run(
    options.codexBin,
    ["app-server", "generate-json-schema", "--out", schemaRoot, "--experimental"],
    output,
    env,
  );
  const schema = /** @type {{properties?: Record<string, unknown>}} */ (
    decodeJson(readFileSync(join(schemaRoot, "v2", "ThreadStartParams.json"), "utf8"))
  );
  const hermes = decodeJson(
    run(
      options.pythonBin,
      ["-I", "-S", "-B", "-c", hermesProbe, join(output, "sources", "hermes-agent")],
      output,
      env,
    ),
  );
  const report = {
    schemaVersion: 1,
    evidenceKind: "source-contract-and-schema-inspection",
    nativeQualified: false,
    modelExecuted: false,
    codex: {
      version,
      primaryThreadCwdField: Object.hasOwn(schema.properties ?? {}, "cwd"),
      nativeWorkerPov: "blocked-in-reviewed-spawn-route",
      diagnostic:
        "Reviewed child_config.rs resets child cwd to parent turn.cwd after role overrides.",
    },
    hermes: {
      sourceContract: hermes,
      installedClientQualified: false,
      nativeWorkerPov: "blocked-in-reviewed-lifecycle-route",
    },
    sources: pins.sources,
    nextAction:
      "Qualify a host-owned per-worker workspace/context API before execution-layer implementation.",
  };
  writeFileSync(join(output, "report.json"), `${JSON.stringify(report, null, 2)}\n`, {
    flag: "wx",
  });
  return { output, report };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({
      options: {
        "source-root": { type: "string" },
        "output-parent": { type: "string" },
        "codex-bin": { type: "string" },
        "python-bin": { type: "string" },
        "fetch-sources": { type: "boolean", default: false },
      },
    });
    if (
      !values["source-root"] ||
      !values["output-parent"] ||
      !values["codex-bin"] ||
      !values["python-bin"]
    )
      throw new Error(
        "Required: --source-root --output-parent --codex-bin --python-bin; optional --fetch-sources",
      );
    if (values["fetch-sources"]) {
      const pins = /** @type {Pins} */ (decodeJson(readFileSync(pinsPath, "utf8")));
      await fetchSources(values["source-root"], pins.sources);
    }
    console.log(
      JSON.stringify(
        inspectConsumerPov({
          sourceRoot: values["source-root"],
          outputParent: values["output-parent"],
          codexBin: values["codex-bin"],
          pythonBin: values["python-bin"],
        }),
        null,
        2,
      ),
    );
    // Inspection succeeded; the required native POV qualification remains unsatisfied.
    process.exitCode = 2;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
