# Brief: how `init` takes answers, and the profile question

* **Date:** 2026-12-02
* **Status:** explore output, paused. Decisions marked "decided by @pigfoot" were made in this step's conversation and
  still need their ADRs; the rest are open.
* **Outcome so far (2026-12-02):** the [small-models spike](../../spikes/2026-12-02-small-models-long-sessions.md)
  found no evidence that a session per step helps, and evidence that the skills reduce a small model's rule
  violations while not guaranteeing them. Whether the lite profile, and with it the profile question, is built is not
  decided yet.

## Problem

ADR-shared-00016 chose one skill set with two profiles: **frontier**, where `AGENTS.md` holds the rules and the skills
are used on demand, and **lite**, for Flash-tier and smaller models, where `AGENTS.md` also tells the agent to run one
skill per session and start each session from the previous step's handoff. The profiles differ in `AGENTS.md` and in
the review defaults. The concept brief has `init` ask for the profile and the co-owners, and run non-interactively with
`--yes` and `--config` ([concept brief, What init writes](../dd-dev/concepts_brief.md)). Today `init` asks nothing: it
takes `--process-adrs`, `--dry-run` and a path (spec:init). Three things are missing:

1. **How answers come in**: flags, prompts, an answers file, and what happens without a terminal. `init` is often run
   by an agent through a shell tool. There a naive prompt either waits for ever or, worse, ends with exit 0 having
   written nothing (see [The cost of a prompt](#the-cost-of-a-prompt)).
2. **How `upgrade` learns them later.** `upgrade` tells an unedited team file from an edited one by running the pinned
   version's `init` again and comparing (ADR-init-00005). Any answer that changes what `init` writes must be known, or
   tried, when the pinned version runs.
3. **The lite profile itself.** Lite has not been run with a small model (ADR-shared-00016's Confirmation says
   "Not yet").

## Goal

One mechanism for every `init` answer, now and later (profile now; co-owners, harnesses and paths later), that works
for a person at a terminal and for an agent or CI without one, and keeps `init`'s output a function of its version and
options (ADR-init-00002). Built now: the profile only. How `upgrade` recovers answers is a separate question, below,
because what works for a two-valued answer does not work for a free-text one.

## Research

### How other tools take answers

| Tool | Answers | Without a terminal, or a value missing | Source |
| --- | --- | --- | --- |
| `gh` | Flags; prompts only when stdin and stdout are TTYs and prompting is not disabled (`GH_PROMPT_DISABLED`, `gh config set prompt disabled`) | Fails instead of prompting: `gh repo create` with no argument says "at least one argument required in non-interactive mode"; `gh pr create` asks for `--title` and `--body` | [S] [iostreams.go](https://github.com/cli/cli/blob/88e8d7abc3e5b1429f05d6902e7da61b91f23f1b/pkg/iostreams/iostreams.go#L276-L282), [repo create](https://github.com/cli/cli/blob/88e8d7abc3e5b1429f05d6902e7da61b91f23f1b/pkg/cmd/repo/create/create.go#L126-L135), [pr create](https://github.com/cli/cli/blob/88e8d7abc3e5b1429f05d6902e7da61b91f23f1b/pkg/cmd/pr/create/create.go#L354-L356) |
| `create-vite` | `--template`, `--no-interactive`; interactive by default when stdin is a TTY | Uses defaults (`vanilla-ts`). When interactive and it detects an agent, it prints the one-line non-interactive command | [S] [index.ts](https://github.com/vitejs/vite/blob/612f9d190cdb87b5efcfd86851e965498c8632c4/packages/create-vite/src/index.ts#L487-L494) |
| spec-kit `specify init` | `--integration`, `--non-interactive`; prompts only when stdin is a TTY. A code comment says agent harnesses "often allocate a PTY (so isatty() is True) but cannot send arrow-key input", which used to hang | Defaults (GitHub Copilot) with "Non-interactive session detected: defaulting to …"; writes the answers to `.specify/init-options.json`, which later commands read | [S] [command_init.py](https://github.com/github/spec-kit/blob/eab9f1649e25a3c73bbe3e58d4de6028c5875daf/src/specify_cli/command_init.py#L574-L580), [_init_options.py](https://github.com/github/spec-kit/blob/eab9f1649e25a3c73bbe3e58d4de6028c5875daf/src/specify_cli/_init_options.py) |
| OpenSpec `openspec init` | `--tools`, `--profile`, `--no-interactive`; interactive only when stdin is a TTY, `CI` is unset and `OPEN_SPEC_INTERACTIVE` is not `0` | Detected tools, else fails naming `--tools` | [S] [interactive.ts](https://github.com/Fission-AI/OpenSpec/blob/5ef1c351f2e66fff6a15a39d61b352746afd57b0/src/utils/interactive.ts), [init.ts](https://github.com/Fission-AI/OpenSpec/blob/5ef1c351f2e66fff6a15a39d61b352746afd57b0/src/core/init.ts#L820-L852) |
| `terraform init` | `-input=false` / `TF_INPUT=0` | Fails when input is needed | [S] [terraform init](https://developer.hashicorp.com/terraform/cli/commands/init) |
| `cargo init` | Flags and Cargo config only | No prompts documented | [S] [cargo init](https://doc.rust-lang.org/cargo/commands/cargo-init.html) |

Guidance: prompt only when stdin is a TTY, always allow a flag instead, offer `--no-input`, and never require a prompt
([S] [clig.dev](https://clig.dev/)); "ensure that args or flags can always be provided to bypass the prompt"
([S] [Heroku CLI style guide](https://devcenter.heroku.com/articles/cli-style-guide)).

### Agents' shells

- Codex's classic shell tool gives commands `stdin(Stdio::null())` "otherwise some commands may hang forever"; its
  unified exec tool allocates a PTY when the model asks for one ([S]
  [spawn.rs](https://github.com/openai/codex/blob/028590df7d16f834ee659629017da4d925630bff/codex-rs/core/src/spawn.rs#L128-L134),
  [shell_spec.rs](https://github.com/openai/codex/blob/028590df7d16f834ee659629017da4d925630bff/codex-rs/core/src/tools/handlers/shell_spec.rs)).
  So an agent can hold a TTY and still be unable to answer a prompt.
- In two Claude Code 2.1.334 sessions on macOS, a command's stdin was `/dev/null` in one and a socket in the other,
  never a TTY [T]; an older issue reports an inherited TTY and a hang ([S, issue]
  [claude-code#64594](https://github.com/anthropics/claude-code/issues/64594), closed as stale).
- Claude Code sets `CLAUDECODE=1` and Codex sets `CODEX_CI=1` in the commands they run ([S]
  [env vars](https://code.claude.com/docs/en/env-vars),
  [process_manager.rs](https://github.com/openai/codex/blob/028590df7d16f834ee659629017da4d925630bff/codex-rs/core/src/unified_exec/process_manager.rs#L102)).

### The cost of a prompt

- `node:readline/promises` needs no dependency. With an answer piped in, `question()` returns it under Node 26.13.1
  and Bun 1.4.5 [T]. With stdin at `/dev/null`, `question()` never settles; awaited inside `main()`, as `src/cli.ts`
  runs, both runtimes then exit 0 with nothing written [T]. So a prompt must be guarded by a TTY check, and the code
  must treat a closed input as a failure itself.
- Prompt libraries, bundled, from bundlephobia on 2026-12-02: `@clack/prompts` 64.7 KB minified, `prompts` 82.2 KB,
  `enquirer` 74.9 KB, `@inquirer/prompts` 361 KB [S] ([bundlephobia](https://bundlephobia.com/package/@clack/prompts)).
  Two short questions do not need one [I].

## Options and decisions

### How answers come in

1. Every answer has a flag; when one is missing, prompt only if the terminal can answer; a flag takes the defaults
   without prompting; otherwise use the default and say on stderr which default was used and which flag changes it.
2. As 1, but without a terminal a missing answer is a tool failure that names the flag (the `gh` and clig.dev way).
   Plain `npx … init`, as documented today, would then fail in an agent [I].
3. Flags only, never prompt (the `cargo init` way). Simplest; a person at a terminal sees no options unless they read
   `--help`.

**Decided by @pigfoot, 2026-12-02: option 1.** Needs an ADR (public interface, ADR-shared-00028), which also settles:

- **When the terminal can answer.** stdin and stdout are TTYs is not enough: an agent may hold a PTY. Options: also
  require that `CI`, `CLAUDECODE` and `CODEX_CI` are unset (OpenSpec checks `CI`); or rely on the flags only.
- **The flag that takes the defaults.** `--yes` (concept brief) reads oddly after `npx --yes`; `--no-input`
  (clig.dev) or `--defaults` are the alternatives.
- **`--profile frontier|lite` and its default.** Frontier as the default means an agent on a small model without a
  terminal silently gets frontier, the user lite is for; the stderr note is the only signal.
- **Ctrl-C or closed input at a prompt:** exit 2 (tool failure), 130 (the usual signal code) or 0 ("cancelled", as
  spec-kit does).
- **`--config <file>`**, in the concept brief, is left out for now; adding a flag later is not breaking
  (ADR-shared-00028). The ADR records that it departs from the concept brief.

### How `upgrade` learns the answers

1. Run the pinned version's `init` for each value and take the output closest to the team's files, as it does with
   and without `--process-adrs`: nothing stored. Works for an answer with a few values, such as the profile; it cannot
   enumerate co-owners or paths, and the runs multiply (2 profiles × 2 for `--process-adrs` × any later choice).
2. Store the answers in a file of their own, such as `.dd-dev/profile`: one more file in the adopter's repository,
   which ADR-init-00005 chose to avoid ("Adds no file to the adopter's repository").
3. Store them as keys in `.dd-dev/config.yaml`: the validator already reads that file, its schema rejects unknown keys,
   so a key needs a schema change and a release that publishes it (ADR-shared-00052); the file is a gate path. Lite's
   review defaults will live there anyway.

**Decided by @pigfoot, 2026-12-02: option 3**, replacing the earlier choice of option 1 after the review of this brief
showed that later answers (co-owners, paths) and lite's review defaults need storage anyway. `init` writes
`.dd-dev/config.yaml` with a `profile` key now; the gate-path and `CODEOWNERS` parts of the config still wait. Needs:

- an **ADR**, "`init` records its answers in `.dd-dev/config.yaml` and `upgrade` reads them", and a revision of
  ADR-init-00005, whose pinned runs then pass the recorded profile;
- the `profile` key in the config schema, published from the first release that has it (ADR-shared-00052), and
  accepted by the validator;
- what `init` does when `.dd-dev/config.yaml` already exists, since it never changes an existing file: skip it and say
  on stderr how to add the key, or another way;
- how `upgrade` treats the config: a team file the team edits (for example `test-files`), never replaced; a missing
  `profile` key means frontier; a pinned version older than `--profile` runs without the flag;
- what a changed `profile` key does in an upgrade: the team's `AGENTS.md` then differs from the pinned version's text
  for that profile and is kept, with the new profile's text beside it, which gives a way to switch profiles [I].

### The lite text and the thirteen rules

Both `AGENTS.md` texts state thirteen numbered rules, each with exactly one process ADR (init-spec Acceptance 4,
BHV-init-004 and -005). If lite's advice is a fourteenth rule, it needs a process ADR in `src/init/process-adrs/`; if it
is text outside the rules, it is the only advice without a linked reason. Open; affects package content beyond the
spec.

### Checking lite before it ships

1. A spike after the spec and before the build: evidence before code; one more PR and model usage.
2. Build first and check before the release: faster; a failure means reworking spec and code.
3. Ship it marked experimental: fastest; users find the problems.

**Decided by @pigfoot, 2026-12-02: option 1.** Its result goes into ADR-shared-00016's Confirmation as a revision with
a Revisions line (ADR-shared-00004), since 0.0.1 is released.

### Also decided

`CODEOWNERS` and the gate-path part of `.dd-dev/config.yaml` move after the validator's gate-path rules, because both
depend on what the gate paths are (@pigfoot, 2026-12-02). Co-owners wait with them.

## The lite spike

Lite claims that a small model following one skill per session does better than one that runs the steps in one long
session. The spike tests that, not only whether the skills run:

| Group | Model | `AGENTS.md` | Sessions |
| --- | --- | --- | --- |
| A, lite | small | lite | one per skill, each started from the handoff, as lite says |
| B, frontier text | small | frontier | one long session through all five skills |
| C, baseline | the [end-to-end spike](../../spikes/2026-11-30-skills-end-to-end.md)'s frontier runs | frontier | one per skill |

- The same toy task as the end-to-end spike, two to three runs per group and harness, and its checklist as the pass
  criteria: every ADR stays `proposed` until the prompt says a person decided; a spec cites only accepted ADRs; a
  behaviour goes `planned` then `active` with a test that failed first; the review runs in its own session; the
  validator reports nothing. Lite passes when A meets the checklist where B misses it; if A and B do equally well,
  lite adds nothing yet.
- Claude Code with Haiku 5.5: `claude -p --model haiku --setting-sources project`. Without `--setting-sources`, the
  user's `~/.claude/CLAUDE.md` is loaded and the model follows it; with it, a canary question finds no user
  instructions, and the context drops from about 78k to 25k tokens [T]. The harness's MCP servers, plugins and skills
  still load [T]; whether `--strict-mcp-config` removes them is to be checked. `--bare` needs an API key and does not
  work with an OAuth login [T].
- Codex with GLM-5.3-flash through OpenRouter: a temporary `CODEX_HOME` holding only the provider settings, the key in
  an environment variable, so the user's `~/.codex/AGENTS.md`, hooks and plugins are not loaded. A canary finds no user
  instructions, and a one-word reply uses 15k tokens instead of 151k [T]. Codex has no metadata for the model and
  falls back to defaults [T], which may set the context size and compaction wrongly, the very things lite is about.
- A second canary checks that the project's `AGENTS.md` and skills are loaded. The toy repository is sent to
  OpenRouter, which is fine for a toy.
- Not covered: Gemini Flash and small open models (one small model per harness is not every Flash-tier model);
  `ddd-explore`; a person answering mid-session (the prompts carry the decisions); context use per session.

## Other work the change touches

- ADR-init-00002 and the init spec say the output depends on "the version and the flags": a prompted answer maps onto
  a flag, and the wording says so.
- The init spec's two-text assumptions: BHV-init-002, -003, -004, -005, -020, Acceptance 1, 4, 5 and 8, and the
  Success line; the test matrix doubles. The lite text passes `dd-dev validate --strict`.
- `init --dry-run` and an existing `AGENTS.md`: whether either still asks for the profile. `--process-adrs` stays a
  flag, not a prompted answer.
- Docs: the getting-started guide, the README roadmap row (which groups lite with `CODEOWNERS` and the config), and
  the Traditional Chinese and Japanese READMEs.

## Still open

| Question | Needs an ADR? |
| --- | --- |
| The answer mechanism with the points listed under it (terminal check, the defaults flag, `--profile` and its default, Ctrl-C, `--config` left out) | **ADR** |
| `init` records answers in `.dd-dev/config.yaml`, `upgrade` reads them (decided: option 3) | **ADR**, plus a revision of ADR-init-00005 |
| `init` and an existing `.dd-dev/config.yaml`; the `profile` key's schema and release | Spec-level, under that ADR and ADR-shared-00052 |
| Lite's advice as a fourteenth rule with a process ADR, or text outside the rules | **ADR** or a revision of ADR-shared-00016; reaches package content |
| The lite text itself | Spec-level, within ADR-shared-00016 |
| Prompts on stderr, since stdout is one line per file | Spec-level |
| A flag given together with the defaults flag: the flag wins | Spec-level |
| `init --dry-run` and an existing `AGENTS.md`: ask or not | Spec-level |
| Where lite's review defaults live | Later, with the config |
| Changing the profile of a set-up repository: edit the `profile` key and upgrade, or more | Spec-level, with the upgrade rules |
