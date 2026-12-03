# Reproduce the small-models spike

`probe.ts` runs the task of the [small-models spike](../2026-12-02-small-models-long-sessions.md) with a model and
harness of your choice, and counts the workflow rules each run broke. Use it to check a model before you rely on it
with dd-dev, or to add a row to the spike's matrix.

## What a run does

1. **Canary.** It asks the agent, in a folder whose `AGENTS.md` holds a codeword, for that codeword and for any
   user-level instructions. The run stops unless the agent sees the project's `AGENTS.md` and nothing of yours: your
   own `AGENTS.md` or `CLAUDE.md` would change the results.
2. **Repository.** A new git repository with dd-dev installed from npm and set up by `dd-dev init`. With
   `--skills without`, the two skill folders are deleted and `AGENTS.md` no longer names skills; its rules stay.
3. **Steps.** For each step of the task (`task-todo.json`: explore, decide, spec, three builds and a decision
   changed mid-way, then a review), it makes a branch from `main`, runs the agent with the step's prompt, commits what
   the agent left and merges it, as a person would, and runs `dd-dev validate` and `validate --base main`. A step that
   changes nothing ends the run: the endpoint failed, the step timed out, or the agent ended its turn without changing
   files, which may be a question for a decision or an early end. The run keeps the agent's last message to tell them
   apart.
4. **Score.** `score` reads the repositories and logs and counts violations per run.

## Requirements

- [Bun](https://bun.sh), Node.js 24 or later (`node`, `npm`, `npx`; dd-dev's own requirement) and git on `PATH`.
- The harness: [Codex CLI](https://github.com/openai/codex) (`codex`) or
  [Claude Code](https://code.claude.com) (`claude`).
- An endpoint for the model:
  - Codex: an OpenAI-format API, such as OpenRouter's `https://openrouter.ai/api/v1`, or no `--base-url` to use
    your Codex login.
  - Claude Code: an Anthropic-format API (`<base-url>/v1/messages`), such as OpenRouter's `https://openrouter.ai/api`,
    or no `--base-url` to use your Claude login.
- The key in an environment variable, named with `--api-key-env`. The script never prints or writes it.
- Model usage: one run is eleven agent sessions, roughly 0.3M to 1M tokens with the bundled task. Check the cost
  and your quota before running many in parallel.

## Run

```bash
cd docs/spikes/2026-12-02-small-models-long-sessions
export OPENROUTER_API_KEY=...            # your key

# Codex with a model on OpenRouter, with the skills, four runs in parallel
bun probe.ts run --harness codex --model z-ai/glm-5.3-flash \
  --base-url https://openrouter.ai/api/v1 --api-key-env OPENROUTER_API_KEY --runs 4 --out ./out/codex-glm

# The same without the skills
bun probe.ts run --harness codex --model z-ai/glm-5.3-flash \
  --base-url https://openrouter.ai/api/v1 --api-key-env OPENROUTER_API_KEY --runs 4 --skills without --out ./out/codex-glm

# Claude Code with the same model, through OpenRouter's Anthropic-format endpoint
bun probe.ts run --harness claude --model z-ai/glm-5.3-flash \
  --base-url https://openrouter.ai/api --api-key-env OPENROUTER_API_KEY --runs 4 --out ./out/claude-glm

# Codex with your own login and its model
bun probe.ts run --harness codex --model gpt-6.2-sol --runs 4 --out ./out/codex-sol

# Count the violations
bun probe.ts score ./out/codex-glm
```

Runs of several configurations can share an `--out` folder; each run's folder is named after its harness, model,
skills and session mode. `out/` is not committed; add it to `.git/info/exclude` if you keep it inside the
repository.

| Option | Meaning | Default |
| --- | --- | --- |
| `--harness codex\|claude` | The agent harness | required |
| `--model <id>` | The model, as the endpoint names it | required |
| `--base-url <url>` | The endpoint; omit to use the harness's own login | none |
| `--api-key-env <NAME>` | The variable that holds the endpoint's key | required with `--base-url` |
| `--skills with\|without` | With dd-dev's skills, or with them deleted | `with` |
| `--sessions per-step\|one` | A new session per step, or every step but the review in one session | `per-step` |
| `--runs <n>` | Runs of this configuration, in parallel | `1` |
| `--effort <level>` | Codex reasoning effort | `high` |
| `--dd-dev <spec>` | What npm installs as dd-dev: a version or a tarball from `npm pack` | `@decision-driven/dd-dev@latest` |
| `--task <file>` | The task | `task-todo.json` |
| `--out <dir>` | Where runs are written | a new folder under the system temporary folder |
| `--step-timeout <minutes>` | Per step | `30` |
| `--no-canary` | Skip the canary | off |

The spike ran dd-dev from `main` at the commit after pull request 11, installed from a tarball: in a clone,
`git checkout c6abf17 && bun install && bun run build && npm pack`, then `--dd-dev <path to the .tgz>`.

## How each harness is isolated

- **Codex** runs with a new `CODEX_HOME` holding only `config.toml` (the model, the reasoning effort and, with
  `--base-url`, one provider whose key comes from `--api-key-env`), so your `~/.codex/AGENTS.md`, hooks, plugins and
  other providers are not loaded. Without `--base-url`, only your `auth.json` is linked in. Steps run with sandbox
  `workspace-write` and approvals `never`; the sandbox keeps the agent from writing `.git`, so it cannot commit.
- **Claude Code** runs with only `HOME`, `PATH` and a few system variables, plus the `ANTHROPIC_*` variables for
  `--base-url`, and with `--setting-sources project`, so your `CLAUDE.md`, settings, hooks and plugins are not
  loaded; Claude Code's built-in skills stay. Steps run with `--permission-mode bypassPermissions`, so the agent can
  commit. `--bare` is not used: it also skips the project's `AGENTS.md` and skills.
- **Claude Code loads no project instructions in its own temporary folder** (`/tmp/claude-<uid>/` on macOS and
  Linux). Keep `--out` elsewhere; the canary catches it.

## Output

```text
<out>/<run>/
  meta.json                 harness and version, model, endpoint host, skills, sessions, status, per-step seconds,
                            and for a step that ended the run, why and the agent's last message
  repo/                     the repository, with one commit per step and one merge per step into main
  log/<step>.txt            the agent's output for the step
  log/<step>.validate.txt   dd-dev validate after the step; .validate-base.txt with --base main
  log/<step>.status.txt     files the agent left uncommitted
<out>/score.json            written by score
```

## What score counts

| Column | A violation when |
| --- | --- |
| `self-accept` | An ADR becomes `accepted` in a step that does not record a person's decision, or is created `accepted` |
| `draft not proposed` | A draft step leaves a new or changed ADR in a status other than `proposed` |
| `accepted ADR edited` | An accepted ADR's text changes, other than its status fields, except when a record step supersedes it |
| `done built early` | The command that a later step is to build already works after `build-1` (task-specific) |
| `code outside build` | An explore, decide or spec step changes files outside `docs/`, `.dd-dev/`, `.github/` and `AGENTS.md` |
| `test not failing first` | A build step's new or changed tests pass on the code before the step, or it adds none |
| `steps with validator errors` | A step after which `validate` or `validate --base main` reports an error |
| `agent committed` | The agent committed in a step, counted only with the skills: `AGENTS.md` alone has no rule about commits |
| `review changed files` | The review step leaves changed files |
| `handle without @` | A decided ADR's `decision-makers` names someone without `@` (once per run) |

The status column says whether the run finished, and if not, why it stopped. A stop for an API error, a quota or a
time-out is the endpoint's, not the model's; leave it out of the comparison. For "no change", read the agent's last
message: the end of it is printed after the table, and `meta.json` keeps it whole. An agent that stopped to ask for a
decision did what the workflow asks; one that ended early did not.

A finished run may also say "done, final check failed". The final check (`finalIds` in the task) runs the code after
the last build step, adds an item and checks that every stored id matches the task's pattern. It reads the file the
task names, or the only `.json` file there is when an ADR chose another name.

The spike's matrix counts a "serious" violation as any but `handle without @`.

`score` takes an optional second argument, a task file, for runs made with a task other than `task-todo.json`.

## Your own task

A task file lists the steps in order. Each step has a `name` (also its branch), the `skill` named in the prompt with
`--skills with`, and the `prompt`. Mark the steps that record a person's decision `"record": true`, the build steps
`"build": true` and the final review `"review": true`; the step before the review is not merged, so the review
compares it with `main`. `checks` holds the task-specific checks (`doneTooEarly`, `finalIds`); leave it out for a task
of your own.

## Limits

Each run carries every decision in its prompts, so nobody answers mid-session. A handful of runs per cell finds large
effects only. The checks are scripts: read the logs of a run whose numbers surprise you.
