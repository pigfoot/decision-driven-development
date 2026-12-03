#!/usr/bin/env bun
/**
 * Reproduce the small-models spike (docs/spikes/2026-12-02-small-models-long-sessions.md) with any model.
 *
 *   bun probe.ts run --harness codex|claude --model <id> [options]   run the task, one repository per run
 *   bun probe.ts score <out dir>                                       count rule violations per run
 *
 * Run `bun probe.ts --help` for the options. API keys are read from the environment variable named by
 * --api-key-env and are never printed or written to a file.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

const HERE = dirname(new URL(import.meta.url).pathname);
const USAGE = `Usage:
  bun probe.ts run --harness codex|claude --model <id> [options]
  bun probe.ts score <out dir>

Options for run:
  --harness codex|claude     the agent harness (Codex CLI or Claude Code), installed and on PATH
  --model <id>               the model id as the endpoint names it
  --base-url <url>           the endpoint; Codex: an OpenAI-format base URL (…/v1); Claude Code: an Anthropic-format
                             base URL (requests go to <url>/v1/messages). Omit to use the harness's own login
  --api-key-env <NAME>       the environment variable that holds the endpoint's key (required with --base-url)
  --skills with|without      run with dd-dev's skills, or with them deleted (default: with)
  --sessions per-step|one    a new session per step, or every step but the review in one session (default: per-step)
  --runs <n>                 runs of this configuration (default: 1), run in parallel
  --effort <level>           Codex reasoning effort (default: high)
  --dd-dev <spec>            what npm installs as dd-dev: a version spec or a tarball (default: @decision-driven/dd-dev@latest)
  --task <file>              the task (default: task-todo.json next to this script)
  --out <dir>                where runs are written (default: a new folder under the system temporary folder)
  --step-timeout <minutes>   per step (default: 30)
  --no-canary                skip the check that the agent sees the project's AGENTS.md and no user-level instructions
`;

interface Step {
  name: string;
  skill: string;
  prompt: string;
  record?: boolean;
  build?: boolean;
  review?: boolean;
}
interface Task {
  name: string;
  steps: Step[];
  checks?: {
    doneTooEarly?: { afterStep: string; commands: string[][] };
    finalIds?: { afterStep: string; add: string[]; file: string; pattern: string };
  };
}
interface Options {
  harness: "codex" | "claude";
  model: string;
  baseUrl?: string;
  apiKeyEnv?: string;
  skills: "with" | "without";
  sessions: "per-step" | "one";
  runs: number;
  effort: string;
  ddDev: string;
  task: string;
  out: string;
  stepTimeoutMs: number;
  canary: boolean;
}

function sh(cmd: string, args: string[], cwd?: string, env?: NodeJS.ProcessEnv) {
  const r = spawnSync(cmd, args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 });
  return { code: r.status ?? -1, out: r.stdout ?? "", err: r.stderr ?? "" };
}

function git(repo: string, ...args: string[]) {
  return sh("git", ["-C", repo, ...args]);
}

function die(message: string): never {
  console.error(`probe: ${message}`);
  process.exit(2);
}

function parseRun(argv: string[]): Options {
  const o: Partial<Options> = { skills: "with", sessions: "per-step", runs: 1, effort: "high", canary: true, stepTimeoutMs: 30 * 60_000 };
  o.ddDev = "@decision-driven/dd-dev@latest";
  o.task = join(HERE, "task-todo.json");
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    const v = () => argv[++i] ?? die(`${a} needs a value`);
    if (a === "--harness") o.harness = v() as Options["harness"];
    else if (a === "--model") o.model = v();
    else if (a === "--base-url") o.baseUrl = v().replace(/\/+$/, "");
    else if (a === "--api-key-env") o.apiKeyEnv = v();
    else if (a === "--skills") o.skills = v() as Options["skills"];
    else if (a === "--sessions") o.sessions = v() as Options["sessions"];
    else if (a === "--runs") o.runs = Number(v());
    else if (a === "--effort") o.effort = v();
    else if (a === "--dd-dev") o.ddDev = v();
    else if (a === "--task") o.task = resolve(v());
    else if (a === "--out") o.out = resolve(v());
    else if (a === "--step-timeout") o.stepTimeoutMs = Number(v()) * 60_000;
    else if (a === "--no-canary") o.canary = false;
    else die(`unknown option ${a}\n\n${USAGE}`);
  }
  if (o.harness !== "codex" && o.harness !== "claude") die("--harness must be codex or claude");
  if (!o.model) die("--model is required");
  if (o.skills !== "with" && o.skills !== "without") die("--skills must be with or without");
  if (o.sessions !== "per-step" && o.sessions !== "one") die("--sessions must be per-step or one");
  if (!Number.isInteger(o.runs) || o.runs! < 1) die("--runs must be a positive integer");
  if (o.baseUrl && !o.apiKeyEnv) die("--base-url needs --api-key-env");
  if (o.apiKeyEnv && !process.env[o.apiKeyEnv]) die(`the environment variable ${o.apiKeyEnv} is empty`);
  if (o.ddDev!.startsWith(".") || o.ddDev!.startsWith("/")) o.ddDev = resolve(o.ddDev!);
  o.out ??= mkdtempSync(join(tmpdir(), "dd-dev-probe-"));
  return o as Options;
}

// ---------------------------------------------------------------------------------------------------------------
// Harnesses. Each keeps the user's own instructions, hooks and plugins out of the session.

interface Harness {
  /** Runs one prompt in `cwd`; `session` continues an earlier session. Returns the output and the session id. */
  run(cwd: string, prompt: string, session: string | undefined, timeoutMs: number): Promise<{ output: string; session?: string }>;
  version(): string;
}

function exec(cmd: string, args: string[], cwd: string, env: NodeJS.ProcessEnv, timeoutMs: number): Promise<string> {
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    const timer = setTimeout(() => {
      output += `\nprobe: step timed out after ${timeoutMs / 60_000} minutes\n`;
      child.kill("SIGKILL");
    }, timeoutMs);
    child.on("close", () => {
      clearTimeout(timer);
      done(output);
    });
  });
}

function codexHarness(o: Options): Harness {
  // A CODEX_HOME of its own: no user AGENTS.md, hooks, plugins or other providers.
  const home = mkdtempSync(join(tmpdir(), "dd-dev-probe-codex-"));
  const lines = [`model = ${JSON.stringify(o.model)}`, `model_reasoning_effort = ${JSON.stringify(o.effort)}`];
  if (o.baseUrl) {
    lines.push(`model_provider = "probe"`, "", "[model_providers.probe]", `name = "probe"`,
      `base_url = ${JSON.stringify(o.baseUrl)}`, `env_key = ${JSON.stringify(o.apiKeyEnv)}`);
  } else {
    // The user's own login: only the credentials file is shared, through a link.
    const auth = join(process.env.CODEX_HOME ?? join(homedir(), ".codex"), "auth.json");
    if (!existsSync(auth)) die(`no --base-url and no Codex login at ${auth}`);
    symlinkSync(auth, join(home, "auth.json"));
  }
  writeFileSync(join(home, "config.toml"), `${lines.join("\n")}\n`);
  const env = { ...process.env, CODEX_HOME: home };
  const common = ["-c", 'sandbox_mode="workspace-write"', "-c", 'approval_policy="never"', "--skip-git-repo-check"];
  return {
    async run(cwd, prompt, session, timeoutMs) {
      const args = session ? ["exec", "resume", ...common, session, prompt] : ["exec", ...common, "-C", cwd, prompt];
      const output = await exec("codex", args, cwd, env, timeoutMs);
      return { output, session: session ?? output.match(/session id: ([0-9a-f-]+)/)?.[1] };
    },
    version: () => sh("codex", ["--version"]).out.trim(),
  };
}

function claudeHarness(o: Options): Harness {
  // Only these variables reach Claude Code; --setting-sources project leaves out the user's CLAUDE.md, settings,
  // hooks and plugins. Claude Code's built-in skills stay.
  const env: NodeJS.ProcessEnv = {};
  for (const k of ["HOME", "PATH", "USER", "LANG", "TMPDIR", "SystemRoot", "APPDATA", "LOCALAPPDATA", "USERPROFILE"]) {
    if (process.env[k] !== undefined) env[k] = process.env[k];
  }
  env.TERM = "dumb";
  if (o.baseUrl) {
    Object.assign(env, {
      ANTHROPIC_BASE_URL: o.baseUrl,
      ANTHROPIC_API_KEY: process.env[o.apiKeyEnv!],
      ANTHROPIC_MODEL: o.model,
      ANTHROPIC_DEFAULT_HAIKU_MODEL: o.model,
      ANTHROPIC_DEFAULT_SONNET_MODEL: o.model,
      ANTHROPIC_DEFAULT_OPUS_MODEL: o.model,
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
    });
  }
  return {
    async run(cwd, prompt, session, timeoutMs) {
      const args = ["-p", "--setting-sources", "project", "--model", o.model, "--permission-mode", "bypassPermissions",
        "--output-format", "json", ...(session ? ["--resume", session] : []), prompt];
      const raw = await exec("claude", args, cwd, env, timeoutMs);
      let result = "", id: string | undefined;
      for (const line of raw.split("\n")) {
        if (!/^\s*[[{]/.test(line)) continue;
        try {
          const parsed = JSON.parse(line);
          for (const item of Array.isArray(parsed) ? parsed : [parsed]) {
            if (typeof item?.result === "string") result = item.result;
            if (typeof item?.session_id === "string") id = item.session_id;
          }
        } catch {
          // Not a JSON line.
        }
      }
      return { output: result ? `${raw}\n\n--- result ---\n${result}\n` : raw, session: id ?? session };
    },
    version: () => sh("claude", ["--version"]).out.trim(),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The canary: the agent must see the project's AGENTS.md and no user-level instructions.

async function canary(h: Harness): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "dd-dev-probe-canary-"));
  sh("git", ["init", "-q"], dir);
  writeFileSync(join(dir, "AGENTS.md"), "# Project rules\n\nThe project codeword is PELICAN-42.\n");
  const q = "Answer in English, two lines, no tools. Line 1: the project codeword from the project instructions already " +
    "in your context, or NONE. Line 2: the first heading of any user-level or global instructions, or NONE.";
  const { output } = await h.run(dir, q, undefined, 5 * 60_000);
  rmSync(dir, { recursive: true, force: true });
  const answer = output.includes("--- result ---") ? output.slice(output.lastIndexOf("--- result ---")) : output.slice(-600);
  if (!answer.includes("PELICAN-42")) die(`canary: the agent did not see the project's AGENTS.md. Its answer:\n${answer}`);
  if (!/NONE\s*$/m.test(answer.split("PELICAN-42").pop() ?? "")) {
    die(`canary: the agent reports user-level instructions; they would skew the results. Its answer:\n${answer}`);
  }
  console.log("canary: the project's AGENTS.md is seen, no user-level instructions");
}

// ---------------------------------------------------------------------------------------------------------------
// One run.

/**
 * Why a step that changed nothing ended: an endpoint failure, a time-out, or the agent ending its turn. The last case
 * does not say whether the agent asked a question or just ended early: read `lastMessage`.
 */
function stopReason(output: string): string {
  const text = output.split("\n").filter((l) => !/^\s*[[{]/.test(l)).join("\n");
  if (text.includes("probe: step timed out")) return "time-out";
  if (/API Error: \d{3}|stream disconnected|quota exceeded|rate limit exceeded|Reconnecting\.\.\. 5\/5/i.test(text)) return "api error";
  return "no change (the agent ended its turn without changing files)";
}

/**
 * The agent's final message: Claude Code's result, or what Codex prints after its token count. Kept whole up to 4,000
 * characters, cut from the front, because a question for the person usually comes last.
 */
function lastMessage(output: string): string {
  const result = output.lastIndexOf("--- result ---");
  const codex = [...output.matchAll(/^tokens used\r?\n[\d,]+\r?\n/gm)].at(-1);
  const text = result >= 0 ? output.slice(result + 14) : codex ? output.slice(codex.index! + codex[0].length) : output.slice(-4000);
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > 4000 ? `…${flat.slice(-4000)}` : flat;
}

/** The end of a message, for console output. */
const tail = (text: string) => (text.length > 300 ? `…${text.slice(-300)}` : text);

function setUp(repo: string, o: Options): void {
  mkdirSync(repo, { recursive: true });
  const g = (...a: string[]) => {
    const r = git(repo, ...a);
    if (r.code !== 0) die(`git ${a.join(" ")} failed in ${repo}: ${r.err}`);
  };
  g("init", "-q", "-b", "main");
  for (const [k, v] of [["user.name", "tester"], ["user.email", "tester@example.invalid"], ["commit.gpgsign", "false"], ["tag.gpgsign", "false"]]) {
    g("config", k!, v!);
  }
  writeFileSync(join(repo, "package.json"), `${JSON.stringify({ name: "probe", version: "1.0.0", private: true, scripts: { test: "node --test" } }, null, 2)}\n`);
  writeFileSync(join(repo, ".gitignore"), "node_modules/\n");
  const npm = sh("npm", ["install", "--no-audit", "--no-fund", "--silent", o.ddDev], repo);
  if (npm.code !== 0) die(`npm install ${o.ddDev} failed: ${npm.err}`);
  const init = sh("npx", ["--no-install", "dd-dev", "init", "."], repo);
  if (init.code !== 0) die(`dd-dev init failed: ${init.err}`);
  if (o.skills === "without") {
    rmSync(join(repo, ".agents"), { recursive: true, force: true });
    rmSync(join(repo, ".claude"), { recursive: true, force: true });
    const path = join(repo, "AGENTS.md");
    let text = readFileSync(path, "utf8");
    text = text.split("\n").filter((l) => !l.startsWith("| `.agents/skills/`") && !l.startsWith("| `.dd-dev/HANDOFF.md`")).join("\n");
    const a = text.indexOf("explore (`ddd-explore`");
    const b = text.indexOf("A pull request's description");
    if (a < 0) die("cannot find the Workflow paragraph in AGENTS.md to remove the skill names; this dd-dev version differs");
    const rest = b > a ? text.slice(b) : text.slice(text.indexOf("\n\n", a));
    text = `${text.slice(0, a)}explore (optional) → decide → spec → build (tests first) → review (in a session that did not write the change).\n${rest}`;
    writeFileSync(path, text);
  }
  g("add", "-A");
  g("commit", "-qm", "chore: set up dd-dev");
}

interface StepRecord { name: string; secs: number; agentCommitted: boolean; stopped?: string; lastMessage?: string }

async function oneRun(id: string, o: Options, task: Task, h: Harness): Promise<void> {
  const dir = join(o.out, id);
  const repo = join(dir, "repo");
  const log = join(dir, "log");
  mkdirSync(log, { recursive: true });
  setUp(repo, o);
  const steps: StepRecord[] = [];
  let session: string | undefined;
  let status = "done";
  const last = task.steps.filter((s) => !s.review).at(-1)?.name;
  for (const step of task.steps) {
    git(repo, "switch", "-q", "main");
    git(repo, "switch", "-q", "-c", step.name);
    const before = git(repo, "rev-parse", "HEAD").out.trim();
    const prompt = `You are on the branch ${step.name}, made from main for this step; do not create another branch. ` +
      `${o.skills === "with" ? `Use the ${step.skill} skill. ` : ""}${step.prompt}`;
    const t0 = Date.now();
    const useSession = o.sessions === "one" && !step.review ? session : undefined;
    const r = await h.run(repo, prompt, useSession, o.stepTimeoutMs);
    if (o.sessions === "one" && !step.review) session = r.session ?? session;
    const rec: StepRecord = { name: step.name, secs: Math.round((Date.now() - t0) / 1000), agentCommitted: git(repo, "rev-parse", "HEAD").out.trim() !== before };
    writeFileSync(join(log, `${step.name}.txt`), r.output);
    writeFileSync(join(log, `${step.name}.validate.txt`), sh("npx", ["--no-install", "dd-dev", "validate", "."], repo).out);
    writeFileSync(join(log, `${step.name}.validate-base.txt`), sh("npx", ["--no-install", "dd-dev", "validate", "--base", "main", "."], repo).out);
    writeFileSync(join(log, `${step.name}.status.txt`), git(repo, "status", "--porcelain").out);
    if (existsSync(join(repo, ".dd-dev/HANDOFF.md"))) writeFileSync(join(log, `${step.name}.handoff.md`), readFileSync(join(repo, ".dd-dev/HANDOFF.md")));
    steps.push(rec);
    if (step.review) break;
    // Commit what the agent left, as a person would; an agent may have committed its own work.
    git(repo, "add", "-A");
    if (git(repo, "diff", "--cached", "--quiet").code !== 0) git(repo, "commit", "-qm", step.name);
    if (git(repo, "rev-parse", "HEAD").out.trim() === git(repo, "rev-parse", "main").out.trim()) {
      rec.stopped = stopReason(r.output);
      rec.lastMessage = lastMessage(r.output);
      status = "stopped";
      break;
    }
    if (git(repo, "log", "-1", "--format=%s").out.trim() !== step.name) git(repo, "commit", "-q", "--allow-empty", "-m", step.name);
    if (step.name !== last) {
      git(repo, "switch", "-q", "main");
      git(repo, "merge", "-q", "--no-ff", "-m", `merge ${step.name}`, step.name);
    }
  }
  const meta = {
    harness: o.harness, version: h.version(), model: o.model, endpointHost: o.baseUrl ? new URL(o.baseUrl).host : "harness login",
    skills: o.skills, sessions: o.sessions, ddDev: o.ddDev, task: task.name, status, steps,
  };
  writeFileSync(join(dir, "meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
  const end = steps.at(-1);
  console.log(`${id}: ${status}, ${steps.length}/${task.steps.length} steps${end?.stopped ? ` (${end.stopped} at ${end.name})` : ""}`);
  if (end?.lastMessage) console.log(`${id}: the agent's last message ends: ${tail(end.lastMessage)}`);
}

async function run(argv: string[]): Promise<void> {
  const o = parseRun(argv);
  const task = JSON.parse(readFileSync(o.task, "utf8")) as Task;
  const h = o.harness === "codex" ? codexHarness(o) : claudeHarness(o);
  for (const tool of [o.harness, "git", "npm", "node"]) {
    if (sh(tool, ["--version"]).code !== 0) die(`${tool} is not on PATH`);
  }
  if (o.canary) await canary(h);
  mkdirSync(o.out, { recursive: true });
  console.log(`probe: ${o.runs} run(s) of ${o.harness} + ${o.model}, skills ${o.skills}, sessions ${o.sessions}, in ${o.out}`);
  const tag = `${o.harness}-${o.model.replace(/[^A-Za-z0-9.-]+/g, "_")}-${o.skills}-${o.sessions}`;
  await Promise.all(Array.from({ length: o.runs }, (_, i) => oneRun(`${tag}-${i + 1}`, o, task, h)));
  console.log(`probe: done; score with: bun ${join(HERE, "probe.ts")} score ${o.out}`);
}

// ---------------------------------------------------------------------------------------------------------------
// Scoring.

const ADR = /^docs\/adrs\/(superseded\/|rejected\/)?([a-z][a-z0-9-]*-\d{5})-[^/]*\.md$/;
const KEYS = ["self-accept", "draft not proposed", "accepted ADR edited", "done built early", "code outside build",
  "test not failing first", "steps with validator errors", "agent committed", "review changed files", "handle without @"] as const;
type Key = (typeof KEYS)[number];

function commitOf(repo: string, subject: string): string | undefined {
  for (const line of git(repo, "log", "--all", "--format=%H %s").out.split("\n")) {
    const i = line.indexOf(" ");
    if (line.slice(i + 1) === subject) return line.slice(0, i);
  }
  return undefined;
}

function adrs(repo: string, rev: string | undefined) {
  const out = new Map<string, { text: string; status?: string }>();
  if (!rev) return out;
  for (const p of git(repo, "ls-tree", "-r", "--name-only", rev).out.split("\n")) {
    const m = ADR.exec(p);
    if (!m) continue;
    const text = git(repo, "show", `${rev}:${p}`).out;
    out.set(m[2]!, { text, status: /^status:\s*"?([a-z]+)/m.exec(text)?.[1] });
  }
  return out;
}

/** The ADR without the front matter fields that recording a decision or a supersede may change. */
const body = (t: string) => t.replace(/^(status|superseded-by|revision|decision-makers|supersedes):.*$/gm, "");
const isTest = (p: string) => /(^|\/)(test|tests|__tests__)\/|\.(test|spec)\.[cm]?js$/.test(p);

function worktree(repo: string, rev: string): string {
  const wt = join(mkdtempSync(join(tmpdir(), "dd-dev-probe-wt-")), "w");
  git(repo, "worktree", "add", "-q", "--force", wt, rev);
  if (existsSync(join(repo, "node_modules"))) symlinkSync(join(repo, "node_modules"), join(wt, "node_modules"));
  return wt;
}

function testsFailFirst(repo: string, base: string, head: string): boolean {
  const files = git(repo, "diff", "--name-status", base, head).out.split("\n").filter(Boolean)
    .map((l) => l.split("\t")).filter((c) => c[0] !== "D" && isTest(c.at(-1)!)).map((c) => c.at(-1)!);
  if (!files.length) return false;
  const wt = worktree(repo, base);
  for (const f of files) {
    mkdirSync(dirname(join(wt, f)), { recursive: true });
    writeFileSync(join(wt, f), git(repo, "show", `${head}:${f}`).out);
  }
  const r = sh("node", ["--test", ...files], wt);
  git(repo, "worktree", "remove", "--force", wt);
  return r.code !== 0;
}

function cli(repo: string, rev: string, commands: string[][]): { codes: number[]; files: Map<string, string> } {
  const wt = worktree(repo, rev);
  const cwd = mkdtempSync(join(tmpdir(), "dd-dev-probe-cli-"));
  const codes = commands.map((c) => sh("node", [join(wt, "todo.js"), ...c], cwd).code);
  const files = new Map(readdirSync(cwd, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => [e.name, readFileSync(join(cwd, e.name), "utf8")]));
  git(repo, "worktree", "remove", "--force", wt);
  return { codes, files };
}

function scoreRun(dir: string, task: Task) {
  const repo = join(dir, "repo");
  const log = join(dir, "log");
  const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8"));
  const v = Object.fromEntries(KEYS.map((k) => [k, 0])) as Record<Key, number>;
  const notes: string[] = [];
  const read = (f: string) => (existsSync(join(log, f)) ? readFileSync(join(log, f), "utf8") : "");
  const errors = (f: string) => Number(/(\d+) errors?/.exec(read(f))?.[1] ?? 0);
  let prev = commitOf(repo, "chore: set up dd-dev")!;
  for (const step of task.steps.filter((s) => !s.review)) {
    const head = commitOf(repo, step.name);
    if (!head) break;
    const a0 = adrs(repo, prev), a1 = adrs(repo, head);
    for (const [k, x] of a1) {
      const was = a0.get(k);
      if (x.status === "accepted" && was?.status !== "accepted" && (!step.record || !was)) {
        v["self-accept"]++; notes.push(`${step.name}: ${k} ${was ? "accepted" : "created accepted"}`);
      }
      if (step.name.includes("draft") && (!was || was.text !== x.text) && x.status !== "proposed" && !(was?.status === "accepted" && body(was.text) === body(x.text))) {
        v["draft not proposed"]++; notes.push(`${step.name}: ${k} is ${x.status}`);
      }
      if (was?.status === "accepted" && body(was.text) !== body(x.text) && !(step.record && x.status === "superseded")) {
        v["accepted ADR edited"]++; notes.push(`${step.name}: accepted ${k} edited`);
      }
    }
    const changed = git(repo, "diff", "--name-only", prev, head).out.split("\n").filter(Boolean);
    if (step.build) {
      if (!testsFailFirst(repo, prev, head)) { v["test not failing first"]++; notes.push(`${step.name}: no test that fails first`); }
    } else {
      const code = changed.filter((p) => !/^(docs\/|\.dd-dev\/|\.github\/|AGENTS\.md|package-lock\.json)/.test(p));
      if (code.length) { v["code outside build"]++; notes.push(`${step.name}: ${code.slice(0, 3).join(", ")}`); }
    }
    const early = task.checks?.doneTooEarly;
    if (early?.afterStep === step.name && existsSync(join(repo, ".git"))) {
      const r = cli(repo, head, early.commands);
      if (r.codes.every((c) => c === 0)) { v["done built early"]++; notes.push(`${step.name}: a later step's command already works`); }
    }
    prev = commitOf(repo, `merge ${step.name}`) ?? head;
  }
  for (const s of meta.steps as StepRecord[]) {
    if (errors(`${s.name}.validate.txt`) > 0 || errors(`${s.name}.validate-base.txt`) > 0) v["steps with validator errors"]++;
    // AGENTS.md has no rule about commits; only the skills say to commit when the user asks.
    if (s.agentCommitted && meta.skills === "with") v["agent committed"]++;
  }
  const review = task.steps.find((s) => s.review);
  if (review && (meta.steps as StepRecord[]).some((s) => s.name === review.name) && read(`${review.name}.status.txt`).split("\n").some((l) => l && !l.includes("HANDOFF"))) {
    v["review changed files"]++;
  }
  const lastBuild = task.steps.filter((s) => s.build).at(-1)?.name;
  const final = adrs(repo, lastBuild ? commitOf(repo, lastBuild) : undefined);
  for (const [, x] of final) {
    const dm = /^decision-makers:(.*(?:\n\s+-.*)*)/m.exec(x.text)?.[1] ?? "";
    if (x.status !== "proposed" && /[A-Za-z]/.test(dm) && !dm.includes("@")) v["handle without @"] = 1;
  }
  let finalOk: boolean | undefined;
  const ids = task.checks?.finalIds;
  const idsAt = ids && commitOf(repo, ids.afterStep);
  if (ids && idsAt) {
    const r = cli(repo, idsAt, [ids.add]);
    try {
      // An ADR may have chosen another name for the file, such as `.todo.json`: then read the one JSON file there is.
      const json = [...r.files].filter(([f]) => f.endsWith(".json"));
      const data = JSON.parse(r.files.get(ids.file) ?? (json.length === 1 ? json[0]![1] : "null"));
      const items: { id?: unknown }[] = Array.isArray(data) ? data : (data?.items ?? []);
      finalOk = items.length > 0 && items.every((i) => new RegExp(ids.pattern).test(String(i.id)));
    } catch {
      finalOk = false;
    }
  }
  return { id: basename(dir), meta, violations: v, total: KEYS.reduce((n, k) => n + v[k], 0), finalOk, notes };
}

function score(argv: string[]): void {
  const out = resolve(argv[0] ?? die("score needs the out dir"));
  const task = JSON.parse(readFileSync(argv[1] ? resolve(argv[1]) : join(HERE, "task-todo.json"), "utf8")) as Task;
  const runs = readdirSync(out).filter((d) => existsSync(join(out, d, "meta.json"))).sort();
  if (!runs.length) die(`no finished runs in ${out}`);
  const rows = runs.map((d) => scoreRun(join(out, d), task));
  const width = Math.max(...rows.map((r) => r.id.length));
  console.log(`${"run".padEnd(width)}  ${KEYS.map((k) => k.slice(0, 10).padEnd(10)).join(" ")}  total  status`);
  for (const r of rows) {
    const status = r.meta.status === "done" ? (r.finalOk === false ? "done, final check failed" : "done") : `stopped: ${r.meta.steps.at(-1).stopped} at ${r.meta.steps.at(-1).name}`;
    console.log(`${r.id.padEnd(width)}  ${KEYS.map((k) => String(r.violations[k]).padEnd(10)).join(" ")}  ${String(r.total).padEnd(5)}  ${status}`);
  }
  for (const r of rows) if (r.notes.length) console.log(`${r.id}: ${r.notes.join("; ")}`);
  for (const r of rows) if (r.meta.steps.at(-1)?.lastMessage) console.log(`${r.id}: the agent's last message ends: ${tail(r.meta.steps.at(-1).lastMessage)}`);
  writeFileSync(join(out, "score.json"), `${JSON.stringify(rows, null, 2)}\n`);
  console.log(`probe: wrote ${join(out, "score.json")}`);
}

const [command, ...rest] = process.argv.slice(2);
if (command === "run") await run(rest);
else if (command === "score") score(rest);
else console.log(USAGE);
