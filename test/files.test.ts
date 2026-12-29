import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { repositoryFiles } from "../src/files.ts";
import { execGit, type GitResult, gitEnv, parseGitVersion, setGitRunner } from "../src/git.ts";
import { validate } from "../src/validate.ts";
import { type GitRepo, gitRepo } from "./git-helpers.ts";

// These tests start other processes; slow CI runners need more than bun's 5 seconds.
setDefaultTimeout(30_000);

let repo: GitRepo | undefined;
let restore: (() => void) | undefined;
afterEach(() => {
  repo?.cleanup();
  repo = undefined;
  restore?.();
  restore = undefined;
});

describe("the repository's files (ADR-validator-00007)", () => {
  test("with .git: tracked and untracked files, not ignored or deleted ones", () => {
    repo = gitRepo();
    repo.write(".gitignore", "node_modules/\n");
    repo.write("AGENTS.md", "# Agents\n");
    repo.write("test/kept.test.ts", "kept\n");
    repo.write("gone.txt", "gone\n");
    repo.commit("base");
    repo.write("node_modules/pkg/x.test.js", "ignored\n");
    repo.write("test/new.test.ts", "untracked\n");
    rmSync(join(repo.dir, "gone.txt"));
    expect(repositoryFiles(repo.dir)).toEqual([".gitignore", "AGENTS.md", "test/kept.test.ts", "test/new.test.ts"]);
  });

  test("files ignored through .git/info/exclude are left out", () => {
    repo = gitRepo();
    repo.write("AGENTS.md", "# Agents\n");
    repo.write("docs/reviews/r.md", "local\n");
    writeFileSync(join(repo.dir, ".git", "info", "exclude"), "docs/reviews/\n");
    expect(repositoryFiles(repo.dir)).toEqual(["AGENTS.md"]);
  });

  test("GIT_DIR in the environment does not redirect git", () => {
    repo = gitRepo();
    repo.write("AGENTS.md", "# Agents\n");
    const other = gitRepo();
    // Through the other repository, AGENTS.md would be untracked and excluded.
    writeFileSync(join(other.dir, ".git", "info", "exclude"), "AGENTS.md\n");
    const saved = process.env.GIT_DIR;
    process.env.GIT_DIR = join(other.dir, ".git");
    try {
      expect(repositoryFiles(repo.dir)).toEqual(["AGENTS.md"]);
    } finally {
      if (saved === undefined) delete process.env.GIT_DIR;
      else process.env.GIT_DIR = saved;
      other.cleanup();
    }
  });

  test("without .git: every file except .git, read without git", () => {
    const dir = mkdtempSync(join(tmpdir(), "dd-dev-plain-"));
    try {
      cpSync(join(import.meta.dir, "fixtures", "valid"), dir, { recursive: true });
      writeFileSync(join(dir, "notes.txt"), "x\n");
      restore = setGitRunner(() => {
        throw new Error("git must not run");
      });
      const files = repositoryFiles(dir);
      expect(files).toContain("notes.txt");
      expect(files).toContain("AGENTS.md");
      expect(files.every((p) => !p.includes("\\"))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("BHV-validator-177: a symbolic link to a folder is not a file, so validating does not fail", () => {
    const dir = mkdtempSync(join(tmpdir(), "dd-dev-plain-"));
    try {
      cpSync(join(import.meta.dir, "fixtures", "valid"), dir, { recursive: true });
      mkdirSync(join(dir, "shared"));
      writeFileSync(join(dir, "shared", "a.txt"), "x\n");
      mkdirSync(join(dir, "packages", "a", "test"), { recursive: true });
      symlinkSync(join("..", "..", "..", "shared"), join(dir, "packages", "a", "test", "data"), "dir");
      expect(repositoryFiles(dir)).not.toContain("packages/a/test/data");
      expect(() => validate(dir)).not.toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("a folder inside another repository is read without git", () => {
    // test/fixtures/valid has no .git of its own, although it sits inside this repository.
    restore = setGitRunner(() => {
      throw new Error("git must not run");
    });
    expect(repositoryFiles(join(import.meta.dir, "fixtures", "valid"))).toContain("AGENTS.md");
  });
});

describe("running git", () => {
  test("every GIT_* variable is removed, in any case", () => {
    expect(gitEnv({ GIT_DIR: "x", git_work_tree: "y", PATH: "p" })).toEqual({ PATH: "p" });
  });

  test("version strings of Linux, macOS and Windows builds", () => {
    expect(parseGitVersion("git version 2.54.0 (Apple Git-157)")).toEqual([2, 54, 0]);
    expect(parseGitVersion("git version 2.47.1.windows.1")).toEqual([2, 47, 1]);
    expect(parseGitVersion("git version 2.41")).toEqual([2, 41, 0]);
    expect(parseGitVersion("not git")).toBeUndefined();
  });

  test("BHV-validator-051: git older than 2.41.0 is a tool failure", () => {
    repo = gitRepo();
    repo.write("AGENTS.md", "# Agents\n");
    restore = setGitRunner((): GitResult => ({ status: 0, stdout: Buffer.from("git version 2.40.9\n"), stderr: "" }));
    expect(() => validate(repo!.dir)).toThrow(/git 2\.41\.0 or later is required; found 2\.40\.9/);
  });

  test("a missing git is a tool failure", () => {
    const empty = mkdtempSync(join(tmpdir(), "dd-dev-nopath-"));
    const saved = process.env.PATH;
    process.env.PATH = empty;
    try {
      expect(() => execGit(empty, ["--version"])).toThrow(/git is required but was not found on PATH/);
    } finally {
      process.env.PATH = saved;
      rmSync(empty, { recursive: true, force: true });
    }
  });

  test("BHV-validator-052: a failing git call is a tool failure, never an empty list", () => {
    repo = gitRepo();
    repo.write("AGENTS.md", "# Agents\n");
    restore = setGitRunner((_cwd, args): GitResult =>
      args[0] === "--version"
        ? { status: 0, stdout: Buffer.from("git version 2.54.0\n"), stderr: "" }
        : { status: 128, stdout: Buffer.alloc(0), stderr: "fatal: detected dubious ownership in repository\n" });
    expect(() => validate(repo!.dir)).toThrow(/git ls-files failed: fatal: detected dubious ownership/);
  });
});
