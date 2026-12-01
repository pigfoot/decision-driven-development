import { afterEach, describe, expect, test } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { OWN_SCHEMA, RUNNING_VERSION } from "../src/config.ts";
import { checkConfig, parseConfig } from "../src/rules/config-check.ts";
import { ConfigSchema } from "../src/schema/config.ts";
import { configSchema, emit } from "../src/schema/emit.ts";

/* The config schema, its copy in package.json and the subset checker (validator spec, Acceptance 9). */
const ROOT = join(import.meta.dir, "..");
const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const c of cleanups.splice(0)) c();
});

describe("the Zod schema and the subset checker agree", () => {
  const configs = [
    "",
    "# only a comment\n",
    "test-files: {}\n",
    'test-files:\n  extend-include: ["e2e/**"]\n',
    'test-files:\n  extend-include: ["e2e/**"]\n  extend-exclude: ["e2e/data/**", "x"]\n',
    "test-files:\n  extend-include: []\n",
    "tests: true\n",
    "test-files:\n  extend-include: e2e/**\n",
    "test-files:\n  extend-include: [1]\n",
    "test-files:\n  extend-inclde: []\n",
    "test-files:\n  constructor: []\n",
    "test-files: []\n",
    "test-files: null\n",
    "toString: 1\n",
  ];
  for (const text of configs) {
    test(JSON.stringify(text), () => {
      const parsed = parseConfig(text);
      expect(parsed.problems).toEqual([]);
      const checker = checkConfig(parsed, { schema: OWN_SCHEMA, version: RUNNING_VERSION, own: true }).filter((p) => p.rule === "DDV-CFG-002");
      expect(checker.length === 0).toBe(ConfigSchema.safeParse(parsed.data ?? {}).success);
    });
  }
});

describe("schema:check", () => {
  /** A copy of package.json and schema/ in a temporary root. */
  function copy(): string {
    const dir = mkdtempSync(join(tmpdir(), "dd-dev-emit-"));
    cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
    cpSync(join(ROOT, "package.json"), join(dir, "package.json"));
    cpSync(join(ROOT, "schema"), join(dir, "schema"), { recursive: true });
    return dir;
  }

  test("passes on the committed files", () => {
    expect(emit(copy(), false)).toEqual([]);
  });

  test("fails on a stale package.json copy", () => {
    const dir = copy();
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    pkg["dd-dev"].configSchema.properties = {};
    writeFileSync(join(dir, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);
    expect(emit(dir, false)).toEqual(["package.json's dd-dev.configSchema is out of date; run: bun run schema:write"]);
  });

  test("fails on a schema outside the subset", () => {
    const dir = copy();
    const schema = { ...configSchema(), anyOf: [{ type: "object" }] };
    emit(dir, true, schema);
    expect(emit(dir, false, schema)).toEqual([
      'the config schema uses the keyword "anyOf", outside the subset older versions can check (dd-dev ADR-shared-00052)',
    ]);
  });
});
