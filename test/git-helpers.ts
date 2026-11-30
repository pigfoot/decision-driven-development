import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** Runs git for a test, isolated from the user's and the runner's git configuration. */
export function sh(cwd: string, ...args: string[]): string {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
  return execFileSync("git", args, {
    cwd,
    env: { ...env, GIT_CONFIG_GLOBAL: join(cwd, "..", "empty-gitconfig"), GIT_CONFIG_NOSYSTEM: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  }).toString("utf8");
}

export interface GitRepo {
  dir: string;
  write(path: string, text: string): void;
  git(...args: string[]): string;
  commit(message: string): string;
  cleanup(): void;
}

/** A temporary repository with hermetic, repository-local settings. */
export function gitRepo(): GitRepo {
  const parent = mkdtempSync(join(tmpdir(), "dd-dev-git-"));
  writeFileSync(join(parent, "empty-gitconfig"), "");
  const dir = join(parent, "repo");
  mkdirSync(dir);
  sh(dir, "init", "-q", "-b", "main");
  for (const [k, v] of [
    ["user.name", "Test"],
    ["user.email", "test@example.invalid"],
    ["commit.gpgSign", "false"],
    ["tag.gpgSign", "false"],
    ["core.autocrlf", "false"],
    ["core.excludesFile", join(parent, "no-excludes")],
  ]) {
    sh(dir, "config", k!, v!);
  }
  const repo: GitRepo = {
    dir,
    write: (path, text) => {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    },
    git: (...args) => sh(dir, ...args),
    commit: (message) => {
      sh(dir, "add", "-A");
      sh(dir, "commit", "-q", "--allow-empty", "-m", message);
      return sh(dir, "rev-parse", "HEAD").trim();
    },
    cleanup: () => rmSync(parent, { recursive: true, force: true }),
  };
  return repo;
}
