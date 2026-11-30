/** Generates the committed JSON Schema files from the Zod schemas (ADR-validator-00004). */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { AdrFrontMatter } from "./adr.ts";
import { OutputSchema } from "./output.ts";
import { SpecFrontMatter } from "./spec.ts";
import { TaskFrontMatter } from "./task.ts";

const OUT = join(import.meta.dirname, "..", "..", "schema");

const files: Record<string, z.ZodType> = {
  "adr-front-matter.schema.json": AdrFrontMatter,
  "spec-front-matter.schema.json": SpecFrontMatter,
  "task-front-matter.schema.json": TaskFrontMatter,
  "validate-output.schema.json": OutputSchema,
};

export function rendered(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(files).map(([name, schema]) => [name, `${JSON.stringify(z.toJSONSchema(schema, { target: "draft-2020-12" }), null, 2)}\n`]),
  );
}

if (import.meta.main) {
  const mode = process.argv[2];
  let stale = 0;
  for (const [name, text] of Object.entries(rendered())) {
    const path = join(OUT, name);
    if (mode === "--write") {
      mkdirSync(OUT, { recursive: true });
      writeFileSync(path, text);
    } else if (!existsSync(path) || readFileSync(path, "utf8") !== text) {
      console.error(`schema/${name} is out of date; run: bun run schema:write`);
      stale++;
    }
  }
  process.exitCode = stale ? 1 : 0;
}
