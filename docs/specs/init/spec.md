---
title: "init"
owner: "@pigfoot"
decisions: [ADR-init-00001, ADR-init-00002, ADR-init-00003, ADR-shared-00015, ADR-shared-00016, ADR-shared-00017,
  ADR-shared-00028, ADR-shared-00044, ADR-shared-00045, ADR-shared-00046, ADR-shared-00047, ADR-validator-00003]
---

# init

## Intent

- **Problem:** to adopt Decision-Driven Development, a repository needs an `AGENTS.md` with the workflow's rules, the
  folders the validator reads and templates for the first ADR and spec. Writing them by hand is slow, and a mistake
  shows up only when `dd-dev validate` fails.
- **Goal:** `dd-dev init` writes these files into a repository, so that an agent working there follows the rules from
  the first session and `dd-dev validate` reports nothing right after `init`.
- **Success:** in an empty folder, `dd-dev init`, with or without `--process-adrs`, followed by
  `dd-dev validate --strict` exits 0.

## Scope

This spec is the living spec of the `init` capability. The first version writes `AGENTS.md` for the frontier profile,
`docs/adrs/` with its index, the templates in `.dd-dev/templates/`, the five workflow skills, and with
`--process-adrs` the process rules as proposed ADRs (ADR-init-00001); it warns about a `CLAUDE.md`.

Planned, not yet specified (added when they are built): the pull request template; the generated `CODEOWNERS` block; writing `.dd-dev/config.yaml`; the profile
question (frontier or lite) and the co-owners question; printing branch-protection commands; non-interactive answers.
Out of scope: updating files an earlier `init` wrote, which a later upgrade command decides (ADR-init-00002), and
repositories that already hold ADRs, for `--process-adrs`, which an importer decides.

## Constraints

- Writes only the files listed below, under `path`, and creates their folders. It never changes or deletes an existing
  file, except that `--process-adrs` replaces the generated `docs/adrs/index.md`. No network and no git: it works in
  any folder.
- What it writes depends only on the dd-dev version and the flags (ADR-init-00002): no dates, random values or machine
  details; text files use LF line endings.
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
with `--dry-run`, `would create <path>` or `would skip <path> (exists)`. Paths are relative to `path`, with `/`.

Files, in this order:

1. `AGENTS.md`: by default the rules with links to their reasons, the process ADRs in `src/init/process-adrs/` of the
   dd-dev repository named in the package metadata, at the tag `v<version>` of the running dd-dev (ADR-init-00001);
   with `--process-adrs`, the same rules linking to the proposed ADRs written next. The rule texts are in
   `src/init/templates/agents-links.md` and `agents-adrs.md`.
2. With `--process-adrs` only: the thirteen process ADRs `docs/adrs/shared-00001-<slug>.md` to
   `docs/adrs/shared-00013-<slug>.md`, each `status: proposed` with empty `decision-makers`.
3. `docs/adrs/index.md`: the index `dd-dev index` would generate for the ADR files in the folder once `init` has
   written its own, read from the disk without git. It is generated, not
   written by people, so with `--process-adrs` an existing index is replaced and reported as `created`; without the
   flag an existing index is kept like any other file.
4. `.dd-dev/templates/adr.md` and `.dd-dev/templates/spec.md` (ADR-init-00002).
5. `.dd-dev/version`, with one line, the running dd-dev version (ADR-shared-00047).
6. `.dd-dev/.gitignore`, with the one line `HANDOFF.md`, so that the skills' handoff stays out of git
   (ADR-shared-00046).
7. The skills `.agents/skills/ddd-<step>/SKILL.md` for the steps `explore`, `decide`, `spec`, `build` and `review`, in
   that order, then the same five under `.claude/skills/` (ADR-init-00003).

#### BHV-init-001: Write the starter files into an empty folder

- Status: active
- Given: an empty folder
- When: `dd-dev init` runs on it
- Then: it creates `AGENTS.md`, `docs/adrs/index.md`, `.dd-dev/templates/adr.md`, `.dd-dev/templates/spec.md`,
  `.dd-dev/version`, `.dd-dev/.gitignore` and the ten skill files, prints one `created <path>` line for each in the order of the file
  list, and exits 0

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
its commands name no version (ADR-shared-00047); the package name is ADR-shared-00017's. It states thirteen numbered rules. By default each ends with a link to its process ADR in
dd-dev's `src/init/process-adrs/`, at the tag of the running version, and `AGENTS.md` mentions no ADR ID outside code
(ADR-init-00001). With `--process-adrs`, each rule links to one of the thirteen proposed ADRs, and every proposed ADR
is linked by one rule.

#### BHV-init-004: Link each rule to its reason at the running version

- Status: active
- Given: an empty folder
- When: `dd-dev init` runs on it with dd-dev at version `<version>`
- Then: `AGENTS.md` has thirteen numbered rules, each linking to a different file under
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

- Status: active
- Given: an empty folder
- When: `dd-dev init --process-adrs` runs on it
- Then: it creates thirteen ADRs in `docs/adrs/`, each with `status: proposed`, and `AGENTS.md` has thirteen numbered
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

- Status: active
- Given: an empty folder on which `dd-dev init` has run, and whose `AGENTS.md` was then deleted
- When: `dd-dev init --process-adrs` runs on it
- Then: it creates `AGENTS.md` and the thirteen ADRs, replaces `docs/adrs/index.md` with one that lists them, reports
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
- Exit codes 0 and 2: ADR-validator-00003.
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
- spec-level: the thirteen rule texts and the thirteen process ADRs live in `src/init/`; the ADRs are adapted from
  dd-dev's own ADRs for an adopter, name the validator rules that enforce them and mention no dd-dev ADR ID.

## Acceptance

1. In an empty folder, `dd-dev init` and `dd-dev init --process-adrs`, each followed by `dd-dev validate --strict`,
   exit 0, under Node and Bun, on Linux, macOS and Windows.
2. Every behaviour above has a test that cites it.
3. Every validator rule ID that a process ADR names exists in the validator spec's Rules table.
4. Each of the thirteen rules in both `AGENTS.md` texts has exactly one process ADR, and the rule texts of the two are
   the same.
5. Every link target of the default `AGENTS.md` exists in this repository's `src/init/process-adrs/`, and the release
   tag holds them.
6. Each template, with its placeholders filled in, passes `dd-dev validate --strict` (ADR-init-00002).
7. `dd-dev validate` on this repository exits 0 with no errors.
