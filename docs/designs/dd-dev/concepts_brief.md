# dd-dev: a decision-driven development (DDD) toolkit for teams whose code is written by AI agents

* **Author:** Chen, Chih-Chia
* **Date:** 2026-11-28
* **Version:** v3.1, full text, after two seven-lens Goldfish review rounds (the drafts and review reports were
  not kept because they quoted a company-internal project). Research: `docs/spikes/2026-11-28-prior-art.md`.
* **Status:** explore output, frozen on 2026-11-28. The decisions now live in `docs/adrs/`
  ([index](../../adrs/index.md)) and the behaviour in `docs/specs/`. Where this brief differs from an ADR or a
  spec, the ADR or spec wins; several details here were changed or added later (for example revision classes,
  the archive folder, scoped IDs, the full MADR template, spec organisation and verdict storage).
* **Naming:** the method is "Decision-Driven Development (DDD)". The package is `dd-dev`, unscoped, run as
  `bunx dd-dev init` (free on npm on 2026-11-28, as are the lookalikes `dddev`, `dd_dev` and `dd.dev`; if it is
  taken before the first publish, the fallback is `@<author>/dd-dev`); skills use the prefix `ddd-`. Because
  "DDD" usually means Domain-Driven Design, the README and each skill spell out "Decision-Driven Development"
  at first use. Rejected names: `settled` (not intuitive), unscoped `ddd` (taken on npm by an unrelated CLI).

## Overview

A team shares one repository, and AI agents write all of the code (Claude Code, Codex, opencode; frontier
models and cheaper "Flash"-tier models). Two failures repeat in such repositories:

1. **Agents act on stale decisions.** Accepted ADRs get corrected after release. When the correction lands as a
   header note on the old ADR, in another ADR, or in a spec, the old ADR's body still states the old rule, and an
   agent that reads it reads an outdated rule.
2. **Instructions grow until agents cannot use them.** Instruction files and ADR indexes keep growing until agents
   drop parts of them ([prior-art spike, section 10](../../spikes/2026-11-28-prior-art.md#10-agents-context-and-instructions)).

`dd-dev` is an open-source toolkit that sets up a new repository so that:

- every decision has exactly one file that states the version in force;
- a change to a decision shows what it affects before it merges, and leaves a tracked task for what it does not
  fix;
- an AI agent reviews each code PR against the decisions in force, so a human can approve by reading the
  agent's one-screen verdict instead of the code;
- the rules that matter are checked by a validator in CI, not only written in prompts.

### Design principle: mechanisms, not mandates

The repository is a foundation for anyone, so the toolkit does not force how a team organises people. It
ships checks and records; who approves, how many approvers, fallbacks when someone leaves, emergency overrides
and single-owner repositories are the team's choice, set in GitHub (branch protection, `CODEOWNERS`) and in
the toolkit's config. The toolkit ships recommended defaults and documents what each one protects against.
Every "recommended" item below can be turned off.

## Analysis

### Workflow

Each step is a skill, a Markdown file in `.agents/skills/ddd-<step>/SKILL.md`. The Codex and opencode
documentation says both read that folder (search summaries, not yet tried); Claude Code gets a symlink in
`.claude/skills/` (a copy on Windows, checked by the validator).

| Step | Skill | Produces | Gate the validator checks |
| --- | --- | --- | --- |
| Explore | `ddd-explore` | a concept brief in `docs/designs/<topic>/` | none (optional step, for large or shared work) |
| Decide | `ddd-decide` | an ADR in `docs/adrs/` | ADR schema; ID unique against the base branch |
| Specify | `ddd-spec` | a spec in `docs/specs/` (spec and design are one step) | every ADR it cites is accepted on the base branch |
| Build | `ddd-build` | tests first, then code; spikes in `docs/spikes/` for unknowns | a behaviour change cites a spec, or carries a counted `no-spec:trivial` label |
| Review | `ddd-review` | a verdict record on the PR | see "Code PR review" |

**Explore** (named after OpenSpec's `explore` step, which users of that tool already know; "brainstorm"
suggests idea generation only, and this step also researches and challenges). It applies Felix Rieseberg's
three kinds of ambition in plain terms:

- Altitude: ask what should happen after the task is done, and aim at that outcome instead of the literal
  request.
- Depth: work the way the best expert in the field would. Use their tools (a database or a statistical test,
  not a Markdown table). Set a goal that sounds unreasonable and treat it as reachable. Test what the team
  believes against the raw data. Look for something the team does not know yet. Check the result with
  something other than the model, such as a test or a benchmark.
- Range: name the job as verbs ("get busy people to agree on a cause in 30 minutes"), then bring in methods
  from the fields those verbs belong to. Ask the agent to do what a practitioner does, not to role-play one.

It researches before asking, asks the user one question at a time (with the harness's question tool where it
has one), runs a multi-lens review of the result, and writes the brief to a file. This document is the first
output of that step, produced while designing the toolkit itself.

**Stacked PRs.** A spec PR may be opened on top of an ADR PR that has not merged, so that spec work, possibly
by several people, starts while the decision is under review. The spec PR cannot merge until the ADR is
accepted on the base branch; if the ADR changes during review, the stacked spec is rebased and re-checked.

### Model profiles

Both kinds of model are supported from the same skill files. `init` asks for a profile:

- **frontier**: `AGENTS.md` holds the rules and links; skills are installed and used on demand.
- **lite** (for Flash-tier and smaller models, which lose earlier instructions in long sessions): the same
  skills, and `AGENTS.md` tells the agent to run one skill per session and to start each session from the
  previous step's handoff file.

Every skill states its own constraints in full and ends by writing a handoff file, so it works in both
profiles. The profile changes only `AGENTS.md` and the review defaults; there are no runtime branches for model
size. Research shows usable context is much shorter than advertised and that agents drop earlier instructions
under many constraints; frontier models degrade less, but they degrade too (prior-art spike, section "Agents,
context and instructions"; search summaries, papers not read in full).

### ADR format

MADR 4.0.0 full template (ADR-shared-00001), with front matter that the validator reads:

```yaml
id: ADR-cache-00012    # ADR-<scope>-NNNNN, numbered per scope (ADR-shared-00003)
title: ...
status: proposed       # proposed | accepted | rejected | superseded
scope: cache           # `shared` or an area name; must equal the ID prefix
applies-to: ["src/cache/**"]
decision-makers: ["@alice", "@team-cache"]   # optional
revision: 1
superseded-by: null
```

Sections: Context and Problem Statement; Decision Drivers; Considered Options; Decision Outcome with a fixed
`Chosen option:` line, Consequences and Confirmation (the IDs of guard tests, or "not testable" with a reason);
Pros and Cons of every rejected option; More Information; Revisit when (conditions that reopen the decision);
Revisions.

One decision per ADR is recommended and counted by a validator warning. It is what lets a machine tell a
revision from a supersede. IDs are allocated sequentially when the PR opens; the validator rejects an ID that
already exists on the base branch.

### ADR lifecycle

- **Accepted.** The validator treats an ADR as accepted when it has `status: accepted` on the base branch.
  Recommended: the generated `CODEOWNERS` block makes each ADR file owned by its `decision-makers` (or the
  repository's co-owners), so with code-owner review required, the status reaches the base branch only with
  their approval. A team that does not use code-owner review gets a weaker guarantee; the docs say so.
- **A decision changes only in its own file.** Another ADR or a spec may cite it but may not amend it. The
  validator flags amend-type wording that points at another accepted ADR unless that ADR is revised in the
  same PR.
- **Revision** (same problem, same chosen option, refined). The body is edited in place, `revision` goes up by
  one, and one line is added under Revisions: date, class, PR link. Old text stays in git and can be shown with
  `dd-dev adr show ADR-X --at <sha>`. Two classes:
  - *editorial*: no line that states the decision changed (machine-checked); no impact list;
  - *substantive*: the PR carries a generated impact list and changes the guard tests named under
    Confirmation, or the decision is marked not testable.
- **Supersede** (the `Chosen option:` line changed, or the problem changed). A new ADR is written; the old one
  gets `status: superseded`, `superseded-by`, and a banner. The old file stays in place. The validator warns on
  new citations of a superseded ID.
- **Revert** of a revision is a new revision that says "reverts rN".
- **Index.** `docs/adrs/index.md` is generated from front matter and lists only ADRs in force: ID, title,
  scope, applies-to, one-line decision. Superseded and rejected ADRs are in a separate collapsed section.

Worked example: a cache rule said "keep every response for 24 hours". After release, login pages need a
different time. The problem and the chosen option (cache times by response type) stay; the table of times
changes. That is a substantive revision of the same ADR, not a new ADR.

### What happens to work built on a decision that changes

There are no version pins in specs or code: pins were dropped because they slow development (author,
2026-11-28). Instead:

1. **Before merge**, the substantive revision PR shows a generated impact list. Sources, each labelled: direct
   citations of the ADR; files that cite a spec citing the ADR; `applies-to` globs; files changed by earlier
   commits that cite the ADR. Generated paths are excluded. The author may add identifiers the old rule named.
   The list shows one screen; the rest is in a details block. The list is known to be incomplete.
2. **Guard tests** named in the ADR's Confirmation section must be changed in the same PR. Old code that breaks
   the new rule then fails CI inside the revision PR.
3. **After merge**, the impact list is recomputed on `main`, and one GitHub issue is opened per revision. Its
   owner is the revision author. It closes through a PR whose verdict was checked against the new text, or
   through the owner's written "no change needed".
4. **Later (not phase 1)**, a scheduled drift sweep lists citing files that no PR has revisited since the last
   substantive revision. It never blocks.

When an ADR and a spec conflict, the ADR in force wins. Only the revision PR carries extra work; no other PR is
blocked.

### Code PR review

- **Who reviews:** an AI review agent, run by a CI job, with the model pinned in config.
- **What it reads:** ADRs and specs from the base branch, never from the PR head. The validator, not the prompt,
  picks the decision set: ADRs whose `applies-to` matches the diff, IDs cited in touched lines, and the spec's
  citations. Shared ADRs that the diff does not touch are given as one-line digests.
- **What it writes:** a check-run summary plus a JSON record that the PR author cannot edit. Fields: run ID, PR,
  head and base SHA, re-run count; toolkit version, config hash, model, prompt hash; the git blob ID of every
  ADR and spec read; findings with `file:line` and the quoted ADR sentence; the gate paths matched; a verdict
  from a fixed set that includes "cannot judge".
- **Two parts on one screen:** a deterministic part from the validator (gate files touched, tests added or
  deleted, decisions selected and their freshness, open revision issues on touched paths), then the agent's
  part (each "follows ADR-X" line linked to a diff line).
- **Merge-time check:** a deterministic job, with no model call, compares the recorded blob IDs with the ADRs on
  the merge base. A mismatch marks the verdict stale and re-runs review. PRs whose decisions did not change pay
  nothing.
- **Human approval (team's choice).** Recommended: a co-owner other than the person who drove the agent approves
  after CI is green and the verdict is posted. Single-owner repositories are supported: the owner approves from
  the verdict. On an "undocumented decision" finding, the recommended approver actions are: needs an ADR, not a
  decision (one-line reason), or remove the change. Recommended escalation to reading the diff: a gate path is
  touched, the validator's and the agent's decision lists differ, a flag is open.
- **Auto-merge without a human** is a later opt-in.

### Gate paths

Validator config, CI workflows, skills, review prompts, `AGENTS.md`, `CODEOWNERS`, the `.claude/skills` mirror,
review model config, and deleted or skipped tests. The validator works these out from the diff (the PR template
cannot override it), always runs from the base branch, and marks the PR as a gate change in the verdict.
Recommended: a human reads the diff of a gate change. The list lives in one place, the config file; the
`CODEOWNERS` block is generated from it and has no catch-all `*` line.

### ADR and spec PR review

Phase 1: the same review agent with a decision checklist (one lens). Later: multi-lens review borrowed from EGM
(Apache-2.0, with attribution), with the number of lenses set in config (fewer, run one after another, in the
lite profile).

### What `init` creates (phase 1)

- At the repository root only `AGENTS.md`, `README.md`, `LICENSE` and tool folders. Every other Markdown file
  lives under `docs/`.
- `AGENTS.md`, the only instruction file, about one screen of rules and links. No `CLAUDE.md`; `init` warns when
  one exists in the directory or a parent, because Claude Code then ignores `AGENTS.md` (Claude Code 2.1.277+
  reads `AGENTS.md` only when no `CLAUDE.md` exists; secondary sources, to be verified).
- `docs/adrs/` with the template and generated index; `docs/specs/`, `docs/designs/`, `docs/spikes/` with
  templates. Paths are configurable. `docs/tasks/` is not used in phase 1.
- `.agents/skills/dd-*` and the `.claude/skills` links.
- `.github/pull_request_template.md`: a top for people (two or three plain sentences, the change class, what the
  approver must decide) and an agent section in `<details>`.
- A generated `CODEOWNERS` block and the config file (gate paths, review model, recommended defaults).
- Questions: the profile (frontier or lite) and the co-owners (GitHub users or teams; one is enough), who become
  the default decision-makers. Branch protection is not changed by `init`: it prints the `gh` commands to run.
  `init` also runs non-interactively (`--yes`, `--config`) and has `--dry-run`.

### Remaining risks

- The impact list and the drift sweep will miss code that cites nothing. Guard tests cover only testable
  decisions.
- A human who reads only summaries cannot see what a summary leaves out. Escalation conditions reduce this; they
  do not remove it.
- Same-family models reviewing same-family code share blind spots. The deterministic part of the verdict and the
  guard tests are the checks the model does not write.
- Phase 1 adds checks and does not measure whether delivery gets faster or slower (author's choice; OpenSpec,
  Spec Kit and EGM do not measure this either).
- Because people rules are optional, a team can configure the toolkit into a state with no human check at all.
  The docs must say what each default protects against.
- Harness and GitHub behaviour claims are unverified (see spikes below).

## Goals vs. Non-Goals

* **In-Scope Goals (phase 1):**
  * New repositories.
  * One file per decision states the version in force; a generated index lists only decisions in force.
  * Revision, supersede and revert rules checked by the validator; a decision changes only in its own file.
  * Impact list and guard tests on substantive revisions; one tracked issue per revision after merge.
  * AI review of code PRs with a verdict record tied to the ADR text it read.
  * Frontier and lite profiles from one set of skills.
  * Short `AGENTS.md`; all other Markdown under `docs/`; thin `bunx` `init`.
  * People and approval rules as recommended, optional defaults.
* **Out-of-Scope Non-Goals:**
  * Measuring delivery speed or any PR metrics.
  * Existing repositories (phase 2, with an importer).
  * Version pins in specs or code.
  * A `CLAUDE.md` file.
  * Enforced people rules (approver counts, fallbacks, emergency overrides).
  * Decisions shared across repositories.
  * Multi-lens review on ADR and spec PRs, `extends` between ADRs, `update`, the drift sweep, auto-merge without
    a human (all later).
  * Machine detection of contradictions between ADRs.
  * Telemetry sent outside the repository.

## Alternatives Weighed

| Option | Outcome | Reason |
| --- | --- | --- |
| Immutable accepted ADRs; every change is a new ADR (Nygard, AWS, Azure, log4brains) | Rejected by the author for refinements; kept for a changed option or problem | Old and new ADRs pile up and agents read the stale one. |
| Amendment notes in the old ADR's header | Rejected by the author | The rule in force has to be rebuilt from a changelog, and changes made from other ADRs never reach the body. |
| Amending one ADR from another ADR or a spec | Rejected (second review round; adopted as a rule) | Produces no impact list and leaves the owning ADR stale. |
| Version pins in specs (`ADR-cache-00012@r2`) | Rejected by the author | Slows development; whole-ADR pins cascade on every edit (first review round). |
| Prompt-only rules (openspec-schemas) or client-hook-only checks (on-the-ground ddd) | Rejected (Claude's proposal, following the author's gates (d) and (e)) | Not enforced; ddd's pre-commit-only immutability failed. |
| Building on on-the-ground/decision-driven-development | Rejected by the author | Abandoned since 2025-09; broken enforcement; bash 4; `eval` in search. |
| OpenSpec as is, or as a schema plus validator | Not adopted for phase 1 (Claude's default, not objected to) | Its gates only warn; no owner or approval concept; artifact paths must stay inside a change folder, so ADRs cannot be graph nodes; "done" means the file exists. An OpenSpec adapter stays possible later. |
| No human approval on code PRs from day one | Dropped by the author | Human approval from the AI verdict is the recommended default; auto-merge is a later opt-in. |
| Humans read the code of every PR | Rejected by the author | The goal is faster delivery; the agent reviews code, the human reviews the verdict and decisions. |
| One profile for every model | Rejected by the author | Both frontier and lite profiles are supported, from the same skill files. |
| Separate content per model track | Rejected (Claude's proposal) | Duplicated content drifts (openspec-schemas did). |
| Enforced approver rules (non-author approver, fallback chain, emergency override) | Rejected by the author | The repository is a foundation for anyone; people rules are optional defaults. |
| Placeholder IDs assigned at merge | Rejected (second review round) | Needs a bot rewriting citations on `main`; sequential IDs with a collision check are enough. |
| EGM as a plugin dependency | Not adopted (Claude's default; the author wants EGM-style multi-lens review) | Lenses become Markdown under `.agents/`, borrowed with attribution, so any harness can read them. |
| A template repository instead of a CLI | Not adopted (author asked for `bunx`) | The zoom-out lens argued nothing needs updating before v2; `init` stays thin. |
| Measuring speed or PR metrics | Rejected by the author | Comparable tools (OpenSpec, Spec Kit, EGM) do not measure PRs. |
| Pilot on a replay of an existing company repository | Rejected by the author | The pilot is this repository. |
| Naming the first step `frame` or `brainstorm` | Replaced by `explore` (author's question, Claude's recommendation) | `explore` matches OpenSpec's term and covers research and challenge, not only idea generation. |
| Package name `settled` | Rejected by the author | Not intuitive. |
| Package name `decision-driven` (unscoped) | Replaced by the author's choice of `dd-dev` | The author prefers a short name in the style of EGM. |

## Key Decisions & Staging for Next Steps

### Decided by the author (2026-11-28)

1. The long-term goal is faster delivery than before. Nothing is measured in phase 1.
2. No version pins.
3. Code PRs: the agent reviews the code; a human approves from the verdict (recommended, not forced).
4. Drift handling: guard tests changed in the revision PR, impact list recomputed after merge, one GitHub issue
   per revision owned by its author; drift sweep later.
5. New repositories first; existing repositories in phase 2.
6. `AGENTS.md` is the only instruction file; every other Markdown file lives under `docs/`.
7. IDs are `ADR-<scope>-NNNNN`, numbered per scope; `shared` marks repository-wide decisions.
8. The package is `dd-dev` (unscoped; `@<author>/dd-dev` as fallback); the skill prefix is `ddd-`.
9. Spec PRs may stack on unmerged ADR PRs.
10. No people rule is enforced; single-owner repositories are supported.
11. Frontier and lite profiles are both supported.
12. The pilot is this repository; this brief is the output of its first step.

### Defaults proposed by Claude, not objected to (confirm when drafting)

Phase 1 keeps the review agent and its verdict record. Verdict tied to blob IDs and checked at merge; ADRs read
from the base branch; decision set computed by the validator; two revision classes; per-scope sequential IDs
with a collision check; superseded files kept; standalone validator first; skill
`ddd-explore` for the first step; `docs/adrs` kept, paths configurable; `init` asks for the profile and
co-owners and prints branch protection commands.

### Phase 1 build order

1. **Spikes** (results to `docs/spikes/`):
   - GitHub: code-owner review on owned paths only; whether a merge queue or "branch up to date" can host the
     blob-ID check; posting a check run and a JSON artifact from an Action; self-approval rules for single
     owners; secrets on fork PRs.
   - Harnesses: Claude Code reading `AGENTS.md` (version, parent `CLAUDE.md`) and whether it reads
     `.agents/skills`; opencode and Codex `.agents/skills` (official docs say yes; confirm in practice);
     symlinks on Windows.
2. **Schema** for front matter and the verdict record (JSON Schema or zod), versioned.
3. **Validator** with rule IDs, `file:line` errors, `--json`, run from the base branch.
4. **Review agent job** and the merge-time blob-ID check.
5. **Templates, skills, `init`.**
6. **Pilot:** build the toolkit with its own workflow in this repository. The next step is `ddd-decide`: turn
   the decisions above into the first ADRs (one decision each).

### Open items before the first commit

1. `git init` is done (2026-11-28). Creating the GitHub repository and pushing are outward-facing and will be
   asked for first.
2. Done: drafts and review reports that quoted the company-internal project were deleted, and the research
   spike's section about it was removed (2026-11-28).
