import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const result = await build({
  absWorkingDir: root,
  entryPoints: ["src/vnext/helper.ts"],
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  write: false,
  banner: {
    js: 'import { createRequire as wpmCreateRequire } from "node:module"; const require = wpmCreateRequire(import.meta.url);',
  },
});
const bytes = result.outputFiles?.[0]?.contents;
if (!bytes) throw new Error("consumer helper bundle is empty");
for (const host of ["codex", "hermes"]) {
  const base = `${root}/dist/consumer/${host}`;
  mkdirSync(`${base}/skills/wpm-consumer/scripts`, { recursive: true });
  writeFileSync(`${base}/skills/wpm-consumer/scripts/helper.mjs`, bytes);
  const common = readFileSync(`${root}/templates/consumer/SKILL.md`, "utf8");
  const native = readFileSync(`${root}/templates/consumer/${host}.md`, "utf8");
  writeFileSync(`${base}/skills/wpm-consumer/SKILL.md`, `${common}\n${native}`);
  if (host === "codex") {
    mkdirSync(`${base}/.codex-plugin`, { recursive: true });
    writeFileSync(
      `${base}/.codex-plugin/plugin.json`,
      `${JSON.stringify({ name: "wpm-consumer", version: "0.1.0", description: "Consume portable work and compose optional environments", skills: "./skills" }, null, 2)}\n`,
    );
  }
}
