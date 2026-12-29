import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { execGit, type GitResult, setGitRunner } from "../src/git.ts";
import { loadBase } from "../src/base.ts";
import { generateIndex } from "../src/index-gen.ts";
import { loadRepository } from "../src/load.ts";
import { validate } from "../src/validate.ts";
import { type GitRepo, gitRepo, sh } from "./git-helpers.ts";
import { brief, SPEC } from "./helpers.ts";

// These tests start other processes; slow CI runners need more than bun's 5 seconds.
setDefaultTimeout(30_000);

const VALID = join(import.meta.dir, "fixtures", "valid");
const CLI = join(import.meta.dir, "..", "src", "cli.ts");
const bhv = (n: number): string => ["BHV", "sample", String(n).padStart(3, "0")].join("-");

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const c of cleanups.splice(0)) c();
});

/** A temporary git repository holding the valid fixture, committed on main. */
function fixtureRepo(): GitRepo {
  const g = gitRepo();
  cleanups.push(g.cleanup);
  cpSync(VALID, g.dir, { recursive: true });
  g.write("docs/adrs/index.md", generateIndex(loadRepository(g.dir)));
  g.commit("base");
  return g;
}

const BASE_HEAD = new Set(["008", "009", "010", "011", "012"].map((n) => `DDV-BHV-${n}`));
/** Findings of the base/head rules only. */
const behaviourFindings = (root: string, base: string): string[] =>
  brief(validate(root, { base }).findings.filter((f) => BASE_HEAD.has(f.rule)));

/** Makes the planned sample behaviour active in the working tree, without touching a test. */
const activate = (g: GitRepo): void => g.write(SPEC, readFileSync(join(g.dir, SPEC), "utf8").replace("- Status: planned", "- Status: active"));

describe("--base names the base", () => {
  test("BHV-validator-039: a branch, a tag and a commit ID", () => {
    const g = fixtureRepo();
    g.git("tag", "v1");
    const sha = g.git("rev-parse", "HEAD").trim();
    g.git("switch", "-q", "-c", "feature");
    activate(g);
    for (const ref of ["main", "v1", sha]) {
      expect(behaviourFindings(g.dir, ref)).toEqual([`DDV-BHV-010 error ${SPEC}:23`]);
    }
  });

  test("BHV-validator-040: the change is the working tree against the merge base", () => {
    const g = fixtureRepo();
    activate(g);
    g.write("test/french.txt", `${bhv(2)}\n`); // untracked, and counts as added
    expect(loadBase(g.dir, "main").change).toEqual([{ status: "M", path: SPEC }, { status: "A", path: "test/french.txt" }]);
    expect(behaviourFindings(g.dir, "main")).toEqual([]);
    rmSync(join(g.dir, "test", "french.txt"));
    expect(behaviourFindings(g.dir, "main")).toEqual([`DDV-BHV-010 error ${SPEC}:23`]);
  });

  test("BHV-validator-041: a branch behind its base compares with the fork point", () => {
    const g = fixtureRepo();
    g.git("switch", "-q", "-c", "feature");
    g.git("switch", "-q", "main");
    g.write(SPEC, `${readFileSync(join(g.dir, SPEC), "utf8")}\n### ${bhv(4)}: Says goodbye\n\n- Status: planned\n- Given: a user\n- When: the app closes\n- Then: it says goodbye\n`);
    g.commit("main moves on");
    g.git("switch", "-q", "feature");
    expect(behaviourFindings(g.dir, "main")).toEqual([]);
  });
});

describe("--base tool failures", () => {
  test("BHV-validator-042, BHV-validator-043, BHV-validator-044: an unknown ref, a ref starting with -, and a tree", () => {
    const g = fixtureRepo();
    expect(() => validate(g.dir, { base: "nope" })).toThrow(/--base nope does not name a commit/);
    expect(() => validate(g.dir, { base: "--version" })).toThrow(/does not name a commit/);
    expect(() => validate(g.dir, { base: "HEAD^{tree}" })).toThrow(/does not name a commit/);
  });

  test("BHV-validator-045: a repository with no commit", () => {
    const g = gitRepo();
    cleanups.push(g.cleanup);
    cpSync(VALID, g.dir, { recursive: true });
    expect(() => validate(g.dir, { base: "main" })).toThrow(/does not name a commit/);
  });

  test("BHV-validator-046: a path without .git", () => {
    const dir = mkdtempSync(join(tmpdir(), "dd-dev-plain-"));
    cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
    cpSync(VALID, dir, { recursive: true });
    expect(() => validate(dir, { base: "main" })).toThrow(/has no \.git/);
  });

  test("BHV-validator-047, BHV-validator-048: a depth-1 clone of a merge commit has no merge base; depth 2 has", () => {
    const up = fixtureRepo();
    up.git("switch", "-q", "-c", "feature");
    up.write("notes.txt", "feature\n");
    up.commit("feature work");
    up.git("switch", "-q", "main");
    up.write("other.txt", "main\n");
    up.commit("main work");
    up.git("merge", "-q", "--no-ff", "feature", "-m", "merge");
    const baseSha = up.git("rev-parse", "HEAD^1").trim();
    const parent = join(up.dir, "..");
    sh(parent, "clone", "-q", "--depth", "1", pathToFileURL(up.dir).href, "c1");
    sh(join(parent, "c1"), "fetch", "-q", "--depth", "1", "origin", baseSha);
    expect(() => validate(join(parent, "c1"), { base: baseSha })).toThrow(/no merge base.*fetch more history/);
    sh(parent, "clone", "-q", "--depth", "2", pathToFileURL(up.dir).href, "c2");
    expect(behaviourFindings(join(parent, "c2"), baseSha)).toEqual([]);
  });
});

describe("git output dd-dev cannot parse", () => {
  test("BHV-validator-049: is a tool failure", () => {
    const g = fixtureRepo();
    const restore = setGitRunner((cwd, args, input): GitResult =>
      args[0] === "ls-tree" ? { status: 0, stdout: Buffer.from("garbage\0"), stderr: "" } : execGit(cwd, args, input));
    try {
      expect(() => validate(g.dir, { base: "main" })).toThrow(/git ls-tree printed output that cannot be parsed/);
    } finally {
      restore();
    }
  });
});

describe("what git decides", () => {
  test("BHV-validator-050: a submodule entry and a filter attribute on the base", () => {
    const g = fixtureRepo();
    const sha = g.git("rev-parse", "HEAD").trim();
    g.git("update-index", "--add", "--cacheinfo", `160000,${sha},docs/specs/vendored`);
    g.write(".gitattributes", "*.md filter=not-configured\n");
    g.commit("submodule and attribute");
    expect(loadBase(g.dir, "main").specs.map((f) => f.path)).toEqual([SPEC]);
    expect(behaviourFindings(g.dir, "main")).toEqual([]);
  });

  test("eol=crlf: an untouched file is not in the change", () => {
    const g = fixtureRepo();
    g.write(".gitattributes", "* text eol=crlf\n");
    g.commit("attributes");
    g.git("rm", "-q", "--cached", "-r", ".");
    g.git("reset", "-q", "--hard");
    expect(readFileSync(join(g.dir, "AGENTS.md"), "utf8")).toContain("\r\n");
    expect(loadBase(g.dir, "main").change).toEqual([]);
  });

  test("core.autocrlf=true and a tracked symlink: untouched files are not in the change", () => {
    const g = fixtureRepo();
    const link = spawnSync("git", ["hash-object", "-w", "--stdin"], { cwd: g.dir, input: "AGENTS.md", encoding: "utf8" }).stdout.trim();
    g.git("update-index", "--add", "--cacheinfo", `120000,${link},agents-link`);
    g.git("commit", "-q", "-m", "link");
    g.git("config", "core.autocrlf", "true");
    for (const p of ["AGENTS.md", SPEC]) rmSync(join(g.dir, p));
    g.git("reset", "-q", "--hard");
    expect(readFileSync(join(g.dir, SPEC), "utf8")).toContain("\r\n");
    expect(loadBase(g.dir, "main").change).toEqual([]);
  });
});

describe("dd-dev validate --base on the command line", () => {
  const run = (...args: string[]) => spawnSync("bun", [CLI, ...args], { encoding: "utf8" });
  test("BHV-validator-249: a change that only adds a proposed follow-up passes --strict", () => {
    const g = fixtureRepo();
    g.write("docs/adrs/shared-00003-follow-up.md", readFileSync(join(g.dir, "docs/adrs/shared-00002-second.md"), "utf8")
      .replaceAll("ADR-shared-00002", "ADR-shared-00003")
      .replace(/title: "[^"]*"/, 'title: "Follow up"')
      .replace(/^# ADR-shared-00003: .*$/m, "# ADR-shared-00003: Follow up")
      .replace("status: accepted", "status: proposed")
      .replace("superseded-by: null\n", "superseded-by: null\nfollows-from: [ADR-shared-00001]\n"));
    g.write("docs/adrs/index.md", generateIndex(loadRepository(g.dir)));
    expect(validate(g.dir, { base: "main" }).findings.filter((f) => f.rule === "DDV-SPEC-009")).toEqual([]);
    const r = run("validate", "--base", "main", "--strict", g.dir);
    expect(r.stdout + r.stderr).not.toContain("DDV-");
    expect(r.status).toBe(0);
  });
  test("BHV-validator-036, BHV-validator-037: exit 0 with --base on a clean repository, exit 2 without a ref", () => {
    const g = fixtureRepo();
    expect(run("validate", "--base", "main", g.dir).status).toBe(0);
    const r = run("validate", g.dir, "--base");
    expect(r.status).toBe(2);
    expect(r.stdout).toBe("");
    expect(r.stderr).toContain("--base needs a ref");
  });
  test("BHV-validator-038: index does not take --base", () => {
    const g = fixtureRepo();
    expect(run("index", "--base", "main", g.dir).status).toBe(2);
  });
});
