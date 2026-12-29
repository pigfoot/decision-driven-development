# Getting started

Set up a repository with `dd-dev init`, then make a first change through the five workflow steps. For why each rule
exists, read [the workflow](workflow.md); for the checks, [the validator](validator.md).

## Requirements

- Node 24 or later with npm, because `AGENTS.md` and the skills run `npx @decision-driven/dd-dev`
  ([ADR-shared-00025](../adrs/shared-00025-node-24-minimum.md)). The package is `@decision-driven/dd-dev` and its
  command `dd-dev` ([ADR-shared-00017](../adrs/shared-00017-name-dd-dev-prefix-ddd.md)); when you run it yourself,
  `bunx @decision-driven/dd-dev` works too.
- git 2.41.0 or later, and a git repository: each step works on a branch from the base branch, the branch its pull
  request merges into (`main` unless you say otherwise).
- A coding agent that reads `AGENTS.md` and skills. The skills were run end to end in Claude Code and Codex
  ([spike](../spikes/2026-11-30-skills-end-to-end.md)); Claude Code reads `AGENTS.md` from version 2.1.277
  ([spike](../spikes/2026-11-28-harness-instructions-and-skills.md)). opencode is not tested with the skills yet.

## Set up a repository

```bash
cd your-project
npx @decision-driven/dd-dev init --dry-run  # list what it would write
npx @decision-driven/dd-dev init
git add AGENTS.md docs .dd-dev .github .agents .claude && git commit -m "chore: set up dd-dev"
```

`init` creates files and never changes an existing one (except the generated index with `--process-adrs`). Right
after `init`, `npx @decision-driven/dd-dev validate --strict` reports nothing.

### What init writes

The full behaviour is in the [init spec](../specs/init/spec.md).

- `AGENTS.md` with the workflow's fourteen rules, each short enough to follow without opening a link. By default each
  links to its reason, written for adopters, in the dd-dev repository
  ([src/init/process-adrs/](../../src/init/process-adrs/)) at the version that ran `init`
  ([ADR-init-00001](../adrs/init-00001-process-rules-links-or-proposed-adrs.md)).
- `.dd-dev/version`, the dd-dev version the repository runs. `AGENTS.md` tells agents to run
  `npx @decision-driven/dd-dev@<version>` with it, and the skills name the same version, so a new version number
  changes this file and the skills, not the commands in your `AGENTS.md`
  ([ADR-shared-00047](../adrs/shared-00047-pin-the-dd-dev-version-in-a-file.md)); see [Upgrade](#upgrade).
- `docs/adrs/index.md`, and the templates `.dd-dev/templates/adr.md` and `.dd-dev/templates/spec.md`
  ([ADR-init-00002](../adrs/init-00002-templates-in-dd-dev-folder.md)).
- The five workflow skills, `ddd-explore`, `ddd-decide`, `ddd-spec`, `ddd-build` and `ddd-review`, in
  `.agents/skills/` (Codex, opencode) and `.claude/skills/` (Claude Code), the same text in both. dd-dev manages them:
  put the team's own rules in `AGENTS.md`, not in a skill
  ([ADR-init-00003](../adrs/init-00003-skills-in-both-folders-managed-by-dd-dev.md)).
- `.dd-dev/.gitignore`, which keeps `.dd-dev/HANDOFF.md` out of git. Each skill writes there what it did and what comes
  next, and the next skill reads it ([ADR-shared-00046](../adrs/shared-00046-handoff-file-ignored-by-git.md)).
- `.github/pull_request_template.md`: first what the person who approves needs (what and why, the kind of change,
  what they decide), then the details for reviewers and agents in a collapsed section
  ([ADR-init-00010](../adrs/init-00010-pull-request-template-for-people-then-agents.md)). It is not written when the
  repository already has a pull request template, in the root, `docs/` or `.github/`, in any case or extension, or a
  `PULL_REQUEST_TEMPLATE/` folder ([ADR-init-00009](../adrs/init-00009-pull-request-template-in-github-folder.md)).
  The skills that open a pull request fill it in, and `ddd-review` names the sections left empty
  ([ADR-init-00011](../adrs/init-00011-agents-follow-the-pull-request-template.md)).

With `--process-adrs`, the fourteen rules are also written as ADRs with `status: proposed` in `docs/adrs/`, and
`AGENTS.md` links to them, so the team decides each rule as its own decision. Each says what `dd-dev validate` checks of
it, if anything; those checks run whether or not the team accepts the ADR. This works only in a repository with no ADR files
and no `AGENTS.md`.

`CODEOWNERS`, the config file and the lite profile are not written yet.

### Before the first step

- **Commit what `init` wrote**, as above. The skills branch from the base branch and read decisions from it, so the
  files must be there.
- **An existing `AGENTS.md`** is kept, and `init` prints `skipped AGENTS.md (exists)`, so the workflow's rules are not
  in it. Add them yourself: run `npx @decision-driven/dd-dev init` in an empty folder and copy the rules from the
  `AGENTS.md` it writes.
- **A `CLAUDE.md`** in the project (`CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md`) makes Claude Code read
  it instead of `AGENTS.md`; `init` warns about it. Move its content into `AGENTS.md` and delete it.
- **A `.gitignore` that ignores `.claude/`** keeps the Claude Code copy of the skills out of git, so other clones lack
  them; `git add` above stops with an error, and `dd-dev validate` reports DDV-SKILL-001. Ignore only the files you
  mean to, such as `.claude/settings.local.json`.
- **Start a new agent session**, so it loads `AGENTS.md` and the skills.

## Call the skills

| Agent | How to call a skill |
| --- | --- |
| Claude Code | `/ddd-decide`, or ask in plain words |
| Codex | `$ddd-decide`, or pick it with `/skills` ([Codex docs](https://developers.openai.com/codex/skills)), or ask in plain words |

Each skill reads `AGENTS.md` and the handoff first, and commits, pushes or opens a pull request only when you ask.
The steps that write files start a new branch from the base branch, so each pull request holds one step's work.

## Make a first change

1. **Explore** (optional). For new, large or shared work, `/ddd-explore <topic>` researches, asks you one question at
   a time, and writes a brief to `docs/designs/<topic>/brief.md` with the options and the decisions still open.
2. **Decide.** `/ddd-decide <the choice>` drafts one ADR per decision, with `status: proposed`, and recommends an
   option. You decide; the agent sets the status and records who decided what. Ask it to commit and open a pull
   request, and merge it.
3. **Specify.** `/ddd-spec <capability>` writes `docs/specs/<capability>/spec.md`, citing only ADRs accepted on the
   base branch, with new behaviours `planned`. A capability is one area of the product with one living spec. Merge
   the spec pull request: its behaviour text is now fixed.
4. **Build.** `/ddd-build <capability>` checks that the behaviours are `planned` on the base branch, writes a test that
   cites each behaviour's ID, sees it fail, writes the code, and makes the behaviour `active`. Merge it after the
   review.
5. **Review.** Start a new session and run `/ddd-review`. It reads the decisions from the base branch, runs the
   validator, and reports findings with `file:line` and the sentence each rests on. It changes no code; it writes
   only its handoff.

Without a remote, merge each branch into the base branch locally; the skills only need the result on the base branch.

Each step runs `npx @decision-driven/dd-dev@<version> validate`, with `--base <base branch>` from the spec step
on. The review reports what it finds; the other steps fix it.

## Check in CI

The validator is meant to run on every pull request, as a required check, so a failing check blocks the merge.
[Running dd-dev in CI](ci.md) has two GitHub Actions setups to copy, how to require the check, and what each setup
does not stop.

## Upgrade

On a branch, run the version to upgrade to; `@latest` is written out so that `npx` does not run an older cached
release ([ADR-init-00004](../adrs/init-00004-upgrade-command-to-the-running-version.md)):

```bash
npx @decision-driven/dd-dev@latest upgrade --dry-run   # list what it would do
npx @decision-driven/dd-dev@latest upgrade
```

It reads the version in `.dd-dev/version`, runs that version's `init` in a temporary folder to see what it wrote, and
then ([ADR-init-00005](../adrs/init-00005-old-files-by-running-the-pinned-version.md),
[ADR-init-00008](../adrs/init-00008-upgrade-each-kind-of-file.md)):

- replaces the skills, even edited ones, recreates deleted ones, and sets `.dd-dev/version`;
- replaces `AGENTS.md` and the templates only where you have not edited them, and never brings back one you deleted;
- keeps an edited one, with the new text in `<file>.dd-dev-new` and what dd-dev changed in `<file>.dd-dev-diff`
  beside it ([ADR-init-00006](../adrs/init-00006-edited-team-file-new-text-and-diff-beside-it.md)). Apply the changes
  you want to your file, then delete both files before you merge;
- replaces the pull request template only where you have not edited it, and never brings it back once deleted; an
  edited one is kept as it is, with no files beside it, and its line links to dd-dev's new template when that
  changed ([ADR-init-00012](../adrs/init-00012-upgrade-replaces-only-an-unedited-pull-request-template.md));
- never writes under `docs/adrs/`. With process ADRs, it says when dd-dev's changed, and your `AGENTS.md` always gets
  the new text beside it rather than replaced
  ([ADR-init-00007](../adrs/init-00007-upgrade-never-writes-adrs.md)). To adopt a new rule, copy its process ADR from the
  link the upgrade prints and link the rule to it in your `AGENTS.md`. The new text names dd-dev's ID for it, such as
  `ADR-shared-00014`; when your team already uses that ID, give the copy the next free `shared` ID,
  in its file name, `id` and title heading. Then run `npx @decision-driven/dd-dev@<version> index --write`.

Each file gets one line saying what happened. Without network access to the old version, the upgrade still runs, but an
edited `AGENTS.md` or template in `.dd-dev/templates/` gets the new text without a diff, and nothing is deleted. Commit
the result and open a pull request; a [CI setup](ci.md) checks it with the version before the upgrade, and checks
`.dd-dev/config.yaml` against the config schema the new version publishes. So a config change the new version needs,
such as a new key or one it no longer accepts, goes in the same pull request
([ADR-shared-00052](../adrs/shared-00052-head-config-against-head-version-schema.md)).
