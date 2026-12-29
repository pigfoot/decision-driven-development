import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import pkg from "../package.json" with { type: "json" };
import { generateIndex } from "../src/index-gen.ts";
import { loadRepository } from "../src/load.ts";
import type { Finding } from "../src/types.ts";
import { validate } from "../src/validate.ts";
import { type GitRepo, gitRepo } from "./git-helpers.ts";
import { makeRepo, type Repo } from "./helpers.ts";

// These tests start other processes; slow CI runners need more than bun's 5 seconds.
setDefaultTimeout(30_000);

/*
 * The config file and its first key, `test-files` (validator spec, Configuration and DDV-CFG). Sample behaviour IDs
 * are built at run time so that this file cites none (validator spec, Acceptance 7).
 */
const VALID = join(import.meta.dir, "fixtures", "valid");
const CLI = join(import.meta.dir, "..", "src", "cli.ts");
const CONFIG = ".dd-dev/config.yaml";
const VERSION = ".dd-dev/version";
const RUNNING = pkg.version;
const LATER = "9.9.9";
const BEFORE_SCHEMA = "0.0.0";
const OWN_SCHEMA = pkg["dd-dev"].configSchema as Record<string, unknown>;
const undefinedId = (): string => ["BHV", "sample", "099"].join("-");

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const c of cleanups.splice(0)) c();
});

function tempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function fixture(): Repo {
  const r = makeRepo();
  cleanups.push(r.cleanup);
  return r;
}

/** A temporary git repository holding the valid fixture, committed on main after `before` ran. */
function fixtureRepo(before: (g: GitRepo) => void = () => {}): GitRepo {
  const g = gitRepo();
  cleanups.push(g.cleanup);
  cpSync(VALID, g.dir, { recursive: true });
  g.write("docs/adrs/index.md", generateIndex(loadRepository(g.dir, { config: null })));
  before(g);
  g.commit("base");
  return g;
}

/** Files in which DDV-BHV-006 is reported. */
const bhv006 = (findings: Finding[]): string[] => findings.filter((f) => f.rule === "DDV-BHV-006").map((f) => f.file).sort();
const cfg = (findings: Finding[]): string[] =>
  findings.filter((f) => f.rule.startsWith("DDV-CFG-")).map((f) => `${f.rule} ${f.severity} ${f.file}:${f.line}:${f.column}`);

/** A folder with a stand-in `npm` (and `npm.cmd` for Windows) that logs each call and prints FAKE_NPM_STDOUT. */
function fakeNpm(): string {
  const bin = tempDir("dd-dev-npm-");
  writeFileSync(
    join(bin, "npm.cjs"),
    `const fs = require("fs");
if (process.env.FAKE_NPM_LOG) fs.appendFileSync(process.env.FAKE_NPM_LOG, JSON.stringify({ args: process.argv.slice(2), cwd: process.cwd() }) + "\\n");
process.stdout.write(process.env.FAKE_NPM_STDOUT ?? "");
process.exit(Number(process.env.FAKE_NPM_EXIT ?? 0));
`,
  );
  writeFileSync(join(bin, "npm"), `#!/bin/sh\nexec node "$(dirname "$0")/npm.cjs" "$@"\n`);
  chmodSync(join(bin, "npm"), 0o755);
  writeFileSync(join(bin, "npm.cmd"), `@node "%~dp0npm.cjs" %*\r\n`);
  return bin;
}

interface Run {
  code: number | null;
  out: string;
  err: string;
  findings: Finding[];
  calls: { args: string[]; cwd: string }[];
}

/** Runs `dd-dev validate --json [--base main]` with the stand-in npm first on PATH. */
function run(dir: string, opts: { base?: boolean; npmOut?: string; npmExit?: number } = {}): Run {
  const log = join(tempDir("dd-dev-npm-log-"), "calls.jsonl");
  const env: Record<string, string | undefined> = { ...process.env, FAKE_NPM_LOG: log, FAKE_NPM_STDOUT: opts.npmOut ?? "" };
  if (opts.npmExit !== undefined) env.FAKE_NPM_EXIT = String(opts.npmExit);
  const pathKey = Object.keys(env).find((k) => k.toUpperCase() === "PATH") ?? "PATH";
  env[pathKey] = `${fakeNpm()}${delimiter}${env[pathKey] ?? ""}`;
  const args = [CLI, "validate", "--json", ...(opts.base ? ["--base", "main"] : []), dir];
  const r = spawnSync("bun", args, { encoding: "utf8", env });
  const calls = existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  return { code: r.status, out: r.stdout, err: r.stderr, findings: r.status === 2 ? [] : JSON.parse(r.stdout).findings, calls };
}

/** What `npm view <pkg>@<version> version dd-dev --json` prints for a version that publishes `schema`. */
const published = (version: string, schema: unknown): string => JSON.stringify({ version, "dd-dev": { configSchema: schema } });

/** The running version's schema with one more top-level key. */
function withKey(key: string, value: unknown): Record<string, unknown> {
  const s = structuredClone(OWN_SCHEMA);
  (s.properties as Record<string, unknown>)[key] = value;
  return s;
}

/** A head on a branch of a base pinned to the running version, with `.dd-dev/version` set to `version`. */
function headPinning(version: string, config?: string): GitRepo {
  const g = fixtureRepo((b) => b.write(VERSION, `${RUNNING}\n`));
  g.write(VERSION, `${version}\n`);
  if (config !== undefined) g.write(CONFIG, config);
  return g;
}

describe("the config that applies", () => {
  test("BHV-validator-191: fail on an invalid config that applies", () => {
    const r = fixture();
    r.write(CONFIG, "tests: true\n");
    const out = run(r.root);
    expect(out.code).toBe(2);
    expect(out.out).toBe("");
    expect(out.err).toContain(`${CONFIG}:1`);
    expect(out.err).toContain("tests");
  });

  test("BHV-validator-192: ignore a config named config.yml", () => {
    const r = fixture();
    r.write(".dd-dev/config.yml", "tests: true\n");
    expect(run(r.root).code).toBe(0);
  });

  test("BHV-validator-193: accept a config that holds only comments", () => {
    const r = fixture();
    r.write(CONFIG, "# no settings yet\n");
    expect(run(r.root).code).toBe(0);
  });

  test("BHV-validator-194: apply the working tree's config without --base", () => {
    const g = fixtureRepo();
    g.write(CONFIG, 'test-files:\n  extend-include: ["e2e/**"]\n');
    g.write("e2e/a.ts", `// ${undefinedId()}\n`);
    expect(bhv006(validate(g.dir).findings)).toEqual(["e2e/a.ts"]);
  });

  test("BHV-validator-195: apply the base's config with --base", () => {
    const g = fixtureRepo((b) => b.write(CONFIG, 'test-files:\n  extend-include: ["e2e/**"]\n'));
    g.write(CONFIG, "test-files: {}\n");
    g.write("e2e/a.ts", `// ${undefinedId()}\n`);
    expect(bhv006(validate(g.dir, { base: "main" }).findings)).toEqual(["e2e/a.ts"]);
  });

  test("BHV-validator-196: apply the defaults when the base has no config", () => {
    const g = fixtureRepo();
    g.write(CONFIG, 'test-files:\n  extend-include: ["e2e/**"]\n');
    g.write("e2e/a.ts", `// ${undefinedId()}\n`);
    const findings = validate(g.dir, { base: "main" }).findings;
    expect(bhv006(findings)).toEqual([]);
    expect(cfg(findings)).toEqual([]);
  });

  test("BHV-validator-197: fail on an invalid base config with --base", () => {
    const g = fixtureRepo((b) => b.write(CONFIG, "tests: true\n"));
    g.write(CONFIG, "test-files: {}\n");
    const out = run(g.dir, { base: true });
    expect(out.code).toBe(2);
    expect(out.err).toContain(CONFIG);
    expect(out.err).toContain("tests");
  });
});

describe("the head's pinned version", () => {
  test("BHV-validator-198: fetch the schema from outside the repository", () => {
    const g = headPinning(LATER, "test-files: {}\n");
    const out = run(g.dir, { base: true, npmOut: published(LATER, OWN_SCHEMA) });
    expect(out.code).toBe(0);
    expect(out.calls.map((c) => c.args)).toEqual([["view", `@decision-driven/dd-dev@${LATER}`, "version", "dd-dev", "--json"]]);
    const cwd = out.calls[0]!.cwd;
    // The folder is gone, so compare with both spellings of the repository's path (macOS: /var and /private/var).
    for (const dir of [g.dir, realpathSync(g.dir)]) expect(cwd.startsWith(dir)).toBe(false);
    expect(existsSync(cwd)).toBe(false);
  });

  test("BHV-validator-199: do not fetch a schema when the head has no config", () => {
    const g = headPinning(LATER);
    const out = run(g.dir, { base: true });
    expect(out.code).toBe(0);
    expect(out.calls).toEqual([]);
  });

  test("BHV-validator-200: fail when the head's version cannot be fetched", () => {
    const g = headPinning(LATER, "test-files: {}\n");
    const out = run(g.dir, { base: true, npmOut: JSON.stringify({ error: { code: "E404" } }), npmExit: 1 });
    expect(out.code).toBe(2);
    expect(out.err).toContain(LATER);
  });

  test("BHV-validator-201: fail when the fetched output cannot be read", () => {
    const g = headPinning(LATER, "test-files: {}\n");
    const out = run(g.dir, { base: true, npmOut: "not json" });
    expect(out.code).toBe(2);
    expect(out.err).toContain(LATER);
  });

  test("BHV-validator-202: fail when a version that should publish the schema has none", () => {
    const g = headPinning(LATER, "test-files: {}\n");
    const out = run(g.dir, { base: true, npmOut: JSON.stringify(LATER) });
    expect(out.code).toBe(2);
    expect(out.err).toContain(LATER);
  });
});

describe("test-files entries", () => {
  const withConfig = (config: string, files: string[]): Finding[] => {
    const r = fixture();
    r.write(CONFIG, config);
    for (const f of files) r.write(f, `x ${undefinedId()}\n`);
    return r.findings();
  };

  test("BHV-validator-203: add test files with extend-include", () => {
    const files = ["e2e/login.ts", "spec/models/user_spec.rb"];
    expect(bhv006(withConfig('test-files:\n  extend-include: ["e2e/**", "**/*_spec.rb"]\n', files))).toEqual(files);
  });

  test("BHV-validator-204: remove test files with extend-exclude", () => {
    const findings = withConfig('test-files:\n  extend-exclude: ["test/helpers/**"]\n', ["test/helpers/a.ts", "test/b.txt"]);
    expect(bhv006(findings)).toEqual(["test/b.txt"]);
  });

  test("BHV-validator-205: let extend-exclude win over extend-include", () => {
    const config = 'test-files:\n  extend-include: ["e2e/**"]\n  extend-exclude: ["e2e/data/**"]\n';
    expect(bhv006(withConfig(config, ["e2e/a.ts", "e2e/data/b.txt"]))).toEqual(["e2e/a.ts"]);
  });

  test("BHV-validator-206: count a fixtures folder that extend-include matches", () => {
    expect(bhv006(withConfig('test-files:\n  extend-include: ["e2e/**"]\n', ["e2e/fixtures/a.txt"]))).toEqual(["e2e/fixtures/a.txt"]);
  });

  test("BHV-validator-207: never count Markdown under docs", () => {
    const findings = withConfig('test-files:\n  extend-include: ["docs/notes/**"]\n', ["docs/notes/a.md", "docs/notes/b.txt"]);
    expect(bhv006(findings)).toEqual(["docs/notes/b.txt"]);
  });

  test("BHV-validator-208: match entries with their case", () => {
    expect(bhv006(withConfig('test-files:\n  extend-include: ["E2E/**"]\n', ["e2e/a.ts"]))).toEqual([]);
  });

  test("BHV-validator-209: match a decomposed name with a decomposed entry", () => {
    const name = "e2e/café.ts";
    expect(bhv006(withConfig(`test-files:\n  extend-include: ["${name}"]\n`, [name]))).toEqual([name]);
  });

  test("BHV-validator-210: do not match a composed name with a decomposed entry", () => {
    expect(bhv006(withConfig('test-files:\n  extend-include: ["e2e/café.ts"]\n', ["e2e/café.ts"]))).toEqual([]);
  });

  test("BHV-validator-211: match a path that looks like a git short name", () => {
    expect(bhv006(withConfig('test-files:\n  extend-include: ["e2e/**"]\n', ["e2e/git~1/a.txt"]))).toEqual(["e2e/git~1/a.txt"]);
  });

  test("BHV-validator-212: match untracked files and leave out ignored ones", () => {
    const g = fixtureRepo((b) => {
      b.write(CONFIG, 'test-files:\n  extend-include: ["e2e/**"]\n');
      b.write(".gitignore", "e2e/out/\n");
    });
    g.write("e2e/a.ts", `// ${undefinedId()}\n`);
    g.write("e2e/out/b.ts", `// ${undefinedId()}\n`);
    expect(bhv006(validate(g.dir).findings)).toEqual(["e2e/a.ts"]);
  });

  test("BHV-validator-213: fail when git refuses a path", () => {
    const r = fixture();
    r.write(CONFIG, 'test-files:\n  extend-include: ["e2e/**"]\n');
    r.write("e2e/.GIT/a.txt", "x\n");
    const out = run(r.root);
    expect(out.code).toBe(2);
    expect(out.err).toContain("e2e/.GIT/a.txt");
  });
});

describe("DDV-CFG-001 config parses", () => {
  const head = (config: string): string[] => {
    const g = fixtureRepo();
    g.write(CONFIG, config);
    return cfg(validate(g.dir, { base: "main" }).findings);
  };

  test("BHV-validator-214: a head config that is not valid YAML", () => {
    const out = head("# settings\ntest-files: [\n");
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((f) => f.startsWith(`DDV-CFG-001 error ${CONFIG}:`))).toBe(true);
  });

  test("BHV-validator-215: a head config that is not a mapping", () => {
    expect(head("- e2e/**\n")).toEqual([`DDV-CFG-001 error ${CONFIG}:1:1`]);
  });

  test("BHV-validator-216: a head config with two documents", () => {
    const out = head("test-files: {}\n---\ntest-files: {}\n");
    expect(out.map((f) => f.split(" ")[0])).toEqual(["DDV-CFG-001"]);
  });

  test("BHV-validator-217: a duplicate key in the head config", () => {
    expect(head("test-files: {}\ntest-files: {}\n")).toEqual([`DDV-CFG-001 error ${CONFIG}:2:1`]);
  });
});

describe("DDV-CFG-002 config matches the schema", () => {
  test("BHV-validator-218: an unknown key, with the upgrade hint", () => {
    const g = fixtureRepo();
    g.write(CONFIG, "tests: true\n");
    const found = validate(g.dir, { base: "main" }).findings.filter((f) => f.rule === "DDV-CFG-002");
    expect(found.map((f) => `${f.severity} ${f.file}:${f.line}:${f.column}`)).toEqual([`error ${CONFIG}:1:1`]);
    expect(found[0]!.message).toContain("tests");
    expect(found[0]!.message).toContain(RUNNING);
    expect(found[0]!.hint).toContain("npx @decision-driven/dd-dev@latest upgrade");
  });

  test("BHV-validator-219: a key named like an object property", () => {
    const g = fixtureRepo();
    g.write(CONFIG, "test-files:\n  constructor: []\n");
    expect(cfg(validate(g.dir, { base: "main" }).findings)).toEqual([`DDV-CFG-002 error ${CONFIG}:2:3`]);
  });

  test("BHV-validator-220: a value of the wrong type", () => {
    const g = fixtureRepo();
    g.write(CONFIG, "test-files:\n  extend-include: e2e/**\n");
    expect(cfg(validate(g.dir, { base: "main" }).findings).map((f) => f.replace(/:\d+$/, ""))).toEqual([`DDV-CFG-002 error ${CONFIG}:2`]);
  });

  test("BHV-validator-221: accept a key the head's pinned version knows", () => {
    const g = headPinning(LATER, "future: true\n");
    const out = run(g.dir, { base: true, npmOut: published(LATER, withKey("future", { type: "boolean" })) });
    expect(out.code).toBe(0);
    expect(cfg(out.findings)).toEqual([]);
  });

  test("BHV-validator-222: a key the head's pinned version removed", () => {
    const g = fixtureRepo((b) => {
      b.write(VERSION, `${RUNNING}\n`);
      b.write(CONFIG, "test-files: {}\n");
    });
    g.write(VERSION, `${LATER}\n`);
    const schema = { type: "object", properties: {}, additionalProperties: false };
    const out = run(g.dir, { base: true, npmOut: published(LATER, schema) });
    expect(cfg(out.findings)).toEqual([`DDV-CFG-002 error ${CONFIG}:1:1`]);
  });

  test("BHV-validator-223: a value outside a constraint of the fetched schema", () => {
    const g = headPinning(LATER, "test-files:\n  extend-exclude: []\n");
    const schema = structuredClone(OWN_SCHEMA);
    ((schema.properties as Record<string, Record<string, unknown>>)["test-files"]!).required = ["extend-include"];
    const out = run(g.dir, { base: true, npmOut: published(LATER, schema) });
    expect(cfg(out.findings)).toEqual([`DDV-CFG-002 error ${CONFIG}:1:1`]);
  });

  test("BHV-validator-224: check against the running version's schema when the head deletes its version file", () => {
    const g = fixtureRepo((b) => b.write(VERSION, `${RUNNING}\n`));
    rmSync(join(g.dir, VERSION));
    g.write(CONFIG, "tests: true\n");
    const out = run(g.dir, { base: true });
    expect(cfg(out.findings)).toEqual([`DDV-CFG-002 error ${CONFIG}:1:1`]);
    expect(out.calls).toEqual([]);
  });
});

describe("DDV-CFG-003 valid test-files entries", () => {
  test("BHV-validator-225: an invalid test-files entry", () => {
    const g = fixtureRepo();
    g.write(CONFIG, "test-files:\n  extend-include:\n    - e2e/**\n    - a**\n");
    const found = validate(g.dir, { base: "main" }).findings.filter((f) => f.rule.startsWith("DDV-CFG-"));
    expect(found.map((f) => `${f.rule} ${f.severity} ${f.line}`)).toEqual(["DDV-CFG-003 error 4"]);
    expect(found[0]!.message).toContain('"a**"');
    expect(found[0]!.message).toContain("**");
  });
});

describe("DDV-CFG-004 the head's pinned version can check the config", () => {
  test("BHV-validator-226: a pinned version that is not a version", () => {
    const g = headPinning("latest", "test-files: {}\n");
    const out = run(g.dir, { base: true });
    expect(cfg(out.findings)).toEqual([`DDV-CFG-004 error ${VERSION}:1:1`]);
    expect(out.calls).toEqual([]);
  });

  test("BHV-validator-227: a fetched schema with a keyword outside the subset", () => {
    const g = headPinning(LATER, "test-files: {}\n");
    const out = run(g.dir, { base: true, npmOut: published(LATER, withKey("x", { anyOf: [{ type: "string" }] })) });
    const found = out.findings.filter((f) => f.rule.startsWith("DDV-CFG-"));
    expect(found.map((f) => `${f.rule} ${f.file}:${f.line}:${f.column}`)).toEqual([`DDV-CFG-004 ${VERSION}:1:1`]);
    expect(found[0]!.message).toContain("anyOf");
  });

  test("BHV-validator-228: a fetched schema with a format outside the subset", () => {
    const g = headPinning(LATER, "test-files: {}\n");
    const out = run(g.dir, { base: true, npmOut: published(LATER, withKey("x", { type: "string", format: "dd-dev-glob-2" })) });
    const found = out.findings.filter((f) => f.rule.startsWith("DDV-CFG-"));
    expect(found.map((f) => `${f.rule} ${f.file}:${f.line}:${f.column}`)).toEqual([`DDV-CFG-004 ${VERSION}:1:1`]);
    expect(found[0]!.message).toContain("dd-dev-glob-2");
  });
});

describe("DDV-CFG-005 the head's pinned version publishes its schema", () => {
  test("BHV-validator-229: warn about a pinned version without a schema", () => {
    const g = headPinning(BEFORE_SCHEMA, "tests: true\n");
    const out = run(g.dir, { base: true });
    expect(cfg(out.findings)).toEqual([`DDV-CFG-005 warning ${VERSION}:1:1`]);
    expect(out.calls).toEqual([]);
  });
});

describe("the head's config, further cases", () => {
  test("a head config that holds only comments is not checked, so nothing is fetched", () => {
    const g = headPinning(LATER, "# nothing yet\n");
    const out = run(g.dir, { base: true });
    expect(out.code).toBe(0);
    expect(out.calls).toEqual([]);
  });

  test("a config that does not parse is reported with a pinned value that is not a version", () => {
    const g = headPinning("latest", "test-files: [\n");
    const rules = cfg(run(g.dir, { base: true }).findings).map((f) => f.split(" ")[0]);
    expect(rules).toContain("DDV-CFG-001");
    expect(rules).toContain("DDV-CFG-004");
  });

  test("a config that does not parse fetches nothing", () => {
    const g = headPinning(LATER, "test-files: [\n");
    const out = run(g.dir, { base: true });
    expect(cfg(out.findings).every((f) => f.startsWith("DDV-CFG-001"))).toBe(true);
    expect(out.calls).toEqual([]);
  });

  test("an explicit null at the top is not a mapping", () => {
    const g = fixtureRepo();
    g.write(CONFIG, "~\n");
    expect(cfg(validate(g.dir, { base: "main" }).findings)).toEqual([`DDV-CFG-001 error ${CONFIG}:1:1`]);
  });

  test("a version file is read by its first line, as dd-dev upgrade reads it", () => {
    const g = headPinning(`${LATER}\nnotes`, "test-files: {}\n");
    const out = run(g.dir, { base: true, npmOut: published(LATER, OWN_SCHEMA) });
    expect(cfg(out.findings)).toEqual([]);
    expect(out.calls.length).toBe(1);
  });
});
