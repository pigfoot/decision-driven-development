/** Running git, hardened as ADR-validator-00005, -00006 and -00007 require. */
import { execFileSync } from "node:child_process";

export const MIN_GIT = [2, 41, 0] as const;
const TIMEOUT_MS = 10_000;
const MAX_BUFFER = 512 * 1024 * 1024;

export interface GitResult {
  status: number;
  stdout: Buffer;
  stderr: string;
}

/** Runs git; tests replace it to simulate other versions or failures. `env` adds variables after `GIT_*` are removed. */
export type GitRunner = (cwd: string, args: string[], input?: Buffer, env?: Record<string, string>) => GitResult;

/** The environment without any `GIT_*` variable, so the repository and its settings come only from `cwd`. */
export function gitEnv(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(env).filter(([k]) => !/^GIT_/i.test(k)));
}

/** The git subcommand of an argument list, for messages: the first argument that is not an option or its value. */
function command(args: string[]): string {
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "-c") i++;
    else if (!args[i]!.startsWith("-")) return args[i]!;
  }
  return args[0] ?? "";
}

export const execGit: GitRunner = (cwd, args, input, env) => {
  try {
    const stdout = execFileSync("git", args, {
      cwd,
      env: { ...gitEnv(), ...env },
      input,
      timeout: TIMEOUT_MS,
      maxBuffer: MAX_BUFFER,
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
    });
    return { status: 0, stdout, stderr: "" };
  } catch (e) {
    const err = e as NodeJS.ErrnoException & { status?: number | null; stdout?: Buffer; stderr?: Buffer; signal?: string | null };
    if (err.code === "ENOENT") throw new Error("git is required but was not found on PATH");
    if (err.code === "ETIMEDOUT" || err.signal === "SIGTERM") {
      throw new Error(`git ${command(args)} did not finish within ${TIMEOUT_MS / 1000} seconds`);
    }
    if (err.code === "ENOBUFS") throw new Error(`git ${command(args)} printed more output than dd-dev accepts`);
    return { status: err.status ?? 1, stdout: err.stdout ?? Buffer.alloc(0), stderr: err.stderr?.toString("utf8") ?? "" };
  }
};

let runner: GitRunner = execGit;
let checked = false;

/** For tests: replace the git runner; returns a function that restores the previous one. */
export function setGitRunner(next: GitRunner): () => void {
  const previous = runner;
  runner = next;
  checked = false;
  return () => {
    runner = previous;
    checked = false;
  };
}

/** Parses `git --version` output: "git version 2.54.0 (Apple Git-157)", "git version 2.47.1.windows.1". */
export function parseGitVersion(text: string): [number, number, number] | undefined {
  const m = /git version (\d+)\.(\d+)(?:\.(\d+))?/.exec(text);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)] : undefined;
}

function atLeast(v: [number, number, number], min: readonly [number, number, number]): boolean {
  for (let i = 0; i < 3; i++) if (v[i]! !== min[i]!) return v[i]! > min[i]!;
  return true;
}

function ensureVersion(cwd: string): void {
  if (checked) return;
  const r = runner(cwd, ["--version"]);
  const text = r.stdout.toString("utf8").trim();
  const v = r.status === 0 ? parseGitVersion(text) : undefined;
  if (!v) throw new Error(`cannot read the git version from "${text || r.stderr.trim()}"`);
  if (!atLeast(v, MIN_GIT)) throw new Error(`git ${MIN_GIT.join(".")} or later is required; found ${v.join(".")}`);
  checked = true;
}

/** Runs git in `cwd`; any non-zero exit is an error that names the command and git's message. */
export function git(cwd: string, args: string[], input?: Buffer, env?: Record<string, string>): Buffer {
  ensureVersion(cwd);
  const r = runner(cwd, args, input, env);
  if (r.status !== 0) {
    const detail = r.stderr.trim().split("\n")[0] ?? "";
    throw new Error(`git ${command(args)} failed${detail ? `: ${detail}` : ` with exit code ${r.status}`}`);
  }
  return r.stdout;
}

/** Runs git and returns the exit status instead of failing on a non-zero exit. */
export function gitStatus(cwd: string, args: string[]): GitResult {
  ensureVersion(cwd);
  return runner(cwd, args);
}

/** Splits NUL-terminated output into fields. */
export function nulFields(out: Buffer): string[] {
  const text = out.toString("utf8");
  const parts = text.split("\0");
  if (parts[parts.length - 1] === "") parts.pop();
  return parts;
}
