/** Generates the committed JSON Schema files from the Zod schemas (ADR-validator-00004). */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { outsideSubset } from "../subset.ts";
import { AdrFrontMatter } from "./adr.ts";
import { ConfigSchema } from "./config.ts";
import { OutputSchema } from "./output.ts";
import { SpecFrontMatter } from "./spec.ts";
import { TaskFrontMatter } from "./task.ts";

const ROOT = join(import.meta.dirname, "..", "..");

const files: Record<string, z.ZodType> = {
  "adr-front-matter.schema.json": AdrFrontMatter,
  "spec-front-matter.schema.json": SpecFrontMatter,
  "task-front-matter.schema.json": TaskFrontMatter,
  "validate-output.schema.json": OutputSchema,
};

/** The config schema, as `schema/config.schema.json` and `package.json`'s `dd-dev.configSchema` hold it (ADR-shared-00052). */
export function configSchema(): Record<string, unknown> {
  return z.toJSONSchema(ConfigSchema, { target: "draft-2020-12", io: "input" }) as Record<string, unknown>;
}

export function rendered(): Record<string, string> {
  const out = Object.fromEntries(
    Object.entries(files).map(([name, schema]) => [name, `${JSON.stringify(z.toJSONSchema(schema, { target: "draft-2020-12" }), null, 2)}\n`]),
  );
  out["config.schema.json"] = `${JSON.stringify(configSchema(), null, 2)}\n`;
  return out;
}

/**
 * Writes (`write`) or checks the generated files under `root`: `schema/*.schema.json` and `package.json`'s
 * `dd-dev.configSchema`. Returns one message per stale file, and one when the config schema leaves the subset older
 * versions can check (ADR-shared-00052).
 */
export function emit(root: string, write: boolean, config: Record<string, unknown> = configSchema()): string[] {
  const problems: string[] = [];
  const out = join(root, "schema");
  const files = rendered();
  files["config.schema.json"] = `${JSON.stringify(config, null, 2)}\n`;
  for (const [name, text] of Object.entries(files)) {
    const path = join(out, name);
    if (write) {
      mkdirSync(out, { recursive: true });
      writeFileSync(path, text);
    } else if (!existsSync(path) || readFileSync(path, "utf8") !== text) {
      problems.push(`schema/${name} is out of date; run: bun run schema:write`);
    }
  }
  const outside = outsideSubset(config);
  if (outside) problems.push(`the config schema uses ${outside}, outside the subset older versions can check (dd-dev ADR-shared-00052)`);
  const pkgPath = join(root, "package.json");
  const pkgText = readFileSync(pkgPath, "utf8");
  const pkg = JSON.parse(pkgText) as Record<string, unknown>;
  pkg["dd-dev"] = { ...(pkg["dd-dev"] as object | undefined), configSchema: config };
  const wanted = `${JSON.stringify(pkg, null, 2)}\n`;
  if (write) writeFileSync(pkgPath, wanted);
  else if (pkgText !== wanted) problems.push("package.json's dd-dev.configSchema is out of date; run: bun run schema:write");
  return problems;
}

if (import.meta.main) {
  const problems = emit(ROOT, process.argv[2] === "--write");
  for (const p of problems) console.error(p);
  process.exitCode = problems.length ? 1 : 0;
}
