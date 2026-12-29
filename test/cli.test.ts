import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { OutputSchema } from "../src/schema/output.ts";
import { ADR1, makeRepo, type Repo } from "./helpers.ts";

// These tests start other processes; slow CI runners need more than bun's 5 seconds.
setDefaultTimeout(30_000);

const CLI = join(import.meta.dir, "..", "src", "cli.ts");
let repo: Repo;
afterEach(() => repo?.cleanup());

function run(...args: string[]) {
  const r = spawnSync("bun", [CLI, ...args], { encoding: "utf8" });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

describe("dd-dev validate", () => {
  test("BHV-validator-017: exit 0 and a summary when there are no findings", () => {
    repo = makeRepo();
    const r = run("validate", repo.root);
    expect(r.code).toBe(0);
    expect(r.out).toContain("0 errors, 0 warnings");
  });

  test("BHV-validator-018: exit 1 and one line per finding when there are errors", () => {
    repo = makeRepo();
    repo.edit(ADR1, "status: accepted", "status: maybe");
    const r = run("validate", repo.root);
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/^docs\/adrs\/shared-00001-first\.md:4:\d+ error DDV-ADR-002 /m);
  });

  test("BHV-validator-019, BHV-validator-020: warnings pass unless --strict", () => {
    repo = makeRepo();
    repo.edit(ADR1, "because reason.\n", "because reason.\n\nDecision 2: also do this.\n");
    expect(run("validate", repo.root).code).toBe(0);
    expect(run("validate", "--strict", repo.root).code).toBe(1);
  });

  test("BHV-validator-022: --json output matches the published schema", () => {
    repo = makeRepo();
    repo.edit(ADR1, "status: accepted", "status: maybe");
    const r = run("validate", "--json", repo.root);
    expect(r.code).toBe(1);
    const parsed = OutputSchema.safeParse(JSON.parse(r.out));
    expect(parsed.success).toBe(true);
    expect(parsed.data?.summary.errors).toBeGreaterThan(0);
  });

  test("BHV-validator-021: --strict leaves severities and the summary unchanged", () => {
    repo = makeRepo();
    repo.edit(ADR1, "because reason.\n", "because reason.\n\nDecision 2: also do this.\n");
    const r = run("validate", "--strict", repo.root);
    expect(r.code).toBe(1);
    expect(r.out).toContain(" warning DDV-ADR-011 ");
    expect(r.out).toContain("0 errors, 1 warning in");
  });

  test("BHV-validator-024: exit 2 when the path does not exist", () => {
    const r = run("validate", "/nonexistent/dd-dev-path");
    expect(r.code).toBe(2);
    expect(r.out).toBe("");
  });

  test("BHV-validator-025: exit 2 when the path has no Decision-Driven Development content", () => {
    const empty = mkdtempSync(join(tmpdir(), "dd-dev-empty-"));
    try {
      for (const cmd of ["validate", "index"]) {
        const r = run(cmd, empty);
        expect(r.code).toBe(2);
        expect(r.out).toBe("");
        expect(r.err).toContain("dd-dev:");
      }
    } finally {
      rmSync(empty, { recursive: true, force: true });
    }
  });

  test("BHV-validator-026, BHV-validator-027: exit 2 on an unknown flag or more than one path", () => {
    repo = makeRepo();
    for (const args of [["--nope", repo.root], [repo.root, repo.root]]) {
      const r = run("validate", ...args);
      expect(r.code).toBe(2);
      expect(r.out).toBe("");
    }
  });

  test("BHV-validator-028: exit 2, with no findings, when a file cannot be read", () => {
    repo = makeRepo();
    symlinkSync(join(repo.root, "missing-target.md"), join(repo.root, "docs", "broken.md"));
    const r = run("validate", repo.root);
    expect(r.code).toBe(2);
    expect(r.out).toBe("");
  });
});

describe("dd-dev without a command, help and version", () => {
  test("BHV-validator-029: no command prints the usage on stderr and exits 2", () => {
    const r = run();
    expect(r.code).toBe(2);
    expect(r.out).toBe("");
    expect(r.err).toContain("Usage:");
  });
  test("BHV-validator-030, BHV-validator-031: --help, -h and --version exit 0", () => {
    expect(run("--help").code).toBe(0);
    expect(run("-h").code).toBe(0);
    const v = run("--version");
    expect(v.code).toBe(0);
    expect(v.out.trim()).toMatch(/^\d+\.\d+\.\d+/);
  });
  test("BHV-validator-032: an unknown command exits 2 with nothing on stdout", () => {
    const r = run("nope");
    expect(r.code).toBe(2);
    expect(r.out).toBe("");
  });
});

describe("JSON output schema", () => {
  test("BHV-validator-023: consumers' schema accepts fields it does not know", () => {
    const output = { version: 1, findings: [], summary: { errors: 0, warnings: 0, files: 0, extra: 1 }, extra: true };
    expect(OutputSchema.safeParse(output).success).toBe(true);
    const published = readFileSync(join(import.meta.dir, "..", "schema", "validate-output.schema.json"), "utf8");
    expect(published).not.toContain('"additionalProperties": false');
  });
});

describe("dd-dev index", () => {
  test("BHV-validator-033: without --write it prints the index and writes nothing", () => {
    repo = makeRepo();
    const before = repo.read("docs/adrs/index.md");
    repo.remove("docs/adrs/index.md");
    const r = run("index", repo.root);
    expect(r.code).toBe(0);
    expect(r.out).toBe(before);
    expect(() => repo.read("docs/adrs/index.md")).toThrow();
  });

  test("BHV-validator-034: exit 2 and no write while an ADR's front matter does not parse", () => {
    repo = makeRepo();
    const before = repo.read("docs/adrs/index.md");
    repo.edit(ADR1, "status: accepted", "status: [accepted");
    const r = run("index", "--write", repo.root);
    expect(r.code).toBe(2);
    expect(r.out).toBe("");
    expect(repo.read("docs/adrs/index.md")).toBe(before);
  });

  test("BHV-validator-035: --write makes DDV-IDX-001 pass", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'title: "Use one format"', 'title: "Use another format"');
    repo.edit(ADR1, "# ADR-shared-00001: Use one format", "# ADR-shared-00001: Use another format");
    expect(run("validate", repo.root).code).toBe(1);
    expect(run("index", "--write", repo.root).code).toBe(0);
    expect(run("validate", repo.root).code).toBe(0);
  });
});
