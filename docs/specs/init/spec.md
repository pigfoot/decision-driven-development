---
title: "init"
owner: "@pigfoot"
decisions: [ADR-init-00001, ADR-init-00002, ADR-init-00003, ADR-init-00004, ADR-init-00005, ADR-init-00006,
  ADR-init-00007, ADR-init-00008, ADR-init-00009, ADR-init-00010, ADR-init-00011, ADR-init-00012, ADR-shared-00015,
  ADR-shared-00016, ADR-shared-00017, ADR-shared-00025, ADR-shared-00028, ADR-shared-00044, ADR-shared-00045,
  ADR-shared-00046, ADR-shared-00047, ADR-shared-00057, ADR-validator-00003]
---

# init

## Intent

- **Problem:** to adopt Decision-Driven Development, a repository needs an `AGENTS.md` with the workflow's rules, the
  folders the validator reads and templates for the first ADR and spec. Writing them by hand is slow, and a mistake
  shows up only when `dd-dev validate` fails.
- **Goal:** `dd-dev init` writes these files into a repository, so that an agent working there follows the rules from
  the first session and `dd-dev validate` reports nothing right after `init`. `dd-dev upgrade` later brings a newer
  version's files into the same repository without losing what the team changed.
- **Success:** in an empty folder, `dd-dev init`, with or without `--process-adrs`, followed by
  `dd-dev validate --strict` exits 0; after `init` by one version and `upgrade` by a later one, the files dd-dev
  manages are the later version's, the team's edits are untouched, and `dd-dev validate --strict` still exits 0.

## Scope

This spec is the living spec of the `init` capability. The first version writes `AGENTS.md` for the frontier profile,
`docs/adrs/` with its index, the templates in `.dd-dev/templates/`, the pull request template, the five workflow skills,
and with `--process-adrs` the process rules as proposed ADRs (ADR-init-00001); it warns about a `CLAUDE.md`.

`dd-dev upgrade` updates the files an earlier `init` wrote to the running version (ADR-init-00004 to -00008).

Planned, not yet specified (added when they are built): the generated `CODEOWNERS` block; writing `.dd-dev/config.yaml`;
the profile question (frontier or lite) and the co-owners question; printing branch-protection commands; non-interactive
answers; a setting that chooses the harnesses, so that an upgrade leaves a deleted skill folder deleted.
Out of scope: repositories that already hold ADRs, for `--process-adrs`, which an importer decides.

## Constraints

- `init` writes only the files listed below, under `path`, and creates their folders. It never changes or deletes an
  existing file, except that `--process-adrs` replaces the generated `docs/adrs/index.md`. No network and no git: it
  works in any folder.
- `upgrade` changes only the team files, the managed files and the `.dd-dev-new` and `.dd-dev-diff` files named under
  [Upgrade command](#upgrade-command), under `path`, and the temporary folders it creates and removes. It reaches the
  network only through `npx`, to run the pinned version (ADR-init-00005), and uses no git. It writes and deletes
  nothing through a link that leads out of `path`: such a path is a tool failure, found before anything is written.
- What `init` writes depends only on the dd-dev version and the flags (ADR-init-00002): no dates, random values or
  machine details; text files use LF line endings. What `upgrade` writes depends only on the folder's files, the
  pinned version's outputs and the running version.
- The templates, the `AGENTS.md` texts, the process ADRs and the skills are shipped inside the bundled CLI.

## Behaviour

### Command

| Command | Effect | Exit code |
| --- | --- | --- |
| `dd-dev init [--process-adrs] [--dry-run] [path]` | Writes the starter files into the folder `path` (default: the current directory). `--process-adrs` writes the process rules as proposed ADRs and an `AGENTS.md` that links to them. `--dry-run` lists what it would do and writes nothing. | 0, or 2 on tool failure |

A tool failure is an unknown flag, more than one path, a path that is not an existing directory, `--process-adrs` on a
folder that already holds an ADR file or an `AGENTS.md`, or a file that cannot be written. All but the last are found
before anything is written: the message goes to stderr, nothing to stdout, and nothing is written. When a file cannot
be written, the run stops with the message on stderr; the files written before it stay, each already reported on
stdout. Exit codes follow ADR-validator-00003; the command
and its flags are a public interface (ADR-shared-00028).

Output: one line per file on stdout, in the order of the list below: `created <path>` or `skipped <path> (exists)`;
with `--dry-run`, `would create <path>` or `would skip <path> (exists)`. Paths are relative to `path`, with `/`. The
pull request template has two more `skipped` lines, in [The pull request template](#the-pull-request-template).

Files, in this order:

1. `AGENTS.md`: by default the rules with links to their reasons, the process ADRs in `src/init/process-adrs/` of the
   dd-dev repository named in the package metadata, at the tag `v<version>` of the running dd-dev (ADR-init-00001);
   with `--process-adrs`, the same rules linking to the proposed ADRs written next. The rule texts are in
   `src/init/templates/agents-links.md` and `agents-adrs.md`.
2. With `--process-adrs` only: the fourteen process ADRs `docs/adrs/shared-00001-<slug>.md` to
   `docs/adrs/shared-00014-<slug>.md`, each `status: proposed` with empty `decision-makers`.
3. `docs/adrs/index.md`: the index `dd-dev index` would generate for the ADR files in the folder once `init` has
   written its own, read from the disk without git. It is generated, not
   written by people, so with `--process-adrs` an existing index is replaced and reported as `created`; without the
   flag an existing index is kept like any other file.
4. `.dd-dev/templates/adr.md` and `.dd-dev/templates/spec.md` (ADR-init-00002).
5. `.dd-dev/version`, with one line, the running dd-dev version (ADR-shared-00047).
6. `.dd-dev/.gitignore`, with the one line `HANDOFF.md`, so that the skills' handoff stays out of git
   (ADR-shared-00046).
7. `.github/pull_request_template.md`, unless the repository has a template elsewhere (ADR-init-00009); see
   [The pull request template](#the-pull-request-template).
8. The skills `.agents/skills/ddd-<step>/SKILL.md` for the steps `explore`, `decide`, `spec`, `build` and `review`, in
   that order, then the same five under `.claude/skills/` (ADR-init-00003).

#### BHV-init-001: Write the starter files into an empty folder

- Status: active
- Given: an empty folder
- When: `dd-dev init` runs on it
- Then: it creates `AGENTS.md`, `docs/adrs/index.md`, `.dd-dev/templates/adr.md`, `.dd-dev/templates/spec.md`,
  `.dd-dev/version`, `.dd-dev/.gitignore`, `.github/pull_request_template.md` and the ten skill files, prints one
  `created <path>` line for each in the order of the file list, and exits 0

#### BHV-init-012: Fail on a path that is not a folder

- Status: active
- Given: a path that names a file
- When: `dd-dev init` runs on it
- Then: it exits 2, prints the reason on stderr and nothing on stdout

#### BHV-init-013: Fail on an unknown flag

- Status: active
- Given: an empty folder
- When: `dd-dev init --no-such-flag` runs on it
- Then: it exits 2, names the flag on stderr, prints nothing on stdout and writes nothing

### A new repository passes the validator

After `init` in an empty folder, with or without `--process-adrs`, `dd-dev validate --strict` exits 0 with no
findings, also when the folder is a git repository, and in a clone of it once the written files are committed. In a git repository that ignores `.claude/`, the `.claude/skills/` copies are not the repository's files, so
DDV-SKILL-001 warns and `--strict` exits 1; that warning is the point of the rule.

#### BHV-init-002: Pass the validator after init

- Status: active
- Given: an empty folder on which `dd-dev init` has run
- When: `dd-dev validate --strict` runs on it
- Then: it exits 0 and reports no findings

#### BHV-init-003: Pass the validator after init with process ADRs

- Status: active
- Given: an empty folder on which `dd-dev init --process-adrs` has run
- When: `dd-dev validate --strict` runs on it
- Then: it exits 0 and reports no findings

#### BHV-init-014: Pass the validator in a git repository after init

- Status: active
- Given: a git repository with one commit holding `src/main.rs`, on which `dd-dev init --process-adrs` has run, and a
  clone of it after the files `init` wrote are committed
- When: `dd-dev validate --strict` runs on the repository and on the clone
- Then: both exit 0 and report no findings

### The rules in AGENTS.md

`AGENTS.md` tells agents to run `npx @decision-driven/dd-dev@<version>` with the version from `.dd-dev/version`, and
its commands name no version (ADR-shared-00047); the package name is ADR-shared-00017's. It states fourteen numbered
rules. By default each ends with a link to its process ADR in dd-dev's `src/init/process-adrs/`, at the tag of the
running version, and `AGENTS.md` mentions no ADR ID outside code (ADR-init-00001). With `--process-adrs`, each rule links to one of the fourteen proposed ADRs, and every proposed ADR
is linked by one rule.

#### BHV-init-004: Link each rule to its reason at the running version

- Status: planned
- Given: an empty folder
- When: `dd-dev init` runs on it with dd-dev at version `<version>`
- Then: `AGENTS.md` has fourteen numbered rules, each linking to a different file under
  `https://github.com/pigfoot/decision-driven-development/blob/v<version>/src/init/process-adrs/`, and no ADR ID
  outside code

#### BHV-init-020: Pin the version in .dd-dev/version

- Status: active
- Given: two empty folders
- When: `dd-dev init` runs on one and `dd-dev init --process-adrs` on the other, with dd-dev at version `<version>`
- Then: in both, `.dd-dev/version` holds `<version>`, every `dd-dev` command that `AGENTS.md` shows is run as
  `npx @decision-driven/dd-dev@<version>` with that literal placeholder, `AGENTS.md` names `.dd-dev/version`, and
  every `dd-dev` command in the skills is run as `npx @decision-driven/dd-dev@` followed by the version

#### BHV-init-005: Link each rule to one proposed ADR

- Status: planned
- Given: an empty folder
- When: `dd-dev init --process-adrs` runs on it
- Then: it creates fourteen ADRs in `docs/adrs/`, each with `status: proposed`, and `AGENTS.md` has fourteen numbered
  rules, each linking to a different one of them

### The skills

`init` writes each of the five skills to `.agents/skills/` and to `.claude/skills/`, the same bytes in both
(ADR-init-00003). Each `SKILL.md` has front matter with only `name`, equal to its folder's name, and `description`, of
1 to 1024 characters; `.agents/skills/` holds nothing but the skill folders. Each skill names its step, reads and
writes `.dd-dev/HANDOFF.md`, which `.dd-dev/.gitignore` keeps out of git (ADR-shared-00046), and `ddd-review` runs in a
session that did not write the change (ADR-shared-00045).

#### BHV-init-021: Write each skill to both folders

- Status: active
- Given: an empty folder
- When: `dd-dev init` runs on it
- Then: `.agents/skills/` and `.claude/skills/` each hold the folders `ddd-explore`, `ddd-decide`, `ddd-spec`,
  `ddd-build` and `ddd-review`, each with only a `SKILL.md`; the two copies of each are the same bytes; each front
  matter has only `name`, equal to the folder's name, and a `description` of 1 to 1024 characters

#### BHV-init-022: Keep the handoff out of git

- Status: active
- Given: a git repository on which `dd-dev init` has run
- When: `.dd-dev/HANDOFF.md` is created and `git status` runs
- Then: git ignores `.dd-dev/HANDOFF.md`, and lists `.dd-dev/.gitignore` and the other files `init` wrote as untracked

### What an ADR holds

An adopter's ADRs hold the choice, its reasons and its commitments, and the spec holds the complete definition
(ADR-shared-00057). The files `init` writes say so as follows.

**The rule.** Rule 14 of both `AGENTS.md` texts is, before its link: "An ADR holds the chosen option, its reasons and its
commitments: what tells the option apart from the others, and what the ADR promises about later changes. The complete
definition, such as every flag, field or pattern, goes in the spec. Rule 1 still says which choices need an ADR, a new
flag included." Its process ADR is `shared-00014-adr-holds-commitments-spec-holds-definition.md`. The upgrade treats it
as any new rule and new process ADR ([ADRs are the team's](#adrs-are-the-teams)). A team that adopts it after an upgrade
may already use the ID ADR-shared-00014, so the guide's upgrade section says to copy the process ADR under the next free
`shared` ID and to link rule 14 to that.

**The process ADRs.** Each process ADR that the validator checks in whole or in part says in its Confirmation what
`dd-dev validate` checks and that the checks run whether or not the ADR is accepted; none names a validator rule ID
(ADR-init-00001).

**The ADR template.** The hint under Confirmation in `.dd-dev/templates/adr.md` is: `<What checks the decision: the
validator, a test or a review, without naming a validator rule ID; or "Not checked".>`, on one line.

**`ddd-decide`** has, in its step that drafts the ADR, these two items:

- "Decision Outcome: the chosen option, its reasons and its *commitments*: what tells it apart from the other options,
  and what the ADR promises about later changes. For each rule or value, ask: would changing it mean deciding this
  again, by picking another option or dropping a promise? If so, it is a commitment and stays. If the option and every
  promise still hold after the change, it belongs in the spec, even when the change would break users: leave it out when
  the spec already holds it, otherwise show it marked as an example, for the spec step to complete. For a list that
  grows, say how it may change, not what is in it. Keep a detail that no spec will hold. When it is unclear, ask the
  user."
- "Confirmation: what the validator, a test or a review checks, without naming a validator rule ID."

and, in its step that changes an existing decision, this one: "When an ADR is revised, detail that is not a commitment
may move out once the spec holds it in full; the Revisions line says what moved. Never revise an ADR only for this
unless the user asks."

**`ddd-spec`** has, in its step on rules and behaviours: "Write the complete current definition of what the spec's ADRs
decide for this capability: every command, flag, field and pattern, with its edge cases. Link to the spec that already
holds a shared one. Include the ADRs' commitments, citing the ADR, and complete whatever they show as an example. Where
the spec and a commitment differ, the ADR wins; a commitment changes first in its ADR, with `ddd-decide`."

**`ddd-review`** has, in its list of findings, these two items:

- "a detail added to an ADR's Decision Outcome that a spec holds or will hold, and that is neither a commitment (what
  tells the option apart from the others, or what the ADR promises about later changes) nor marked as an example; or a
  validator rule ID added to a Confirmation;"
- "a commitment that only a spec states, or that a spec changed without its ADR;"

#### BHV-init-065: State what an ADR holds as a rule

- Status: planned
- Given: two empty folders
- When: `dd-dev init` runs on one and `dd-dev init --process-adrs` on the other
- Then: in both, rule 14 of `AGENTS.md` is the text above, and its link leads to
  `shared-00014-adr-holds-commitments-spec-holds-definition.md`, in the second folder's `docs/adrs/`

#### BHV-init-066: Name no validator rule in a process ADR

- Status: planned
- Given: an empty folder
- When: `dd-dev init --process-adrs` runs on it
- Then: no file in `docs/adrs/` holds a validator rule ID, `DDV-` followed by capital letters, a dash and three digits

#### BHV-init-067: Ask for no validator rule in the ADR template

- Status: planned
- Given: an empty folder
- When: `dd-dev init` runs on it
- Then: the text under `### Confirmation` in `.dd-dev/templates/adr.md` is the hint above

#### BHV-init-068: Tell agents what an ADR and a spec hold

- Status: planned
- Given: an empty folder
- When: `dd-dev init` runs on it
- Then: both copies of `ddd-decide`, `ddd-spec` and `ddd-review` hold the texts above, each in the step named for it

### The pull request template

`init` writes `.github/pull_request_template.md` (ADR-init-00009) with this text, which is in
`src/init/templates/pull_request_template.md` (ADR-init-00010):

```markdown
<!-- Fill in every section. Guidance like this is an HTML comment, which GitHub does not show. -->

## What and why

<!-- Two or three plain sentences for the person who approves: what changes and why. No file lists. -->

## Kind of change

<!-- One of: explore, decision, spec, build, other. -->

## What you decide

<!-- What the approver must decide or check: the ADRs to accept, the behaviours the spec adds, a gate path the
change touches. Write "Nothing beyond the usual review" when there is nothing else. -->

<details>
<summary>Details for reviewers and agents</summary>

### Decisions

<!-- The ADRs this change adds, revises or cites, and who decided each. -->

### Spec and behaviours

<!-- The spec, as spec:capability, and the behaviours added, changed, made active or retired. -->

### Proposed, not yet decided

<!-- Choices an agent made that a person has not decided yet, or "None". -->

### Checks

<!-- dd-dev validate --base and the tests run, with their results. -->

### Gate paths touched

<!-- AGENTS.md, CI workflows, skills, CODEOWNERS and other gate paths this change touches, or "None". -->

</details>
```

The template *is present* when the listing of `.github/` holds an entry named exactly `pull_request_template.md`, with
that case; a file system that ignores case does not make `PULL_REQUEST_TEMPLATE.md` the same entry. A repository *has
a template elsewhere* when the listing of the folder itself, of `docs/` or of `.github/` holds another entry whose
name, compared without case, is `pull_request_template` or starts with `pull_request_template.`, a file or a folder
(GitHub's `PULL_REQUEST_TEMPLATE/`). `<found>` is the first such entry, its path written with the names as listed,
when the paths are sorted by UTF-16 code units. `init` looks at the folder it runs on, and decides in this order:

1. `.github` exists and is not a folder: `skipped .github/pull_request_template.md (.github is not a folder)`;
2. the template is present, or a link of that name is: `skipped .github/pull_request_template.md (exists)`;
3. a template elsewhere: `skipped .github/pull_request_template.md (the team's template: <found>)`;
4. otherwise it writes the template, `created .github/pull_request_template.md`.

All are found before anything is written; with `--dry-run` the lines read `would skip` and `would create`.

The four skills that open a pull request (`ddd-explore`, `ddd-decide`, `ddd-spec` and `ddd-build`) add, at the end of
their "Work on a branch" step, the sentence: "Write its description from the repository's pull
request template (`.github/pull_request_template.md`, or the one GitHub reads in this repository; with several in a
`PULL_REQUEST_TEMPLATE/` folder, the one that fits the change): fill in each of its sections and pass the text with
`gh pr create --body-file -`, never a description of another shape." `ddd-review` adds to its findings: "Name each
section of the repository's pull request template that the pull request's description leaves empty." The Workflow
section of both `AGENTS.md` texts ends with: "A pull request's description follows the repository's pull request
template, filled in and passed with `gh pr create --body-file -`." (ADR-init-00011.)

#### BHV-init-044: Write the pull request template

- Status: active
- Given: an empty folder
- When: `dd-dev init` runs on it
- Then: `.github/pull_request_template.md` holds the text above, reported `created` after `.dd-dev/.gitignore` and
  before the skills

#### BHV-init-045: Put the approver's part first in the template

- Status: active
- Given: an empty folder on which `dd-dev init` has run
- When: `.github/pull_request_template.md` is read
- Then: its headings are, in order, `What and why`, `Kind of change`, `What you decide`, then inside one `<details>`
  block `Decisions`,
  `Spec and behaviours`, `Proposed, not yet decided`, `Checks` and `Gate paths touched`; a blank line follows
  `<summary>`; and nothing in it matches an ADR or behaviour ID

#### BHV-init-046: Skip the template when the repository has one in docs

- Status: active
- Given: a folder that holds only `docs/pull_request_template.md`
- When: `dd-dev init` runs on it
- Then: `.github/pull_request_template.md` does not exist, the output has
  `skipped .github/pull_request_template.md (the team's template: docs/pull_request_template.md)`, and it exits 0

#### BHV-init-047: Find a template by any case and extension

- Status: active
- Given: a folder that holds only `Pull_Request_Template.txt`
- When: `dd-dev init` runs on it
- Then: no `.github/pull_request_template.md` is written, and the output names `Pull_Request_Template.txt` as the
  team's template

#### BHV-init-048: Find a folder of templates

- Status: active
- Given: a folder that holds only `.github/PULL_REQUEST_TEMPLATE/feature.md`
- When: `dd-dev init` runs on it
- Then: no `.github/pull_request_template.md` is written, and the output names `.github/PULL_REQUEST_TEMPLATE` as the
  team's template

#### BHV-init-049: Tell an upper-case template in .github from dd-dev's

- Status: active
- Given: a folder that holds only `.github/PULL_REQUEST_TEMPLATE.md`
- When: `dd-dev init` runs on it
- Then: `.github/PULL_REQUEST_TEMPLATE.md` keeps its bytes, and the output has
  `skipped .github/pull_request_template.md (the team's template: .github/PULL_REQUEST_TEMPLATE.md)`, on every
  operating system

#### BHV-init-050: Name the first of several templates

- Status: active
- Given: a folder that holds `docs/pull_request_template.md` and `Pull_Request_Template.txt`
- When: `dd-dev init` runs on it
- Then: the output names `Pull_Request_Template.txt` as the team's template

#### BHV-init-051: Report the skipped template with --dry-run

- Status: active
- Given: a folder that holds only `docs/pull_request_template.md`
- When: `dd-dev init --dry-run` runs on it
- Then: the output has, in the template's place in the file order,
  `would skip .github/pull_request_template.md (the team's template: docs/pull_request_template.md)`, and nothing is
  written

#### BHV-init-052: Skip the template when .github is a file

- Status: active
- Given: a folder that holds only a file named `.github`
- When: `dd-dev init` runs on it
- Then: the output has `skipped .github/pull_request_template.md (.github is not a folder)`, every other file is
  written, and it exits 0

#### BHV-init-053: Tell agents to follow the template

- Status: active
- Given: an empty folder
- When: `dd-dev init` runs on it, and in another empty folder `dd-dev init --process-adrs`
- Then: each copy of `ddd-explore`, `ddd-decide`, `ddd-spec` and `ddd-build` holds the sentence above, each copy of
  `ddd-review` holds its sentence, and the Workflow section of both `AGENTS.md` texts ends with its sentence

### The same files for the same version

What `init` writes depends only on the dd-dev version and the flags (ADR-init-00002).

#### BHV-init-006: Write the same bytes in two folders

- Status: active
- Given: two empty folders in different places
- When: `dd-dev init --process-adrs` runs on each
- Then: every file it creates has the same bytes in both folders

### Existing files are kept

`init` never changes or deletes an existing file; it reports it as skipped and writes the others. The only exception
is `docs/adrs/index.md` with `--process-adrs` (see the file list). A new index lists the ADR files already in the
folder.

#### BHV-init-007: Keep an existing AGENTS.md

- Status: active
- Given: a folder that holds only an `AGENTS.md` with the text `keep`
- When: `dd-dev init` runs on it
- Then: `AGENTS.md` still holds `keep`, the output's first line is `skipped AGENTS.md (exists)`, the other files are
  created, and it exits 0

#### BHV-init-016: Keep an existing index

- Status: active
- Given: a folder whose `docs/adrs/index.md` holds the text `keep`
- When: `dd-dev init` runs on it
- Then: `docs/adrs/index.md` still holds `keep`, the output reports it as `skipped docs/adrs/index.md (exists)`, and it
  exits 0

#### BHV-init-017: List the ADRs already in the folder in a new index

- Status: active
- Given: a folder whose `docs/adrs/` holds two valid ADRs and no index
- When: `dd-dev init` runs on it
- Then: the new `docs/adrs/index.md` lists both ADRs, and `dd-dev validate --strict` then reports no findings

#### BHV-init-015: Switch to process ADRs after a plain init

- Status: planned
- Given: an empty folder on which `dd-dev init` has run, and whose `AGENTS.md` was then deleted
- When: `dd-dev init --process-adrs` runs on it
- Then: it creates `AGENTS.md` and the fourteen ADRs, replaces `docs/adrs/index.md` with one that lists them, reports
  the templates as skipped, exits 0, and `dd-dev validate --strict` then reports no findings

### Dry run

With `--dry-run`, `init` prints what it would do and writes nothing.

#### BHV-init-008: Write nothing with --dry-run

- Status: active
- Given: a folder that holds only an `AGENTS.md`
- When: `dd-dev init --dry-run` runs on it
- Then: it prints `would skip AGENTS.md (exists)` and a `would create <path>` line for each other file, the folder
  still holds only `AGENTS.md`, and it exits 0

### Process ADRs only in a repository without ADRs

`--process-adrs` numbers its ADRs from `00001` and links them from a new `AGENTS.md`, so it refuses a folder that
already holds an `AGENTS.md`, which it would not replace, or an ADR file: a Markdown file
in `docs/adrs/`, `docs/adrs/superseded/` or `docs/adrs/rejected/` whose name starts with a lowercase letter and has a
dash, five digits and a dash, as the validator defines ADR files. Other files there, such as `index.md`, do not count.

#### BHV-init-009: Refuse process ADRs where ADRs exist

- Status: active
- Given: a folder whose `docs/adrs/rejected/` holds `api-00001-first.md`
- When: `dd-dev init --process-adrs` runs on it
- Then: it exits 2, says on stderr that the folder already holds ADRs, naming that file, prints nothing on stdout and
  writes nothing

#### BHV-init-018: Refuse process ADRs where an ADR is in docs/adrs

- Status: active
- Given: a folder whose `docs/adrs/` holds `shared-00001-first.md`
- When: `dd-dev init --process-adrs` runs on it
- Then: it exits 2, names that file on stderr, prints nothing on stdout and writes nothing

#### BHV-init-023: Refuse process ADRs where an AGENTS.md exists

- Status: active
- Given: a folder that holds only an `AGENTS.md`
- When: `dd-dev init --process-adrs` runs on it
- Then: it exits 2, says on stderr that `AGENTS.md` exists and must be removed or renamed first, prints nothing on
  stdout and writes nothing

### A CLAUDE.md is reported

Claude Code reads `CLAUDE.md` instead of `AGENTS.md` when one exists in the working folder or a parent (ADR-shared-00015).
`init` warns on stderr about each `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` it finds in `path` or a
parent folder, except the user's own `~/.claude/CLAUDE.md`, which Claude Code reads as personal memory without
ignoring `AGENTS.md` ([harness spike](../../spikes/2026-11-28-harness-instructions-and-skills.md)); the warning does
not change what it writes or its exit code.

#### BHV-init-010: Warn about a CLAUDE.md in the folder

- Status: active
- Given: a folder that holds only a `CLAUDE.md`
- When: `dd-dev init` runs on it
- Then: it warns on stderr that Claude Code will read `CLAUDE.md` instead of `AGENTS.md`, naming the file, creates the
  starter files and exits 0

#### BHV-init-011: Warn about a CLAUDE.md in a parent folder

- Status: active
- Given: an empty folder inside a folder that holds a `CLAUDE.local.md`
- When: `dd-dev init` runs on the empty folder
- Then: it warns on stderr naming the parent's `CLAUDE.local.md`, creates the starter files and exits 0

#### BHV-init-019: No warning for the personal CLAUDE.md

- Status: active
- Given: a home folder whose `.claude/CLAUDE.md` exists, and an empty folder inside that home folder
- When: `dd-dev init` runs on the empty folder
- Then: it prints no warning on stderr and exits 0

### Upgrade command

`dd-dev upgrade` brings the files of a repository set up by an earlier version's `init` to the running version. It
takes the pinned version from `.dd-dev/version` and gets the files that version wrote by running its `init` again
(ADR-init-00005). In a folder whose files are all as the pinned version wrote them, an upgrade leaves the running
version's files, and `dd-dev validate --strict` then reports no findings.

| Command | Effect | Exit code |
| --- | --- | --- |
| `dd-dev upgrade [--dry-run] [path]` | Updates the files an earlier `init` wrote in the folder `path` (default: the current directory) to the running version. `--dry-run` lists what it would do and writes nothing. | 0, or 2 on tool failure |

The guide names the command as `npx @decision-driven/dd-dev@latest upgrade`, and as
`npx @decision-driven/dd-dev@<version> upgrade` for a chosen version (ADR-init-00004).

A tool failure is an unknown flag, named on stderr; more than one path; a path that is not an existing directory; a
pinned version that cannot be read or is later than the running one (see [Versions](#versions)); a file to change
that leads out of `path` through a link; or a file that cannot be written or deleted. All but the last are found before anything is written: the message goes to stderr,
nothing to stdout, and nothing is written. When a file cannot be written or deleted, the run stops with the message on
stderr; the changes made before it stay, each already reported on stdout.

Output: one line per file on stdout, `<what> <path>`, paths relative to `path` with `/`, in this order:

1. the leftover files of an earlier upgrade, in the order of the team files below, `.dd-dev-new` before
   `.dd-dev-diff`;
2. the team files, in `init`'s file order: `AGENTS.md`, `.dd-dev/templates/adr.md`, `.dd-dev/templates/spec.md`,
   `.dd-dev/.gitignore`, then `.github/pull_request_template.md`;
3. the managed files the running version writes, in `init`'s file order;
4. the managed files it retires, sorted by path;
5. `.dd-dev/version`.

`<what>` is one of:

| Line | Meaning |
| --- | --- |
| `updated <path>` | The file existed and now holds the running version's text |
| `unchanged <path>` | The file already held the running version's text, byte for byte |
| `created <path>` | The file did not exist and was written |
| `deleted <path>` | The file was removed |
| `kept <path> (edited); new text in <path>.dd-dev-new, changes in <path>.dd-dev-diff` | An edited team file that dd-dev changed |
| `kept <path> (edited); new text in <path>.dd-dev-new` | An edited team file with no old text to diff from |
| `kept <path> (edited)` | An edited team file that dd-dev did not change |
| `skipped <path> (deleted by the team)` | A team file the pinned version wrote and the team deleted |
| `skipped <path> (absent)` | A team file that is absent when the pinned version's files are not available |
| `kept <path> (edited or the team's own)` | The pull request template, when it is not an unedited copy (ADR-init-00012) |
| `skipped <path> (not a regular file)` | The pull request template's path holds a folder or a symbolic link |
| `skipped <path> (the team's template: <found>)` | The pull request template is absent and the repository has a template elsewhere |

With `--dry-run`, the lines are the same with `would ` in front and the verb in its base form: `would update`,
`would leave unchanged`, `would create`, `would delete`, `would keep`, `would skip`. Other messages go to stderr.

#### BHV-init-028: Fail on an unknown upgrade flag

- Status: active
- Given: a folder on which an earlier version's `init` has run
- When: `dd-dev upgrade --no-such-flag` runs on it
- Then: it exits 2, names the flag on stderr, prints nothing on stdout and writes nothing

### Versions

The pinned version is the first line of `.dd-dev/version`, without surrounding white space. It must be a version as
SemVer 2.0.0 defines one, without build metadata: `<major>.<minor>.<patch>`, each a number without leading zeros,
optionally followed by `-` and dot-separated identifiers of `0-9`, `A-Z`, `a-z` and `-`, numeric ones without leading
zeros. It is compared with the running version by SemVer 2.0.0 precedence (section 11) (ADR-init-00004):

- the same version: nothing is written, stdout is empty, stderr names
  `npx @decision-driven/dd-dev@latest upgrade`, and it exits 0;
- an earlier version: the upgrade runs;
- a later version: a tool failure that says downgrading is not supported;
- no `.dd-dev/version`, or a first line that is not such a version: a tool failure that names the value, says to
  restore `.dd-dev/version` from the repository's history, and does not suggest `init`.

#### BHV-init-024: Change nothing at the pinned version

- Status: active
- Given: a folder on which `dd-dev init` has run with the running version
- When: `dd-dev upgrade` runs on it
- Then: it writes nothing, prints nothing on stdout, names `npx @decision-driven/dd-dev@latest upgrade` on stderr and
  exits 0

#### BHV-init-025: Refuse a downgrade

- Status: active
- Given: a folder whose `.dd-dev/version` holds a version later than the running one
- When: `dd-dev upgrade` runs on it
- Then: it exits 2, says on stderr that downgrading is not supported, prints nothing on stdout and writes nothing

#### BHV-init-026: Refuse a missing version file

- Status: active
- Given: a folder on which an earlier version's `init` has run, and whose `.dd-dev/version` was then deleted
- When: `dd-dev upgrade` runs on it
- Then: it exits 2, says on stderr to restore `.dd-dev/version` from the repository's history, does not mention
  `init`, prints nothing on stdout and writes nothing

#### BHV-init-027: Refuse a version file that holds no version

- Status: active
- Given: a folder whose `.dd-dev/version` holds `1.0.0-a&b`
- When: `dd-dev upgrade` runs on it
- Then: it exits 2, names the value on stderr, prints nothing on stdout, writes nothing and starts no `npx`

### The pinned version's files

The upgrade runs `npx --yes @decision-driven/dd-dev@<pinned version> init .` and then the same with `--process-adrs`,
each with a new empty folder under the system's temporary folder as its working directory, and removes both folders
when it ends, also when it fails (ADR-init-00005). Each run has 120 seconds; its stdout and stderr are captured, not
passed on. On Windows, `npx` is started as `npx.cmd` through the shell; only the checked version reaches the command
line. The two folders then hold the pinned version's default output and its `--process-adrs` output. `--dry-run`
runs them too.

A run fails when `npx` cannot start, exits other than 0, takes longer than 120 seconds, or leaves a folder whose
`.dd-dev/version` does not hold the pinned version. When either run fails, the upgrade goes on without the pinned
version's files, and says on stderr why, with the run's exit code:

- each team file uses the running version's text from the default output, except an `AGENTS.md` whose diff against
  the running version's `--process-adrs` text changes fewer lines, which uses that text; a team file that equals its
  text is `unchanged` (or `updated` when only its line endings differ), any other is kept as edited with only
  `<path>.dd-dev-new` written, and an absent one is `skipped <path> (absent)`; the pull request template follows
  [its own rule](#the-pull-request-template-in-an-upgrade);
- managed files are written as in [Files dd-dev manages](#files-dd-dev-manages), but none is deleted;
- no process ADR change is reported.

#### BHV-init-029: Go on without the pinned version's files

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `AGENTS.md` has a line added by the team and
  whose `.dd-dev/templates/` files hold the running version's text, with an `npx` that exits 1
- When: `dd-dev upgrade` runs on it
- Then: it says on stderr that the pinned version's files are not available, reports `AGENTS.md` as kept with
  `AGENTS.md.dd-dev-new` holding the running version's text and no `AGENTS.md.dd-dev-diff`, reports both files in
  `.dd-dev/templates/` `unchanged`, writes the skills and `.dd-dev/version`, deletes nothing, and exits 0

### Files dd-dev manages

The managed files are the ten skill files and `.dd-dev/version` (ADR-init-00003, ADR-shared-00047). Each one the
running version writes is written with its text whether it was edited, unchanged or deleted, and is `unchanged` when
its bytes already equal that text. Each one in the pinned version's default output that the running version does not
write is deleted, and its folder too when that leaves it empty; when `.claude/skills` links to `.agents/skills`, a
file reached by both paths is deleted and reported once. `.dd-dev/version` is set to the running version, last
(ADR-init-00008).

#### BHV-init-030: Replace an edited skill and recreate a deleted one

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `.agents/skills/ddd-build/SKILL.md` was edited and
  whose `.claude/skills/` folder was deleted
- When: `dd-dev upgrade` runs on it
- Then: `.agents/skills/ddd-build/SKILL.md` holds the running version's text and is reported `updated`, the five
  `.claude/skills/` files are reported `created`, `.dd-dev/version` holds the running version, and it exits 0

#### BHV-init-031: Delete a managed file the running version retires

- Status: active
- Given: a folder on which an earlier version's `init` has run, where that version wrote a skill
  `.agents/skills/ddd-old/SKILL.md` that the running version does not write
- When: `dd-dev upgrade` runs on it
- Then: the file and its folder are removed, the file is reported `deleted` after the managed files the running
  version writes, and it exits 0

### The team's files

The team files are `AGENTS.md`, `.dd-dev/templates/adr.md`, `.dd-dev/templates/spec.md` and `.dd-dev/.gitignore`
(ADR-init-00002); the pull request template is the team's too, but follows its own rule in [The pull request template in
an upgrade](#the-pull-request-template-in-an-upgrade). A team file is unedited when its text, with CRLF line endings
turned into LF, equals that path's text in either of the pinned version's outputs exactly as they were written
(ADR-init-00005); an `AGENTS.md` closer to the `--process-adrs` output is an exception, in [ADRs are the
team's](#adrs-are-the-teams). For each team file the running version writes (ADR-init-00008):

- unedited: given the running version's text from the same output, `updated`, or `unchanged` when the bytes are
  already the same;
- edited: kept, as in [Edited team files](#edited-team-files);
- absent, and in the pinned version's default output: `skipped` as deleted by the team;
- absent, and not in it: `created`;
- present, but not in either of the pinned version's outputs: `unchanged` when it equals the running version's text,
  otherwise kept as edited with only `<path>.dd-dev-new` written.

A team file the running version no longer writes is left as it is and not reported.

#### BHV-init-032: Upgrade the unedited files of an earlier version

- Status: active
- Given: a folder on which an earlier version's `init` (without `--process-adrs`) has run, with no file changed since
- When: `dd-dev upgrade` runs on it
- Then: every team and managed file holds what the running version's `init` writes, each changed one is reported
  `updated`, `.dd-dev/version` holds the running version, it exits 0, and `dd-dev validate --strict` then reports no
  findings

#### BHV-init-033: Count a copy with CRLF line endings as unedited

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `.dd-dev/templates/adr.md` has had its line
  endings changed to CRLF
- When: `dd-dev upgrade` runs on it
- Then: `.dd-dev/templates/adr.md` holds the running version's text with LF line endings and is reported `updated`,
  and no `.dd-dev-new` file is written for it

#### BHV-init-034: Leave a deleted team file deleted

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `.dd-dev/templates/spec.md` was deleted
- When: `dd-dev upgrade` runs on it
- Then: `.dd-dev/templates/spec.md` does not exist, the output has
  `skipped .dd-dev/templates/spec.md (deleted by the team)`, and it exits 0

#### BHV-init-035: Create a team file that is new in the running version

- Status: active
- Given: a folder on which an earlier version's `init` has run, where that version did not write
  `.dd-dev/.gitignore`
- When: `dd-dev upgrade` runs on it
- Then: `.dd-dev/.gitignore` is created with the running version's text and reported `created`

### Edited team files

An edited team file is never changed (ADR-init-00006). Its old text is that path's text in the pinned version's
default output, and its new text is the running version's from the same output. For `AGENTS.md`, the output is the one
whose text, as written, differs from the team's file by fewer added and removed lines in the line diff below, the
default output on a tie.

Before the old and new texts of the default `AGENTS.md` are compared or diffed, every
`/blob/v<pinned version>/src/init/process-adrs/` in the old text is replaced with
`/blob/v<running version>/src/init/process-adrs/`, so a release that changes only these links counts as not changing
the file (ADR-init-00005). The unedited test and the choice of output above use the texts as written.

- When the old and new texts are the same, the file is `kept` and nothing is written beside it.
- Otherwise `<path>.dd-dev-new` gets the new text and `<path>.dd-dev-diff` a unified diff from the old text to the
  new one.

After the checks and before writing any other file, the upgrade deletes every `<path>.dd-dev-new` and
`<path>.dd-dev-diff` beside a team file, each reported `deleted`, so none is left from an earlier upgrade.

The diff is a line diff by longest common subsequence. It starts with `--- <path> (dd-dev <pinned version>)` and
`+++ <path> (dd-dev <running version>)`, followed by hunks `@@ -<start>,<count> +<start>,<count> @@` with up to three
unchanged lines of context on each side; hunks whose context would overlap or touch are merged into one. A last line
without a newline is followed by `\ No newline at end of file`. Start and count follow GNU `diff -u`: a count of 1 is
left out (`@@ -1 +1 @@`), and an empty side has start one before the change and count 0. Lines end in LF.

#### BHV-init-036: Keep an edited AGENTS.md and write the changes beside it

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `AGENTS.md` has a line added by the team, and
  whose pinned version's default `AGENTS.md` differs from the running version's in one rule
- When: `dd-dev upgrade` runs on it
- Then: `AGENTS.md` is unchanged, `AGENTS.md.dd-dev-new` holds the running version's default `AGENTS.md`,
  `AGENTS.md.dd-dev-diff` holds a unified diff whose only removed and added lines are that rule's, the output has the
  `kept` line naming both files, and it exits 0

#### BHV-init-037: Write nothing beside an edited file that dd-dev did not change

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `.dd-dev/templates/adr.md` was edited, and
  whose pinned version wrote the same template as the running version
- When: `dd-dev upgrade` runs on it
- Then: the template is unchanged, the output has `kept .dd-dev/templates/adr.md (edited)`, and no
  `.dd-dev-new` or `.dd-dev-diff` file is written for it

#### BHV-init-038: Count a release that changes only the links as no change

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose default `AGENTS.md` has a line added by the
  team, and whose pinned version's default `AGENTS.md` differs from the running version's only in the version in its
  links
- When: `dd-dev upgrade` runs on it
- Then: the output has `kept AGENTS.md (edited)`, and no `.dd-dev-new` or `.dd-dev-diff` file is written for it

#### BHV-init-039: Remove the files left by an earlier upgrade

- Status: active
- Given: a folder on which an earlier version's `init` has run, holding `AGENTS.md.dd-dev-new` and
  `AGENTS.md.dd-dev-diff` from an earlier upgrade, with `AGENTS.md` unedited
- When: `dd-dev upgrade` runs on it
- Then: both files are removed and reported `deleted` as the first two lines, and `AGENTS.md` is reported `updated`

#### BHV-init-040: Write a unified diff

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `.dd-dev/templates/spec.md` has a line added by
  the team at its top, and whose pinned version's spec template is the running version's with its last line replaced
  by `old` and no newline at the end; the running version's template has `n` lines
- When: `dd-dev upgrade` runs on it
- Then: `.dd-dev/templates/spec.md.dd-dev-diff` is exactly the lines `--- .dd-dev/templates/spec.md (dd-dev <pinned>)`,
  `+++ .dd-dev/templates/spec.md (dd-dev <running>)`, `@@ -<n-3>,4 +<n-3>,4 @@`, the running template's lines
  `n-3` to `n-1` each after a space, `-old`, `\ No newline at end of file`, and `+` followed by its line `n`

### ADRs are the team's

An upgrade never creates, changes or deletes a file under `docs/adrs/`, the index included, and an `AGENTS.md` that the
choice of output in [Edited team files](#edited-team-files) matches to the `--process-adrs` output counts as edited,
even when it equals that output as written (ADR-init-00007); its new text is the running version's `--process-adrs`
`AGENTS.md`.

The process ADR files are the files the pinned version's `--process-adrs` output has in `docs/adrs/`, other than
`index.md`. When `docs/adrs/` in `path` holds a file of one of those names, and the process ADR files of the pinned and
the running version's `--process-adrs` outputs differ in their names or their texts, stderr says that dd-dev's process
ADRs changed and links to `src/init/process-adrs/` in the repository named in the package metadata, at the tag
`v<running version>`. Otherwise nothing is said about them.

#### BHV-init-041: Leave the ADRs and their AGENTS.md alone

- Status: active
- Given: a folder on which an earlier version's `init --process-adrs` has run, with no file changed since, whose
  pinned version's `--process-adrs` output differs from the running version's in one process ADR and one rule
- When: `dd-dev upgrade` runs on it
- Then: every file under `docs/adrs/` has the same bytes as before, `AGENTS.md` is unchanged, `AGENTS.md.dd-dev-new`
  holds the running version's `--process-adrs` `AGENTS.md` and `AGENTS.md.dd-dev-diff` is beside it, stderr says that
  dd-dev's process ADRs changed with the link at the running version's tag, and it exits 0

#### BHV-init-043: Say nothing about process ADRs a folder does not hold

- Status: active
- Given: a folder on which an earlier version's `init` without `--process-adrs` has run, whose pinned version's
  process ADRs differ from the running version's
- When: `dd-dev upgrade` runs on it
- Then: stderr says nothing about process ADRs, and it exits 0

### The pull request template in an upgrade

`.github/pull_request_template.md` follows its own rule, not the team-file rules above (ADR-init-00012). It is
reported after `.dd-dev/.gitignore`; no `.dd-dev-new` or `.dd-dev-diff` file is ever written for it, so step 1 of the
output does not include it. "Present", "a template elsewhere" and `<found>` are as in
[The pull request template](#the-pull-request-template). "The pinned version writes one" means its default output
holds `.github/pull_request_template.md`; "that template" is that file's text. The cases are decided in the order of
the table, with `--dry-run` taking `would` and the base form as other lines do:

| Case | Line |
| --- | --- |
| `.github` exists and is not a folder | `skipped <path> (.github is not a folder)` |
| A folder or a symbolic link is at the path | `skipped <path> (not a regular file)` |
| Present, and equal to that template, with CRLF read as LF | `updated <path>`, or `unchanged <path>` when it already holds the running version's bytes |
| Present, the pinned version writes none, and equal to the running version's text, with CRLF read as LF | `updated <path>`, or `unchanged <path>` |
| Present otherwise, and the pinned version's template equals the running version's | `kept <path> (edited or the team's own)` |
| Present otherwise | `kept <path> (edited or the team's own); dd-dev's template: <URL>` |
| Absent, and the repository has a template elsewhere | `skipped <path> (the team's template: <found>)` |
| Absent, no template elsewhere, and the pinned version writes one | `skipped <path> (deleted by the team)` |
| Absent, no template elsewhere, and the pinned version writes none | `created <path>` |

`<URL>` is the running version's template at its release tag: the web address of the repository named in the package
metadata, without a leading `git+` and a trailing `.git`, as the process-ADR links are built, then
`/blob/v<running version>/src/init/templates/pull_request_template.md`. Without the pinned version's files, the first
two cases apply as above; a present template that equals the running version's text, with CRLF read as LF, is
`updated` or `unchanged`, and any other is `kept <path> (edited or the team's own)` with no link; an absent one is
`skipped <path> (the team's template: <found>)` when the repository has a template elsewhere, and otherwise
`skipped <path> (absent)`.

#### BHV-init-054: Update an unedited pull request template

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose pull request template differs from the running
  version's and is unedited
- When: `dd-dev upgrade` runs on it
- Then: `.github/pull_request_template.md` holds the running version's text and is reported `updated`

#### BHV-init-055: Keep an edited template with a link to dd-dev's

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose pull request template has a line added by the
  team, and whose pinned version's template differs from the running version's
- When: `dd-dev upgrade` runs on it
- Then: the template keeps its bytes, no `.dd-dev-new` or `.dd-dev-diff` file is written for it, and the output has
  `kept .github/pull_request_template.md (edited or the team's own); dd-dev's template: ` followed by the URL above

#### BHV-init-056: Keep an edited template without a link when dd-dev's did not change

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose pull request template has a line added by the
  team, and whose pinned version's template equals the running version's
- When: `dd-dev upgrade` runs on it
- Then: the template keeps its bytes, and the output has exactly `kept .github/pull_request_template.md (edited or the
  team's own)`

#### BHV-init-057: Leave a folder at the template's path alone

- Status: active
- Given: a folder on which an earlier version's `init` has run, where `.github/pull_request_template.md` was replaced
  by a folder holding one file
- When: `dd-dev upgrade` runs on it
- Then: the folder and its file are unchanged, and the output has
  `skipped .github/pull_request_template.md (not a regular file)`

#### BHV-init-058: Skip the template in an upgrade when .github is a file

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `.github` folder was replaced by a file
- When: `dd-dev upgrade` runs on it
- Then: the file `.github` keeps its bytes, the output has
  `skipped .github/pull_request_template.md (.github is not a folder)`, and it exits 0

#### BHV-init-059: Keep a team's upper-case template in .github

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `.github/pull_request_template.md` was replaced
  by `.github/PULL_REQUEST_TEMPLATE.md` with other text
- When: `dd-dev upgrade` runs on it
- Then: `.github/PULL_REQUEST_TEMPLATE.md` keeps its bytes, and the output has
  `skipped .github/pull_request_template.md (the team's template: .github/PULL_REQUEST_TEMPLATE.md)`, on every
  operating system

#### BHV-init-060: Skip the template when the team's is elsewhere

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `.github/pull_request_template.md` was deleted
  and which holds `docs/pull_request_template.md`
- When: `dd-dev upgrade` runs on it
- Then: no `.github/pull_request_template.md` is written, and the output has
  `skipped .github/pull_request_template.md (the team's template: docs/pull_request_template.md)`

#### BHV-init-061: Leave a deleted template deleted

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `.github/pull_request_template.md` was deleted,
  with no other template
- When: `dd-dev upgrade` runs on it
- Then: no template is written, and the output has `skipped .github/pull_request_template.md (deleted by the team)`

#### BHV-init-062: Create the template in an upgrade from a version without one

- Status: active
- Given: a folder on which an earlier version's `init` has run, where that version wrote no pull request template,
  with no template in the folder
- When: `dd-dev upgrade` runs on it
- Then: `.github/pull_request_template.md` is created with the running version's text and reported `created`

#### BHV-init-063: Keep a template without the pinned version's files

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose pull request template has a line added by the
  team, with an `npx` that exits 1
- When: `dd-dev upgrade` runs on it
- Then: the template keeps its bytes, no file is written beside it, and the output has
  `kept .github/pull_request_template.md (edited or the team's own)`

#### BHV-init-064: Report the template with upgrade --dry-run

- Status: active
- Given: the folder of BHV-init-055
- When: `dd-dev upgrade --dry-run` runs on it
- Then: the output has `would keep .github/pull_request_template.md (edited or the team's own); dd-dev's template: `
  followed by the URL, and the template keeps its bytes

### Upgrade dry run

With `--dry-run`, `upgrade` runs the pinned version as usual, prints what it would do, and writes nothing in `path`.

#### BHV-init-042: Write nothing with upgrade --dry-run

- Status: active
- Given: a folder on which an earlier version's `init` has run, whose `AGENTS.md` has a line added by the team, and
  whose pinned version's default `AGENTS.md` differs from the running version's in one rule
- When: `dd-dev upgrade --dry-run` runs on it
- Then: it prints a `would` line for each file, including `would keep AGENTS.md (edited)` with the two file names,
  every file in the folder has the same bytes as before, and it exits 0

## Choices

- The rules in `AGENTS.md` link to dd-dev's reasons by default, or to proposed ADRs with a flag: ADR-init-00001.
- The templates live in `.dd-dev/templates/`, and the output is the same per version: ADR-init-00002.
- `AGENTS.md` is the only instruction file, so `init` warns about a `CLAUDE.md`: ADR-shared-00015.
- `init` is a subcommand with flags and `--dry-run`, a public interface: ADR-shared-00028.
- The skills are written to both `.agents/skills/` and `.claude/skills/`, managed by dd-dev: ADR-init-00003. One skill
  set serves both profiles, and each skill ends with a handoff: ADR-shared-00016; their names: ADR-shared-00017.
- `ddd-review` runs in a session that did not write the change: ADR-shared-00045.
- The skills read and write `.dd-dev/HANDOFF.md`, which a `.dd-dev/.gitignore` written by `init` keeps out of git:
  ADR-shared-00046.
- The version is pinned in `.dd-dev/version`; `AGENTS.md` refers to it and the skills name it: ADR-shared-00047.
- Rule 11 of `AGENTS.md` states ADR-shared-00044.
- An ADR holds the choice, its reasons and its commitments, and the spec the complete definition: ADR-shared-00057. The
  process ADRs name no validator rule ID: ADR-init-00001.
- spec-level: adopters get that rule as a process ADR of its own (decided by @pigfoot on 2026-12-29), since it has
  options of its own and a team can reject it alone. It is the last rule, 14, so the IDs of the other thirteen do not
  change between versions.
- spec-level: the texts are quoted here, as for the pull request template, so that a review of the spec is a review of
  what agents are told.
- Exit codes 0 and 2: ADR-validator-00003.
- `upgrade` upgrades to the running version, named with `@latest` in the guide; same version, downgrade and a missing
  version file are handled as in [Versions](#versions): ADR-init-00004.
- The pinned version's files come from running its `init` through `npx`, which needs npm (ADR-shared-00025), with a
  fallback when it cannot run: ADR-init-00005.
- An edited team file is kept, with `.dd-dev-new` and `.dd-dev-diff` beside it: ADR-init-00006.
- An upgrade never writes under `docs/adrs/`, and an `AGENTS.md` written with `--process-adrs` counts as edited:
  ADR-init-00007.
- Managed files follow the running version and are recreated when deleted; team files are replaced only when unedited
  and never recreated: ADR-init-00008.
- The pull request template in `.github/`, skipped when the repository has one: ADR-init-00009; its sections:
  ADR-init-00010; the sentences that tell agents to follow it: ADR-init-00011; an upgrade replaces it only when
  unedited and otherwise keeps it with a note: ADR-init-00012.
- spec-level: whether the template is present is read from the listing of `.github/` with the exact name, so a file
  system that ignores case gives the same lines as one that does not; when several templates exist elsewhere, the
  output names the first by path in UTF-16 code-unit order; a `.github` that is not a folder is reported and skipped,
  in `init` and in `upgrade`, rather than failing the run, as an existing file is.
- spec-level: a present template that the pinned version did not write is taken as dd-dev's when it equals the running
  version's text, and otherwise kept with the link, since that version's template is new to the team.
- spec-level: the kept template's line links to dd-dev's template only when the pinned and running templates differ,
  so an upgrade that did not change the template adds no noise.
- spec-level: the first version asks no questions; prompts and non-interactive answers can be added later without
  breaking the command (ADR-shared-00028).
- spec-level: an existing file is skipped and reported, and the run still exits 0, so `init` can be run again safely.
- spec-level: `--process-adrs` refuses a folder that holds an ADR file, by the validator's definition, so its fixed
  numbering never collides; the index is generated, so it is replaced, and a team that ran `init` first can switch by
  deleting `AGENTS.md`.
- spec-level: the flag is named `--process-adrs`, as ADR-init-00001 proposed.
- spec-level: `init` creates no `docs/specs/` folder: git does not keep an empty folder, and the validator needs only
  one of `docs/adrs/`, `docs/specs/` and `AGENTS.md`.
- spec-level: `init` looks for `CLAUDE.md` files from `path` up to the filesystem root, the folders Claude Code reads
  them from.
- spec-level: the Markdown files in `src/init/` are package content that `init` writes into other repositories, not
  documents of this repository, so they stay outside `docs/` (ADR-shared-00015), where the validator would read them.
- spec-level: the fourteen rule texts and the fourteen process ADRs live in `src/init/`; the ADRs are adapted from
  dd-dev's own ADRs for an adopter and mention no dd-dev ADR ID.
- spec-level: `upgrade` reports every file it considered, unchanged ones included, as `init` reports skipped ones, so
  the output shows what was checked; the verbs are listed in [Upgrade command](#upgrade-command).
- spec-level: the unified diff is written by dd-dev's own code, a longest-common-subsequence line diff in GNU
  `diff -u` format, rather than a dependency (decided by @pigfoot on 2026-12-01 after comparing jsdiff, 8 KB in the
  bundle under BSD-3-Clause, and Node's `util.diff`, which Bun lacks).
- spec-level: each `npx` run has 120 seconds, and the temporary folders are removed even when the upgrade fails.
- spec-level: without the pinned version's files, a team file that already holds the running version's text is
  `unchanged` rather than given a `.dd-dev-new` copy of itself, and an absent one is not created, since it may have
  been deleted by the team; a team file at a path the pinned version never wrote is treated the same way.
- spec-level: the version grammar is SemVer 2.0.0's without build metadata, so that only digits, letters, dots and
  dashes reach the Windows shell; `npx` runs with the temporary folder as its working directory, so no path reaches
  the shell.
- spec-level: `.dd-dev/version` is written last, so that an upgrade stopped by a write failure can be run again from
  the same pinned version.
- spec-level: `updated` and `unchanged` compare bytes, so a CRLF copy of an unedited file is rewritten with LF.
- spec-level: tests stand in for `npx` with a program of the same name, first on `PATH`, that writes a fixture's
  files, so no test reaches the network (ADR-init-00005, Confirmation).

## Acceptance

1. In an empty folder, `dd-dev init` and `dd-dev init --process-adrs`, each followed by `dd-dev validate --strict`,
   exit 0, under Node and Bun, on Linux, macOS and Windows.
2. Every behaviour above has a test that cites it.
3. Every validator rule ID that a skill names is in the validator spec's Rules table; no process ADR names one.
4. Each of the fourteen rules in both `AGENTS.md` texts has exactly one process ADR, and the rule texts of the two are
   the same.
5. Every link target of the default `AGENTS.md` exists in this repository's `src/init/process-adrs/`, and the release
   tag holds them.
6. Each template in `.dd-dev/templates/`, with its placeholders filled in, passes `dd-dev validate --strict`
   (ADR-init-00002).
7. `dd-dev validate` on this repository exits 0 with no errors.
8. Before each release, with network access: `init` by 0.0.1, with and without `--process-adrs`, followed by
   `upgrade` by the version being released, in a folder and in a git repository, passes `dd-dev validate --strict`;
   without `--process-adrs` the folder then holds the released version's files. The tests themselves never reach the
   network.
9. The release tag holds `src/init/templates/pull_request_template.md`, the target of the link an upgrade prints.
