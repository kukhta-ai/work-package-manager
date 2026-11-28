import { Command } from "commander";
import { registerConsumerCommands } from "./consumer-cli.js";

const program = new Command("wpm-helper")
  .description("Portable work consumption and owned filesystem composition")
  .option("--root <directory>", "explicit work/environment root", ".")
  .option("--dry-run", "preflight without writing", false);
registerConsumerCommands(program, process.stdout);
try {
  if (Number(process.versions.node.split(".")[0]) < 24)
    throw new Error(
      "WPM consumer helper requires Node.js 24 or newer; no runtime is installed automatically",
    );
  program.parse();
} catch (error) {
  process.stderr.write(
    `${JSON.stringify({ error: error instanceof Error ? error.message : String(error) })}\n`,
  );
  process.exitCode = 1;
}
