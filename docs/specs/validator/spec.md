---
title: "Validator"
owner: "@pigfoot"
decisions: [ADR-shared-00001, ADR-shared-00002, ADR-shared-00003, ADR-shared-00004, ADR-shared-00008, ADR-shared-00009,
  ADR-shared-00010, ADR-shared-00011, ADR-shared-00019, ADR-shared-00020, ADR-shared-00021, ADR-shared-00022,
  ADR-shared-00024, ADR-shared-00025, ADR-shared-00028, ADR-shared-00029, ADR-shared-00030, ADR-shared-00031,
  ADR-shared-00032, ADR-shared-00033, ADR-shared-00034, ADR-shared-00035, ADR-shared-00036, ADR-shared-00040,
  ADR-shared-00041, ADR-shared-00042, ADR-shared-00043, ADR-shared-00047, ADR-shared-00048, ADR-shared-00049,
  ADR-shared-00051, ADR-shared-00052, ADR-shared-00053, ADR-shared-00055, ADR-init-00003, ADR-validator-00001,
  ADR-validator-00002, ADR-validator-00003, ADR-validator-00004, ADR-validator-00005, ADR-validator-00006, ADR-validator-00007, ADR-validator-00009]
---

# Validator

## Intent

- **Problem:** the rules in the ADRs are only text. Nothing tells an author or an agent that an ADR is missing
  the reasons for a rejected option, that it uses a malformed ID, or that a spec cites a decision that is not
  accepted. ADR-shared-00009 calls for a validator that enforces them.
- **Goal:** `dd-dev validate` reads the files of one repository and reports every finding of the rules below that
  it can determine in one run, each with a file, line, column and rule ID, and a fix hint where the message alone does not give the
  fix.
- **Success:** this repository passes with no errors (warnings are allowed), and each rule has a test that changes
  the valid fixture so that it fails that rule.

## Scope

This spec is the living spec of the `validator` capability (ADR-shared-00022): it describes what the validator
does and is edited in place as it grows. The current behaviour is static checks of one repository and, with
`--base`, the behaviour rules that compare it with its base (ADR-validator-00006); `decisions`
lists the ADRs whose rules it implements and every ADR its Choices cite (ADR-shared-00021).

Planned, not yet specified (added to this spec when they are built):

- Other rules that compare a base and a head: a revision bump on an edit to an accepted ADR (ADR-shared-00004),
  the editorial-class check (ADR-shared-00007), the impact list (ADR-shared-00006), gate paths and running from the
  base branch (ADR-shared-00009), the status of cited ADRs read from the base branch (ADR-shared-00004), and ID
  collisions against the base branch (ADR-shared-00003).
- A warning when a change makes an `applies-to` entry of an accepted ADR stop matching, because it deleted or renamed
  the last file the entry matched (ADR-shared-00031). Matching runs git with a `:(glob)` pathspec
  (ADR-validator-00005), so this rule, unlike the static rules, runs git commands.
- The second gate of ADR-shared-00010: a behaviour change cites a spec or carries the `no-spec:trivial` label. It
  needs the PR's diff and labels, like the rules above.
- The check that the tests citing a newly `active` behaviour fail on the base and pass on the head (ADR-shared-00035),
  after its spike and its own ADR.
- More config keys. The config file and its first key, `test-files`, are specified below (Configuration). The other
  paths below are fixed by ADRs, so making them configurable would need those ADRs revised, except the task-file
  paths, which ADR-shared-00032 makes configurable; until a key exists for them they are fixed at the defaults below.

Out of scope (other capabilities): the review agent, verdict records and the merge-time blob-ID check
(ADR-shared-00012, ADR-shared-00013); `init`, skills and templates. Fixing files automatically is out of scope,
except for `index --write`.

## Constraints

- Reads the repository's files as ADR-validator-00007 lists them: `AGENTS.md`, the Markdown files under `docs/`, the
  test files, the skill files and `.dd-dev/config.yaml`; with `--base`, also `.dd-dev/version` and the base's files,
  from git objects (ADR-validator-00006). Writes only `docs/adrs/index.md`, and only with `index --write`, apart from
  temporary folders outside the root that it removes. No network, except one `npm view` call with `--base` when the head
  pins another dd-dev version (ADR-shared-00052). The only git commands are those of ADR-validator-00006, -00007 and
  -00009, with their hardening. When dd-dev is started by `npx` inside a checkout, npm passes that checkout's `.npmrc`
  settings to it as `npm_config_*` variables, which reach the `npm view` call, so a pull request's `.npmrc` can name
  another registry; a local `--base` run is therefore advisory, and the gate is CI, whose templates start `npx` outside
  the checkout (ADR-shared-00049, ADR-shared-00052). Symbolic links are followed; the tool does not check that their
  targets are inside the root.
- Paths: ADRs in `docs/adrs/` (ADR-shared-00003), superseded ones in `docs/adrs/superseded/` and rejected ones in
  `docs/adrs/rejected/` (ADR-shared-00008), specs in `docs/specs/<capability>/spec.md` (ADR-shared-00022), the index
  at `docs/adrs/index.md` (ADR-shared-00029), task files in `docs/tasks/` and finished ones in `docs/tasks/archive/`
  (ADR-shared-00032).

## Behaviour

### Commands

| Command | Effect | Exit code |
| --- | --- | --- |
| `dd-dev validate [--json] [--strict] [--base <ref>] [path]` | Runs every rule on the repository whose root is `path` (default: the current directory). `--base` also runs the base/head rules, comparing `path` with the merge base of `<ref>` and `HEAD` (ADR-validator-00006); without it they do not run. `--json` prints one JSON document instead of lines. `--strict` makes warnings fail the run: it exits 1 when there are warnings and no errors; severities and the summary are unchanged. | 0 no errors; 1 errors, or warnings with `--strict`; 2 tool failure |
| `dd-dev index [--write] [path]` | Prints the generated ADR index; `--write` writes it to `docs/adrs/index.md` | 0, or 2 on tool failure |
| `dd-dev --help`, `dd-dev -h`, `dd-dev --version` | Prints the usage or the version | 0 |
| `dd-dev` | Prints the usage on stderr | 2 |

A tool failure is a missing or unknown command, an unknown flag, more than one path, a path that is not a directory, a
path that contains none of `docs/adrs/`, `docs/specs/` and `AGENTS.md`, a file that cannot be read, a file that `index
--write` cannot write, or `index` while an ADR has a DDV-ADR-001 finding. Where git is needed (`path` has `.git`,
`--base` is given, or the config that applies has `test-files` entries), also a missing git or one older than 2.41.0, a
git call that times out, exits non-zero or prints output that cannot be parsed (ADR-validator-00007); and with `--base`,
a `path` without `.git`, a ref that does not resolve to a commit, or no merge base (ADR-validator-00006). Also a config
that applies and is invalid (ADR-shared-00048); when the config that applies has `test-files` entries, a path git
refuses to load into the temporary index (ADR-validator-00009); and with `--base`, when the head pins another version,
an `npm view` call that fails, times out or prints output dd-dev cannot read, or, for a version from the first release
that publishes the config schema on, output without the schema (ADR-shared-00052). On a tool failure the message goes to
stderr and nothing to stdout.

Output and exit codes follow ADR-validator-00003. Human output is one line per finding,
`<file>:<line>:<column> <severity> <rule> <message>`, where the message is followed by the hint, after one space,
when there is one. Lines are sorted by file, line, column and rule:

```text
docs/adrs/shared-00002-second.md:39:1 error DDV-ADR-007 Rejected option "Option B" has no Pros and Cons subsection. Add "### Option B" with at least one "* Bad, because" line.
```

A summary line follows: `2 errors, 1 warning in 23 files`, where the files are all files the run examined.

JSON output, with `hint` present only when there is one; consumers must accept fields they do not know, because
adding a field is not a breaking change (ADR-validator-00003). The schema is `schema/validate-output.schema.json`.

```json
{ "version": 1,
  "findings": [ { "rule": "", "severity": "", "file": "", "line": 1, "column": 1, "message": "", "hint": "" } ],
  "summary": { "errors": 0, "warnings": 0, "files": 0 } }
```

##### BHV-validator-017: Exit 0 with a summary when nothing is found

- Status: active
- Given: a repository in which no rule finds anything
- When: `dd-dev validate` runs on it
- Then: it exits 0 and prints a summary line that starts `0 errors, 0 warnings`

##### BHV-validator-018: Exit 1 with one line per finding

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR file has `status: maybe`
- When: `dd-dev validate` runs on it
- Then: it exits 1 and prints the finding as one line, `<file>:<line>:<column> error DDV-ADR-002 <message>`, at the line
  of `status`

##### BHV-validator-019: Warnings alone do not fail the run

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the Decision Outcome of one ADR has a line
  `Decision 2: also do this.`, a DDV-ADR-011 warning
- When: `dd-dev validate` runs on it
- Then: it exits 0

##### BHV-validator-020: Fail on warnings with --strict

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the Decision Outcome of one ADR has a line
  `Decision 2: also do this.`, a DDV-ADR-011 warning
- When: `dd-dev validate --strict` runs on it
- Then: it exits 1

##### BHV-validator-021: Keep severities and the summary with --strict

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the Decision Outcome of one ADR has a line
  `Decision 2: also do this.`, a DDV-ADR-011 warning
- When: `dd-dev validate --strict` runs on it
- Then: it reports DDV-ADR-011 as a warning and prints a summary that contains `0 errors, 1 warning in`

##### BHV-validator-022: Print JSON that the output schema accepts

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR file has `status: maybe`
- When: `dd-dev validate --json` runs on it
- Then: it exits 1 and prints one JSON document that the output schema accepts, whose summary counts at least one error

##### BHV-validator-023: Accept unknown fields in the output schema

- Status: active
- Given: a `--json` output document with fields the schema does not list, in the document and in its summary
- When: it is checked against the output schema
- Then: the schema accepts it, and `schema/validate-output.schema.json` does not set `additionalProperties` to false

##### BHV-validator-024: Exit 2 when the path does not exist

- Status: active
- Given: a path that does not exist
- When: `dd-dev validate` runs on it
- Then: it exits 2 and prints nothing on stdout

##### BHV-validator-025: Exit 2 when the path has no Decision-Driven Development content

- Status: active
- Given: an empty folder
- When: `dd-dev validate` or `dd-dev index` runs on it
- Then: it exits 2, prints nothing on stdout and prints a message starting `dd-dev:` on stderr

##### BHV-validator-026: Exit 2 on an unknown flag

- Status: active
- Given: a repository that passes `dd-dev validate`
- When: `dd-dev validate --nope` runs on it
- Then: it exits 2 and prints nothing on stdout

##### BHV-validator-027: Exit 2 on more than one path

- Status: active
- Given: a repository that passes `dd-dev validate`
- When: `dd-dev validate` runs with the repository's path twice
- Then: it exits 2 and prints nothing on stdout

##### BHV-validator-028: Exit 2 when a file cannot be read

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `docs/broken.md` is a symbolic link to a file that
  does not exist
- When: `dd-dev validate` runs on it
- Then: it exits 2 and prints nothing on stdout

##### BHV-validator-029: Print the usage on stderr without a command

- Status: active
- Given: `dd-dev` is installed
- When: `dd-dev` runs with no arguments
- Then: it exits 2, prints nothing on stdout and prints the usage on stderr

##### BHV-validator-030: Print the usage with --help

- Status: active
- Given: `dd-dev` is installed
- When: `dd-dev --help` or `dd-dev -h` runs
- Then: it exits 0

##### BHV-validator-031: Print the version

- Status: active
- Given: `dd-dev` is installed
- When: `dd-dev --version` runs
- Then: it exits 0 and prints a version number such as `1.2.3`

##### BHV-validator-032: Exit 2 on an unknown command

- Status: active
- Given: a command that dd-dev does not have, such as `nope`
- When: `dd-dev nope` runs
- Then: it exits 2 and prints nothing on stdout

##### BHV-validator-033: Print the index without writing it

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `docs/adrs/index.md` is deleted
- When: `dd-dev index` runs on it
- Then: it exits 0, prints the index that was deleted, and does not write `docs/adrs/index.md`

##### BHV-validator-034: Refuse to write the index while an ADR's front matter does not parse

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the front matter of one ADR file has a YAML syntax
  error
- When: `dd-dev index --write` runs on it
- Then: it exits 2, prints nothing on stdout and leaves `docs/adrs/index.md` unchanged

##### BHV-validator-035: Bring the index up to date with --write

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's title changes, so the index is stale
- When: `dd-dev validate` runs, then `dd-dev index --write`, then `dd-dev validate` again
- Then: `dd-dev validate` exits 1 before `dd-dev index --write` and 0 after it, and `dd-dev index --write` exits 0

##### BHV-validator-036: Exit 0 with --base on a repository without findings

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`
- When: `dd-dev validate --base main` runs on it
- Then: it exits 0

##### BHV-validator-037: Exit 2 when --base has no ref

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`
- When: `dd-dev validate <path> --base` runs, with nothing after `--base`
- Then: it exits 2, prints nothing on stdout and says on stderr that `--base needs a ref`

##### BHV-validator-038: Exit 2 when index is given --base

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`
- When: `dd-dev index --base main` runs on it
- Then: it exits 2

##### BHV-validator-039: Take a branch, a tag or a commit ID as the base

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`, tagged `v1`, then on a new branch
  `feature` the `planned` behaviour of the spec `docs/specs/sample/spec.md` set to `active` in the working tree, with no
  test file changed
- When: `dd-dev validate --base <ref>` runs with `main`, with `v1` and with the commit ID of `main`
- Then: each run reports DDV-BHV-010 for that behaviour and no other base/head finding

##### BHV-validator-040: Count untracked files in the change

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`, then the `planned` behaviour of the
  spec `docs/specs/sample/spec.md` set to `active` and an untracked test file that cites it
- When: `dd-dev validate --base main` runs, then runs again after the untracked test file is deleted
- Then: the first run reports no base/head finding, and the second reports DDV-BHV-010 for that behaviour

##### BHV-validator-041: Compare a branch behind its base with the fork point

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`, a branch `feature` made from it,
  and a later commit on `main` that adds a behaviour
- When: `dd-dev validate --base main` runs on `feature`
- Then: it reports no base/head finding

##### BHV-validator-042: Fail when the base names no commit

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`
- When: `dd-dev validate --base nope` runs on it
- Then: it ends as a tool failure saying that `--base nope` does not name a commit

##### BHV-validator-043: Fail when the base starts with a dash

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`
- When: `dd-dev validate` runs with `--version` as the ref of `--base`
- Then: it ends as a tool failure saying that the ref does not name a commit

##### BHV-validator-044: Fail when the base is a tree

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`
- When: `dd-dev validate` runs with `HEAD^{tree}` as the ref of `--base`
- Then: it ends as a tool failure saying that the ref does not name a commit

##### BHV-validator-045: Fail when the repository has no commit

- Status: active
- Given: a git repository that holds the files of a repository that passes `dd-dev validate`, with no commit
- When: `dd-dev validate --base main` runs on it
- Then: it ends as a tool failure saying that the ref does not name a commit

##### BHV-validator-046: Fail when --base is given a folder without .git

- Status: active
- Given: a folder without `.git` that passes `dd-dev validate`
- When: `dd-dev validate --base main` runs on it
- Then: it ends as a tool failure saying that the path has no `.git`

##### BHV-validator-047: Fail when a shallow clone lacks the merge base

- Status: active
- Given: a depth-1 clone of a merge commit, with the merge commit's first parent fetched at depth 1
- When: `dd-dev validate --base <first parent>` runs in the clone
- Then: it ends as a tool failure saying that there is no merge base and that more history must be fetched

##### BHV-validator-048: Find the merge base in a depth-2 clone of a merge commit

- Status: active
- Given: a depth-2 clone of a merge commit
- When: `dd-dev validate --base <first parent>` runs in the clone
- Then: it reports no base/head finding

##### BHV-validator-049: Fail when git prints output that cannot be parsed

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`, where `git ls-tree` prints output
  that does not follow its format
- When: `dd-dev validate --base main` runs on it
- Then: it ends as a tool failure saying that `git ls-tree` printed output that cannot be parsed

##### BHV-validator-050: Read a base with a submodule entry and a filter attribute

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`, with a later commit on `main` that
  adds a submodule entry under `docs/specs/` and a `.gitattributes` line `*.md filter=not-configured`
- When: `dd-dev validate --base main` runs on it
- Then: it ends without a tool failure and reports no base/head finding

##### BHV-validator-051: Fail when git is older than 2.41.0

- Status: active
- Given: a git repository in which `git --version` reports 2.40.9
- When: `dd-dev validate` runs on it
- Then: it ends as a tool failure saying that git 2.41.0 or later is required and 2.40.9 was found

##### BHV-validator-052: Fail when a git call fails

- Status: active
- Given: a git repository in which `git ls-files` fails with `fatal: detected dubious ownership in repository`
- When: `dd-dev validate` runs on it
- Then: it ends as a tool failure that quotes the error of `git ls-files`

### Configuration

The config file is `.dd-dev/config.yaml` at the root, exactly; `.dd-dev/config.yml` or any other name is not read
(ADR-shared-00042). It is YAML 1.2, one document with a mapping at the top, parsed as front matter is: unique keys,
positions kept. A file that is empty or holds only comments sets nothing, like a missing file. Its one key,
`test-files`, is a mapping with two optional keys, `extend-include` and `extend-exclude`, each a list of strings that
are globs as DDV-ADR-013 checks them (ADR-shared-00051); no other key is allowed at either level. The schema is
`schema/config.schema.json`. `dd-dev index` does not read the config.

The config that applies is the working tree's without `--base`, and the base's, read from git objects, with `--base`;
when there is no such file, every setting has its default (ADR-shared-00043). A config that applies and is invalid
ends the run as a tool failure whose message names the file, the line and the problem, as the DDV-CFG rules state
them (ADR-shared-00048). With `--base`, the DDV-CFG rules check the head's config, which does not apply.

The head's config is checked against a JSON Schema with dd-dev's own checker for the schema subset of
ADR-shared-00052. When the head has a config and its `.dd-dev/version` holds a version other than the running
dd-dev's, the schema is the one that version publishes: dd-dev runs
`npm view @decision-driven/dd-dev@<version> version dd-dev --json` from a new temporary folder outside the root, with
a time-out of 60 seconds, and reads `dd-dev.configSchema` from its output. A version that comes before the first
release that publishes the schema, by SemVer 2.0.0 precedence (so a pre-release of that release comes before it), is
not fetched or checked (DDV-CFG-005). Otherwise, and when the head has no `.dd-dev/version`, the schema is the running
version's own. When the head has no config, nothing is checked or fetched.

##### BHV-validator-191: Fail on an invalid config that applies

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `.dd-dev/config.yaml` is added with the key
  `tests: true` on its first line
- When: `dd-dev validate` runs on the repository
- Then: it exits 2, prints nothing on stdout and names `.dd-dev/config.yaml`, line 1 and `tests` on stderr

##### BHV-validator-192: Ignore a config named config.yml

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `.dd-dev/config.yml` is added with the key
  `tests: true`
- When: `dd-dev validate` runs on the repository
- Then: it exits 0

##### BHV-validator-193: Accept a config that holds only comments

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `.dd-dev/config.yaml` is added holding only the
  line `# no settings yet`
- When: `dd-dev validate` runs on the repository
- Then: it exits 0

##### BHV-validator-194: Apply the working tree's config without --base

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with no config, then in the
  working tree a config added whose `test-files.extend-include` is `["e2e/**"]`, and `e2e/a.ts` added citing a
  behaviour ID no spec defines
- When: `dd-dev validate` runs on it without `--base`
- Then: it reports DDV-BHV-006 in `e2e/a.ts`

##### BHV-validator-195: Apply the base's config with --base

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with a config whose
  `test-files.extend-include` is `["e2e/**"]`, then in the working tree that entry removed and `e2e/a.ts` added
  citing a behaviour ID no spec defines
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-BHV-006 in `e2e/a.ts`

##### BHV-validator-196: Apply the defaults when the base has no config

- Status: active
- Given: the repository of BHV-validator-194
- When: `dd-dev validate --base main` runs on it
- Then: it reports no DDV-BHV-006 in `e2e/a.ts` and no DDV-CFG finding

##### BHV-validator-197: Fail on an invalid base config with --base

- Status: active
- Given: a git repository that passes `dd-dev validate`, changed so that a config with the key `tests: true` is added,
  then committed on branch `main`, then in the working tree that key removed
- When: `dd-dev validate --base main` runs on it
- Then: it exits 2 and names `.dd-dev/config.yaml` and `tests` on stderr

##### BHV-validator-198: Fetch the schema from outside the repository

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with `.dd-dev/version` holding the
  running dd-dev's version, then in the working tree `.dd-dev/version` set to a later version and a config added with
  `test-files`, and a stand-in `npm` first on `PATH` that records its arguments and working directory and prints a
  schema for that version
- When: `dd-dev validate --base main` runs on it
- Then: the stand-in `npm` was called once, with `view`, `@decision-driven/dd-dev@<that version>`, `version`,
  `dd-dev` and `--json`, from a folder outside the repository, and that folder no longer exists

##### BHV-validator-199: Do not fetch a schema when the head has no config

- Status: active
- Given: the repository of BHV-validator-198, without the config
- When: `dd-dev validate --base main` runs on it
- Then: it exits 0, and the stand-in `npm` was not called

##### BHV-validator-200: Fail when the head's version cannot be fetched

- Status: active
- Given: the repository of BHV-validator-198, with a stand-in `npm` that prints an `E404` error object and exits 1
- When: `dd-dev validate --base main` runs on it
- Then: it exits 2 and names the head's version on stderr

##### BHV-validator-201: Fail when the fetched output cannot be read

- Status: active
- Given: the repository of BHV-validator-198, with a stand-in `npm` that prints `not json` and exits 0
- When: `dd-dev validate --base main` runs on it
- Then: it exits 2 and names the head's version on stderr

##### BHV-validator-202: Fail when a version that should publish the schema has none

- Status: active
- Given: the repository of BHV-validator-198, with a stand-in `npm` that prints only the version string
- When: `dd-dev validate --base main` runs on it
- Then: it exits 2 and names the head's version on stderr

### Rules

*ADR files* are the Markdown files in `docs/adrs/`, `docs/adrs/superseded/` and `docs/adrs/rejected/` whose name
starts with a lowercase letter and has a dash, five digits and a dash, whatever their status; DDV-ADR-003 then
checks the exact name. Only `docs/adrs/index.md` is exempt. *Spec files* are the files `docs/specs/<capability>/spec.md`.
*Task files* are the Markdown files directly in `docs/tasks/`; no rule reads `docs/tasks/archive/`. *Test files* are
the repository's files that are not Markdown files under `docs/`, that have no folder named `fixtures` or `testdata`
in their path, compared without case, and that have one of these (ADR-shared-00041): a folder named `test`, `tests`
or `__tests__`, compared without case, anywhere in their path; a folder whose name ends in `Tests`, with that case,
after at least one character; a folder directly inside a folder named `src` whose name matches
`^(test|[a-z][A-Za-z0-9]*Test)([A-Z][A-Za-z0-9]*)?$` and is not `testFixtures`; or a name that matches `*.test.*`,
`*_test.*`, `*.spec.*`, `test_*.py`, `tests.py` or `tests.rs`; plus the files that an `extend-include` entry of the
config that applies matches, minus those that an `extend-exclude` entry matches, and never a Markdown file under
`docs/` (ADR-shared-00051). Entries are matched with git's `:(glob)` meaning by loading the paths into a temporary
git index, only when the config has entries (ADR-validator-00009). With `--base`, the config that applies decides the
test files of both the head and the base. *Skill files* are the repository's files `.agents/skills/<name>/SKILL.md`
and `.claude/skills/<name>/SKILL.md` whose `<name>` starts with `ddd-`: the skills
`dd-dev init` writes (ADR-init-00003). A *behaviour* is a heading inside a spec's `## Behaviour` section whose text starts with `BHV-`,
with the bullets that follow it; its *text* is its Given, When and Then values, each with its continuation lines
joined and runs of white space collapsed to one space. A behaviour ID is *cited* where a match of
`\bBHV-([a-z0-9]+(-[a-z0-9]+)*)-([0-9]{3})\b` (ADR-shared-00034) appears: anywhere in a test file, and outside code
in Markdown. A *change* is the set of paths git reports as added, deleted or modified between the merge base and the
working tree, plus untracked files that are not ignored (ADR-validator-00006).
A finding points at the offending key, value, heading or line; when the item is missing, at its parent (the
front-matter block, or the heading that should contain it); a finding about a whole file points at 1:1. Heading and
line findings use column 1. A check that needs a section, a front-matter value or the chosen option that an earlier
finding reports as missing or malformed is skipped until that is fixed.

Each rule is stated in full under its own heading below the table, with its behaviours as examples under it; the
table is an index of those headings (ADR-shared-00036).

| Rule | Severity | Title |
| --- | --- | --- |
| DDV-ADR-001 | error | [Front matter parses](#ddv-adr-001-front-matter-parses) |
| DDV-ADR-002 | error | [Front matter matches the schema](#ddv-adr-002-front-matter-matches-the-schema) |
| DDV-ADR-003 | error | [ID, scope, file name and title](#ddv-adr-003-id-scope-file-name-and-title) |
| DDV-ADR-004 | error | [Unique IDs](#ddv-adr-004-unique-ids) |
| DDV-ADR-005 | error | [Sections in order](#ddv-adr-005-sections-in-order) |
| DDV-ADR-006 | error | [One chosen option](#ddv-adr-006-one-chosen-option) |
| DDV-ADR-007 | error | [Pros and cons of rejected options](#ddv-adr-007-pros-and-cons-of-rejected-options) |
| DDV-ADR-008 | error | [Decision drivers](#ddv-adr-008-decision-drivers) |
| DDV-ADR-009 | error | [Revision count](#ddv-adr-009-revision-count) |
| DDV-ADR-010 | error | [Archive folders and supersede chains](#ddv-adr-010-archive-folders-and-supersede-chains) |
| DDV-ADR-011 | warning | [One decision per ADR](#ddv-adr-011-one-decision-per-adr) |
| DDV-ADR-012 | warning | [Scope names a capability](#ddv-adr-012-scope-names-a-capability) |
| DDV-ADR-013 | error | [Valid applies-to entries](#ddv-adr-013-valid-applies-to-entries) |
| DDV-ADR-014 | error | [Decision text mentions are in depends-on](#ddv-adr-014-decision-text-mentions-are-in-depends-on) |
| DDV-REF-001 | error | [ADR mentions resolve](#ddv-ref-001-adr-mentions-resolve) |
| DDV-REF-003 | warning | [No mention of a superseded ADR outside ADRs](#ddv-ref-003-no-mention-of-a-superseded-adr-outside-adrs) |
| DDV-REF-004 | warning | [No superseded ADR in depends-on, or in a proposed ADR's follows-from](#ddv-ref-004-no-superseded-adr-in-depends-on-or-in-a-proposed-adrs-follows-from) |
| DDV-SPEC-001 | error | [Spec front matter](#ddv-spec-001-spec-front-matter) |
| DDV-SPEC-003 | error | [Link to the design file](#ddv-spec-003-link-to-the-design-file) |
| DDV-SPEC-004 | error | [Spec location](#ddv-spec-004-spec-location) |
| DDV-SPEC-005 | error | [Choices section](#ddv-spec-005-choices-section) |
| DDV-SPEC-006 | error | [Choices citations are in decisions](#ddv-spec-006-choices-citations-are-in-decisions) |
| DDV-SPEC-007 | error | [Cited ADRs are accepted or superseded](#ddv-spec-007-cited-adrs-are-accepted-or-superseded) |
| DDV-SPEC-008 | error | [No new citation of a superseded ADR](#ddv-spec-008-no-new-citation-of-a-superseded-adr) |
| DDV-SPEC-009 | warning | [A changed spec cites no ADR with a proposed follow-up](#ddv-spec-009-a-changed-spec-cites-no-adr-with-a-proposed-follow-up) |
| DDV-BHV-001 | error | [Behaviour headings](#ddv-bhv-001-behaviour-headings) |
| DDV-BHV-002 | error | [Status, Given, When and Then](#ddv-bhv-002-status-given-when-and-then) |
| DDV-BHV-003 | error | [Unique behaviour IDs](#ddv-bhv-003-unique-behaviour-ids) |
| DDV-BHV-004 | error | [No behaviours for a capability ending in three digits](#ddv-bhv-004-no-behaviours-for-a-capability-ending-in-three-digits) |
| DDV-BHV-005 | error | [Active behaviours are cited](#ddv-bhv-005-active-behaviours-are-cited) |
| DDV-BHV-006 | error | [Test citations are defined](#ddv-bhv-006-test-citations-are-defined) |
| DDV-BHV-007 | error | [Markdown citations are defined](#ddv-bhv-007-markdown-citations-are-defined) |
| DDV-BHV-008 | error | [A new behaviour starts planned](#ddv-bhv-008-a-new-behaviour-starts-planned) |
| DDV-BHV-009 | error | [Changed text goes back to planned](#ddv-bhv-009-changed-text-goes-back-to-planned) |
| DDV-BHV-010 | error | [Activating keeps the text and changes a citing test](#ddv-bhv-010-activating-keeps-the-text-and-changes-a-citing-test) |
| DDV-BHV-011 | error | [Leaving active is a docs-only change](#ddv-bhv-011-leaving-active-is-a-docs-only-change) |
| DDV-BHV-012 | error | [No behaviour disappears and retired ones stay](#ddv-bhv-012-no-behaviour-disappears-and-retired-ones-stay) |
| DDV-BHV-013 | warning | [No citation of a retired behaviour](#ddv-bhv-013-no-citation-of-a-retired-behaviour) |
| DDV-TASK-001 | error | [Task front matter](#ddv-task-001-task-front-matter) |
| DDV-TASK-002 | error | [Task file names](#ddv-task-002-task-file-names) |
| DDV-TASK-003 | error | [Task behaviours are defined](#ddv-task-003-task-behaviours-are-defined) |
| DDV-TASK-004 | warning | [Finished task files are archived](#ddv-task-004-finished-task-files-are-archived) |
| DDV-IDX-001 | error | [Index is up to date](#ddv-idx-001-index-is-up-to-date) |
| DDV-SKILL-001 | warning | [Both copies of a skill match](#ddv-skill-001-both-copies-of-a-skill-match) |
| DDV-CFG-001 | error | [Config parses](#ddv-cfg-001-config-parses) |
| DDV-CFG-002 | error | [Config matches the schema](#ddv-cfg-002-config-matches-the-schema) |
| DDV-CFG-003 | error | [Valid test-files entries](#ddv-cfg-003-valid-test-files-entries) |
| DDV-CFG-004 | error | [The head's pinned version can check the config](#ddv-cfg-004-the-heads-pinned-version-can-check-the-config) |
| DDV-CFG-005 | warning | [The head's pinned version publishes its schema](#ddv-cfg-005-the-heads-pinned-version-publishes-its-schema) |

#### DDV-ADR-001: Front matter parses

- Severity: error
- Applies to: ADR files
- Source: ADR-validator-00001

The file starts with a front-matter block that parses as YAML, with no duplicate keys. A file with no front-matter
block, or whose block opens with `---` and is never closed, fails this rule. A UTF-8 byte-order mark before the block
and trailing spaces on its `---` lines are allowed.

##### BHV-validator-001: Report an ADR without front matter

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR file has no front-matter block
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-001 as an error at line 1 of that file

##### BHV-validator-002: Report front matter that is never closed

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR file opens its front matter with `---` and
  has no closing `---`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-001 as an error at line 1 of that file

##### BHV-validator-003: Report front matter that is not valid YAML

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the front matter of one ADR file has a YAML syntax
  error, such as `status: [accepted`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-001 as an error in that file, at a line inside its front matter

##### BHV-validator-004: Report a duplicate key

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the front matter of one ADR file has the key
  `status` twice
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-001 as an error at the line of the second `status`

##### BHV-validator-005: Accept a byte-order mark before the front matter

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR file starts with a UTF-8 byte-order mark
  before its front matter
- When: `dd-dev validate` runs on the repository
- Then: it reports nothing

##### BHV-validator-006: Accept trailing spaces on the front-matter fences

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the opening and closing `---` lines of one ADR file
  end with spaces
- When: `dd-dev validate` runs on the repository
- Then: it reports nothing

#### DDV-ADR-002: Front matter matches the schema

- Severity: error
- Applies to: ADR files
- Source: ADR-shared-00001, ADR-shared-00020, ADR-shared-00053, ADR-shared-00055

Front matter matches the schema. This is the complete list of keys (ADR-shared-00001): required `id` (string),
`title` (non-empty string), `status` (proposed, accepted, rejected, superseded), `scope` (non-empty string),
`applies-to` (list of strings), `decision-makers` (list of strings), `revision` (integer ≥ 1), `superseded-by` (string or
null; its target is checked by DDV-ADR-010); optional `consulted` and `informed` (lists of strings), `follows-from` and
`depends-on`; no unknown keys. Empty front matter fails this rule.

`follows-from` (ADR-shared-00053) is a non-empty list of distinct strings, each of the form `ADR-<scope>-<NNNNN>` that
DDV-ADR-003 checks for `id`. An entry that has that form but names no ADR is reported by DDV-REF-001.

`depends-on` (ADR-shared-00055) has the same form as `follows-from`. An entry that has that
form but names no ADR is reported by DDV-REF-001.

##### BHV-validator-007: Report a missing required key

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the front matter of one ADR file has no `title` key
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-002 as an error at line 1 of that file

##### BHV-validator-008: Report a value the schema does not allow

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR file has `status: maybe`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-002 as an error at the line of `status`

##### BHV-validator-009: Report an unknown key

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the front matter of one ADR file has the extra key
  `foo: 1`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-002 as an error at the line of `foo`

##### BHV-validator-010: Report empty front matter

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR file's front matter is a `---` line
  followed directly by a `---` line
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-002 as an error at line 1 of that file

##### BHV-validator-241: Accept a follows-from list that names an ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 has
  `follows-from: [ADR-shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports no finding

##### BHV-validator-242: Report an empty follows-from list

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 has `follows-from: []`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-002 as an error at the value of `follows-from`

##### BHV-validator-243: Report a follows-from entry that is not an ADR ID

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 has `follows-from: [shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-002 as an error at that entry of `follows-from`

##### BHV-validator-244: Report a repeated follows-from entry

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 has
  `follows-from: [ADR-shared-00001, ADR-shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-002 as an error at the second entry of `follows-from`

##### BHV-validator-254: Accept a depends-on list that names an ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 has
  `depends-on: [ADR-shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports no finding

##### BHV-validator-255: Report an empty depends-on list

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 has `depends-on: []`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-002 as an error at the value of `depends-on`

##### BHV-validator-256: Report a depends-on entry that is not an ADR ID

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 has `depends-on: [shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-002 as an error at that entry of `depends-on`

##### BHV-validator-257: Report a repeated depends-on entry

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 has
  `depends-on: [ADR-shared-00001, ADR-shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-002 as an error at the second entry of `depends-on`

#### DDV-ADR-003: ID, scope, file name and title

- Severity: error
- Applies to: ADR files and `docs/adrs/`
- Source: ADR-shared-00003, ADR-shared-00008

`id` has the form `ADR-<scope>-<NNNNN>` (scope lowercase kebab-case, five digits); `scope` equals the ID's scope; the
file name is `<scope>-<NNNNN>-<slug>.md` with the same scope and number and a lowercase kebab-case slug; the H1 starts
with `# <id>:`; no other Markdown file than `index.md` sits in `docs/adrs/` or its subfolders.

##### BHV-validator-011: Report a malformed ID

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR file has `id: ADR-shared-1`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-003 as an error at the line of `id`

##### BHV-validator-012: Report a scope that differs from the ID

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the ADR with `id: ADR-shared-00001` has
  `scope: cache`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-003 as an error at the line of `scope`

##### BHV-validator-013: Report a file name that differs from the ID

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the ADR with `id: ADR-shared-00001` is renamed to
  `docs/adrs/shared-00009-first.md`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-003 as an error at the line of `id` in that file

##### BHV-validator-014: Report a title heading that does not start with the ID

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's H1 reads `# <title>` instead of
  `# <id>: <title>`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-003 as an error at the line of the H1

##### BHV-validator-015: Report a Markdown file in docs/adrs that is not an ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the file `docs/adrs/notes.md` is added
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-003 as an error at line 1 of `docs/adrs/notes.md`

##### BHV-validator-016: Report an ADR in an unexpected subfolder

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a copy of an ADR is added as
  `docs/adrs/cache/cache-00001-rule.md`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-003 as an error at line 1 of that file

#### DDV-ADR-004: Unique IDs

- Severity: error
- Applies to: ADR files
- Source: ADR-shared-00003

No two ADRs share an ID.

##### BHV-validator-053: Report two ADRs with one ID

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a copy of an ADR is added as
  `docs/adrs/shared-00001-zcopy.md`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-004 as an error at the line of `id` in the copy

#### DDV-ADR-005: Sections in order

- Severity: error
- Applies to: ADR files
- Source: ADR-shared-00001

The required headings exist in this order: Context and Problem Statement, Decision Drivers, Considered Options, Decision
Outcome (with Consequences, then Confirmation, under it), Pros and Cons of the Options, Revisit when, Revisions; More
Information is optional and, when present, sits between Pros and Cons and Revisit when; no other `##` heading is
allowed.

##### BHV-validator-054: Report a section out of order

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `## Revisit when` section comes before
  its `## More Information` section
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-005 as an error at the line of `## More Information`

##### BHV-validator-055: Report a missing required heading

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR has no `### Confirmation` heading
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-005 as an error at the line of `## Decision Outcome`

#### DDV-ADR-006: One chosen option

- Severity: error
- Applies to: ADR files
- Source: ADR-shared-00001, ADR-shared-00002

In Decision Outcome, before its first sub-heading, exactly one paragraph starts `Chosen option: "<title>"`, and
`<title>` equals one bullet under Considered Options.

##### BHV-validator-056: Report a chosen option that is not listed

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `Chosen option:` paragraph names
  `Option C`, which Considered Options does not list
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-006 as an error at the line of that paragraph

##### BHV-validator-057: Report two chosen option paragraphs

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's Decision Outcome has a second paragraph
  that starts `Chosen option:`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-006 as an error at the line of the second paragraph

##### BHV-validator-058: Accept a chosen option paragraph wrapped over two lines

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `Chosen option:` paragraph breaks its
  line inside the quoted title
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-ADR-006 finding

#### DDV-ADR-007: Pros and cons of rejected options

- Severity: error
- Applies to: ADR files
- Source: ADR-shared-00001

Every option other than the chosen one has a `###` subsection with the same title under Pros and Cons, with at least one
`Bad, because` bullet; no subsection names an option that is not listed.

##### BHV-validator-059: Report a rejected option without a subsection

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR has no `### Option B` subsection, although
  Option B is listed and not chosen
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-007 as an error at the line of `## Pros and Cons of the Options`

##### BHV-validator-060: Report a subsection without a Bad bullet

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the only bullet of one ADR's `### Option B`
  subsection starts `Good, because`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-007 as an error at the line of `### Option B`

##### BHV-validator-061: Report a subsection for an option that is not listed

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's Pros and Cons section has a
  `### Option Z` subsection, and Considered Options has no Option Z
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-007 as an error at the line of `### Option Z`

#### DDV-ADR-008: Decision drivers

- Severity: error
- Applies to: ADR files
- Source: ADR-shared-00001

Decision Drivers has at least one bullet.

##### BHV-validator-062: Report Decision Drivers without a bullet

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's Decision Drivers section has a paragraph
  and no bullet
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-008 as an error at the line of `## Decision Drivers`

#### DDV-ADR-009: Revision count

- Severity: error
- Applies to: ADR files
- Source: ADR-shared-00004

`revision` equals the number of `rN,` bullets under Revisions, numbered 1 to N in order.

##### BHV-validator-063: Report a revision that does not match the Revisions bullets

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR has `revision: 2` and a single `r1,` bullet
  under Revisions
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-009 as an error at the line of `revision`

#### DDV-ADR-010: Archive folders and supersede chains

- Severity: error
- Applies to: ADR files
- Source: ADR-shared-00008

`status: superseded` if and only if the file is in `superseded/`; `status: rejected` if and only if it is in
`rejected/`; a superseded ADR's `superseded-by` names an existing ADR, and following `superseded-by` from it reaches an
accepted ADR without a loop; other ADRs have `superseded-by: null`.

##### BHV-validator-064: Report a superseded ADR outside superseded/

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that an ADR in `docs/adrs/` has `status: superseded` and
  names an accepted ADR in `superseded-by`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-010 as an error at the line of `status`

##### BHV-validator-065: Report a superseded-by that names a missing ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that an ADR in `docs/adrs/superseded/` has
  `status: superseded` and `superseded-by: ADR-shared-00099`, which does not exist
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-010 as an error at the line of `superseded-by`

##### BHV-validator-066: Report a rejected ADR outside rejected/

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that an ADR in `docs/adrs/` has `status: rejected`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-010 as an error at the line of `status`

##### BHV-validator-067: Report an accepted ADR in rejected/

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that an ADR in `docs/adrs/rejected/` has
  `status: accepted`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-010 as an error at the line of `status`

##### BHV-validator-068: Accept a chain of supersedes that ends at an accepted ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that two ADRs in `docs/adrs/superseded/` form a chain,
  the first superseded by the second and the second by an accepted ADR
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-ADR-010 finding

##### BHV-validator-069: Report a chain that ends at a proposed ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that two ADRs in `docs/adrs/superseded/` form a chain
  that ends at an ADR with `status: proposed`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-010 as an error at the line of `superseded-by` in each ADR of the chain

##### BHV-validator-070: Report a superseded-by that is not null on an ADR that is not superseded

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that an accepted ADR has `superseded-by: ""`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-010 as an error at the line of `superseded-by`

##### BHV-validator-071: Report a chain that loops

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that two ADRs in `docs/adrs/superseded/` name each other
  in `superseded-by`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-010 as an error at the line of `superseded-by` in each of them

#### DDV-ADR-011: One decision per ADR

- Severity: warning
- Applies to: ADR files
- Source: ADR-shared-00002

Decision Outcome has no heading or line starting `Decision <n>` or `D<n>:`, optionally in bold, which would suggest
several decisions bundled in one ADR.

##### BHV-validator-072: Warn about a numbered decision in Decision Outcome

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's Decision Outcome has a line
  `Decision 2: also do this.`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-011 as a warning at that line

#### DDV-ADR-012: Scope names a capability

- Severity: warning
- Applies to: ADR files
- Source: ADR-shared-00030

`scope` is `shared` or the name of a folder under `docs/specs/`.

##### BHV-validator-073: Warn about a scope that names no capability

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that an ADR `docs/adrs/billing-00001-first.md` with
  `scope: billing` is added and no `docs/specs/billing/` exists
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-012 as a warning at the line of `scope`

##### BHV-validator-074: Accept a scope that names a capability

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that an ADR `docs/adrs/billing-00001-first.md` with
  `scope: billing` is added together with `docs/specs/billing/spec.md`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-ADR-012 finding

#### DDV-ADR-013: Valid applies-to entries

- Severity: error
- Applies to: ADR files
- Source: ADR-shared-00031

Every `applies-to` entry is a glob ADR-shared-00031 accepts: it is not empty; does not start with `:` or `/`; has no
empty, `.` or `..` segment (a trailing `/` makes an empty one); every unescaped `[` that opens a bracket expression has
a closing `]`, and no bracket expression contains `[:`; it does not end with an unescaped `\`; a segment containing `**`
is exactly `**`, no `**` segment directly follows another, and there are at most two; it has at most 512 characters. One
finding per invalid entry, naming the first problem in this order.

##### BHV-validator-075: Report an invalid entry in a flow list

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR has `applies-to: ["docs/**", ""]`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`

##### BHV-validator-076: Report each invalid entry at its own line

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` is a block list of a valid
  entry and two invalid ones, one per line
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 twice, once at the line of each invalid entry

##### BHV-validator-077: Name the entry and the problem, with a hint

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR has `applies-to: ["a**"]`
- When: `dd-dev validate` runs on the repository
- Then: the DDV-ADR-013 finding's message contains `"a**"` and `**`, and the finding has a hint

##### BHV-validator-078: Leave an entry that is not a string to DDV-ADR-002

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR has `applies-to: [42]`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-ADR-013 finding, and reports DDV-ADR-002 as an error at the line of `applies-to`

##### BHV-validator-079: Report a backslash inside double quotes as a YAML error

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds an entry with `\[`
  inside double quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-001 as an error at the line of `applies-to`

##### BHV-validator-080: Point to single quotes in the hint

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR has the entry `app/[id` in double quotes,
  whose bracket expression is not closed
- When: `dd-dev validate` runs on the repository
- Then: the DDV-ADR-013 finding's hint mentions single quotes

##### BHV-validator-081: Accept escapes and dot folders

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR has
  `applies-to: ['.github/**', 'app/(authed)/\[id\]/**', '**/a/**']`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-ADR-013 finding

##### BHV-validator-082: Report an empty entry

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry `''` in
  single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: the entry is empty

##### BHV-validator-083: Report an entry that starts with a colon

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry `':src'` in
  single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: it starts with `:`

##### BHV-validator-084: Report an absolute entry

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry `'/src'` in
  single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: it starts with `/`

##### BHV-validator-085: Report a dot segment

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry `'a/./b'` in
  single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: it has a `.` segment

##### BHV-validator-086: Report an empty segment

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry
  `'docs//adrs'` in single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: it has an empty segment

##### BHV-validator-087: Report a trailing slash

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry `'src/'` in
  single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: it has an empty segment

##### BHV-validator-088: Report a dot-dot segment

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry `'a/../b'`
  in single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: it has a `..` segment

##### BHV-validator-089: Report an unclosed bracket expression

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry
  `'src/[]li.ts'` in single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: a bracket expression is not
  closed

##### BHV-validator-090: Report a POSIX class

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry
  `'src/[[:alpha:]]'` in single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: a bracket expression
  contains `[:`

##### BHV-validator-091: Report a trailing backslash

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry
  `'src/cli.ts\'` in single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: it ends with an unescaped
  `\`

##### BHV-validator-092: Report a double star inside a segment

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry `'a**'` in
  single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: a segment contains `**` and
  other characters

##### BHV-validator-093: Report two double-star segments in a row

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry `'**/**'` in
  single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: a `**` segment directly
  follows another

##### BHV-validator-094: Report more than two double-star segments

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry
  `'**/a/**/b/**'` in single quotes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: it has more than two `**`
  segments

##### BHV-validator-095: Report an entry of more than 512 characters

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds an entry of 513 `x`
  characters
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-013 as an error at the line of `applies-to`, naming the problem: it has more than 512
  characters

##### BHV-validator-096: Name only the first problem of an entry

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `applies-to` holds the entry `'/a**'`,
  which starts with `/` and has `**` inside a segment
- When: `dd-dev validate` runs on the repository
- Then: it reports one DDV-ADR-013 finding for the entry, naming only the problem that comes first in the rule: it
  starts with `/`

#### DDV-ADR-014: Decision text mentions are in depends-on

- Severity: error
- Applies to: ADR files, except those in `docs/adrs/superseded/` and `docs/adrs/rejected/` (never edited again)
- Source: ADR-shared-00055

The *decision text* of an ADR is its Decision Outcome section before the section's first
sub-heading, the lines DDV-ADR-006 reads the chosen option from. Every existing ADR mentioned outside code in the
decision text is listed in `depends-on`, except the ADR's own ID and its predecessors: the ADRs whose chain of
`superseded-by` links reaches this ADR. A mention is a match of `ADR-<scope>-<NNNNN>`, as for DDV-REF-001; a shortened
second ID, such as `-00017` after a full ID, is not a mention. The finding is at the first mention, on each line, of an
ADR missing from `depends-on`, and names that ADR. A mention of an ADR that does not exist is reported by DDV-REF-001
alone.

##### BHV-validator-258: Report a decision-text mention missing from depends-on

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the decision text of ADR-shared-00002 mentions
  ADR-shared-00001, and ADR-shared-00002 has no `depends-on`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-014 as an error at the line of that mention, naming ADR-shared-00001

##### BHV-validator-259: Accept a decision-text mention listed in depends-on

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the decision text of ADR-shared-00002 mentions
  ADR-shared-00001, and ADR-shared-00002 has `depends-on: [ADR-shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports no finding

##### BHV-validator-260: Do not require mentions outside the decision text

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 mentions ADR-shared-00001 in its
  Context and under its Consequences, not in its decision text, and has no `depends-on`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-ADR-014 finding

##### BHV-validator-261: Do not require a predecessor, however far back

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by ADR-shared-00002,
  which is in turn superseded by a new accepted ADR-shared-00003, both superseded ADRs moved to
  `docs/adrs/superseded/`, and the decision text of ADR-shared-00003 mentions ADR-shared-00001 and ADR-shared-00002,
  neither listed in its `depends-on`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-ADR-014 finding

##### BHV-validator-262: Do not check archived ADRs

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that an ADR in `docs/adrs/superseded/` mentions an
  existing ADR in its decision text and has no `depends-on`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-ADR-014 finding

##### BHV-validator-263: Ignore the ADR's own ID, mentions in code and shortened IDs

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the decision text of ADR-shared-00002 has
  `` `ADR-shared-00001` `` in inline code and the text `ADR-shared-00002, -00001`, and ADR-shared-00002 has no
  `depends-on`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-ADR-014 finding

##### BHV-validator-264: Require a mention of an ADR of any status

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00003 is rejected and moved to
  `docs/adrs/rejected/`, and the decision text of ADR-shared-00002 mentions ADR-shared-00003, which ADR-shared-00002
  does not list in `depends-on`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-014 as an error at the line of that mention, naming ADR-shared-00003

#### DDV-REF-001: ADR mentions resolve

- Severity: error
- Applies to: `AGENTS.md` and Markdown under `docs/`, except `docs/tasks/archive/`
- Source: ADR-shared-00003

Every `ADR-<scope>-<NNNNN>` mentioned outside code, front matter included, resolves to an existing ADR.

##### BHV-validator-097: Report a mention of a missing ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `AGENTS.md` mentions `ADR-shared-00099`, which does
  not exist
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-001 as an error at the line of the mention

##### BHV-validator-098: Do not read the task archive

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a file in `docs/tasks/archive/` mentions an ADR and
  a behaviour ID that do not exist
- When: `dd-dev validate` runs on the repository
- Then: it reports nothing

##### BHV-validator-245: Report a follows-from entry that names no ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 has
  `follows-from: [ADR-shared-00099]`, which does not exist
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-001 as an error at the line of `follows-from`, and no DDV-ADR-002 finding

##### BHV-validator-265: Report a depends-on entry that names no ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00002 has
  `depends-on: [ADR-shared-00099]`, which does not exist
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-001 as an error at the line of `depends-on`, and no DDV-ADR-002 finding

#### DDV-REF-003: No mention of a superseded ADR outside ADRs

- Severity: warning
- Applies to: `AGENTS.md` and Markdown under `docs/`, except `docs/tasks/archive/`, the index and ADR files
- Source: ADR-shared-00008, ADR-shared-00010, ADR-shared-00055

No superseded ADR is mentioned. The finding names the ADR in force, the one at the end of
the chain of `superseded-by` links, so that a spec that still cites a superseded ADR is told which ADR to move to.
When the chain loops, names a missing ADR or ends at an ADR that is not accepted, the finding names no ADR in force;
DDV-ADR-010 reports the chain. Mentions in ADRs are DDV-REF-004's.

##### BHV-validator-266: Warn about mentions of a superseded ADR outside ADRs

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by ADR-shared-00002
  and moved to `docs/adrs/superseded/`, while `AGENTS.md`, the spec, the Context of ADR-shared-00002 and the Context
  of an accepted ADR-shared-00003 still mention it
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-003 as a warning at each mention in `AGENTS.md` and in the spec, front matter included, and
  at none in an ADR file

##### BHV-validator-267: Name the ADR at the end of a supersede chain

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by ADR-shared-00002,
  which is in turn superseded by a new accepted ADR-shared-00003, both superseded ADRs moved to
  `docs/adrs/superseded/`, while the spec still lists ADR-shared-00001 in `decisions`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-003 as a warning at that entry of `decisions`, naming ADR-shared-00003 as the ADR in force

##### BHV-validator-268: Name no ADR in force when the chain does not end at an accepted ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by ADR-shared-00002
  and moved to `docs/adrs/superseded/`, ADR-shared-00002 has `status: proposed`, and the spec still lists
  ADR-shared-00001 in `decisions`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-003 as a warning at that entry of `decisions`, naming no ADR in force, and DDV-ADR-010 as an
  error at the line of `superseded-by` in ADR-shared-00001

#### DDV-REF-004: No superseded ADR in depends-on, or in a proposed ADR's follows-from

- Severity: warning
- Applies to: ADR files, except those in `docs/adrs/superseded/` and `docs/adrs/rejected/` (never edited again)
- Source: ADR-shared-00053, ADR-shared-00055

No entry of `depends-on` names a superseded ADR, except a predecessor of the ADR (an ADR
whose chain of `superseded-by` links reaches it), and no entry of `follows-from` of an ADR with `status: proposed`
names a superseded ADR. The entries of an accepted ADR's `follows-from`, and every other mention in an ADR, are not
checked: they record history or a reason. The finding is at the entry and names the ADR in force, as DDV-REF-003 does.
Its hint asks a person to decide whether the decision still holds with that ADR, and to revise or supersede it,
rather than to replace the ID. When the chain loops, names a missing ADR or ends at an ADR that is not accepted, the
finding names no ADR in force and its hint says to fix the chain first; DDV-ADR-010 reports the chain.

##### BHV-validator-269: Warn at a depends-on entry that names a superseded ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by a new accepted
  ADR-shared-00003 and moved to `docs/adrs/superseded/`, while ADR-shared-00002 has `depends-on: [ADR-shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-004 as a warning at that entry of `depends-on`, naming ADR-shared-00003 as the ADR in force,
  and no DDV-REF-003 finding in ADR-shared-00002

##### BHV-validator-270: Do not warn at a predecessor in depends-on

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by ADR-shared-00002
  and moved to `docs/adrs/superseded/`, while ADR-shared-00002 has `depends-on: [ADR-shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-REF-004 finding

##### BHV-validator-271: Warn at a proposed ADR's follows-from entry that names a superseded ADR

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by a new accepted
  ADR-shared-00003 and moved to `docs/adrs/superseded/`, while a proposed ADR-shared-00004 has
  `follows-from: [ADR-shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-004 as a warning at that entry of `follows-from`, naming ADR-shared-00003 as the ADR in force

##### BHV-validator-272: Do not warn at an accepted ADR's follows-from entry

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by a new accepted
  ADR-shared-00003 and moved to `docs/adrs/superseded/`, while an accepted ADR-shared-00004 has
  `follows-from: [ADR-shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-REF-004 finding and no DDV-REF-003 finding in ADR-shared-00004

##### BHV-validator-273: Do not warn inside archived ADRs

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADRs in `docs/adrs/superseded/` and
  `docs/adrs/rejected/` list a superseded ADR in `depends-on` and mention it in their text
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-REF-004 or DDV-REF-003 finding in those ADRs

##### BHV-validator-274: Name no ADR in force at a depends-on entry when the chain is broken

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by ADR-shared-00003
  and moved to `docs/adrs/superseded/`, ADR-shared-00003 has `status: proposed`, and ADR-shared-00002 has
  `depends-on: [ADR-shared-00001]`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-004 as a warning at that entry of `depends-on`, naming no ADR in force, and DDV-ADR-010 as
  an error at the line of `superseded-by` in ADR-shared-00001

#### DDV-SPEC-001: Spec front matter

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00021

Front matter parses and matches the schema: required `title`, `owner`, `decisions` (list of ADR IDs); no unknown keys.

##### BHV-validator-101: Report a missing owner

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a spec's front matter has no `owner`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-001 as an error at line 1 of the spec

##### BHV-validator-102: Report a malformed decision ID

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a spec has `decisions: [shared-1]`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-001 as an error at the line of `decisions`

##### BHV-validator-103: Report empty spec front matter

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a spec's front matter is a `---` line followed
  directly by a `---` line
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-001 as an error at line 1 of the spec

#### DDV-SPEC-003: Link to the design file

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00011

When a `design.md` exists next to a spec, the spec links to it with an inline Markdown link (`](design.md)` or
`](./design.md)`, optionally with a `#fragment`).

##### BHV-validator-105: Report a design file that the spec does not link

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a `design.md` is added next to a spec that does not
  link to it
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-003 as an error at line 1 of the spec

#### DDV-SPEC-004: Spec location

- Severity: error
- Applies to: `docs/specs/`
- Source: ADR-shared-00022

Each spec is `docs/specs/<capability>/spec.md`, where `<capability>` is lowercase kebab-case; no other Markdown file
sits directly in `docs/specs/`, and no `spec.md` sits at any other depth.

##### BHV-validator-106: Report a Markdown file directly in docs/specs

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `docs/specs/notes.md` is added
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-004 as an error at line 1 of `docs/specs/notes.md`

##### BHV-validator-107: Report a capability name that is not kebab-case

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `docs/specs/Bad_Name/spec.md` is added
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-004 as an error at line 1 of that file

##### BHV-validator-108: Report a spec nested too deep

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `docs/specs/sample/extra/spec.md` is added
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-004 as an error at line 1 of that file

#### DDV-SPEC-005: Choices section

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00024

The spec has a `## Choices` section with at least one bullet, and every bullet either cites an existing ADR outside code
or starts with `spec-level:` followed by a reason.

##### BHV-validator-109: Report a spec without a Choices section

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a spec's `## Choices` section is removed
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-005 as an error at the line of the spec's H1

##### BHV-validator-110: Report a choice that cites no ADR and is not spec-level

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a Choices bullet neither cites an ADR nor starts
  with `spec-level:`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-005 as an error at the line of that bullet

##### BHV-validator-111: Report spec-level without a reason

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a Choices bullet is only `spec-level:`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-005 as an error at the line of that bullet

#### DDV-SPEC-006: Choices citations are in decisions

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00021

Every ADR mentioned outside code anywhere in the `## Choices` section is listed in `decisions`.

##### BHV-validator-112: Report a Choices citation missing from decisions

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a Choices bullet cites an existing ADR that the
  spec's `decisions` does not list
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-006 as an error at the line of that bullet

##### BHV-validator-113: Check nested bullets and paragraphs in Choices

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the Choices section has a nested bullet and a
  paragraph that each cite an ADR missing from `decisions`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-006 as an error at the line of each of them

#### DDV-SPEC-007: Cited ADRs are accepted or superseded

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00010

Every ADR in `decisions` that exists has `status: accepted` or `status: superseded` in the files being checked. A
superseded one is not an error here, because one checkout cannot tell when the spec cited it: DDV-REF-003 warns about
it, and with `--base` DDV-SPEC-008 reports it when the change adds it. Reading the status from the base branch is
planned (see Scope).

##### BHV-validator-231: Report a cited ADR that is proposed

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that an ADR that a spec lists in `decisions` has
  `status: proposed`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-007 as an error at that entry of `decisions`

##### BHV-validator-232: Report a cited ADR that is rejected

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that an ADR that a spec lists in `decisions` has
  `status: rejected` and is moved to `docs/adrs/rejected/`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-007 as an error at that entry of `decisions`

##### BHV-validator-233: Accept a cited ADR that is superseded

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001, which the spec lists in
  `decisions`, is superseded by ADR-shared-00002 and moved to `docs/adrs/superseded/`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-SPEC-007 finding, and DDV-REF-003 as a warning at that entry of `decisions`

#### DDV-SPEC-008: No new citation of a superseded ADR

- Severity: error
- Applies to: spec files, with `--base`
- Source: ADR-shared-00010

An ADR that a spec lists in `decisions` and that is superseded in the head is listed in the `decisions` of the same
spec file on the base. A spec file that the base does not have, including one renamed in the change (a rename is a
deletion and an addition, ADR-validator-00006), lists nothing there, so each superseded ADR it cites is new; so does a
base spec whose front matter has a YAML error.

##### BHV-validator-234: Report a superseded ADR that the change adds to a spec

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head supersedes ADR-shared-00002 by a new
  accepted ADR, moves it to `docs/adrs/superseded/` and adds it to the `decisions` of `docs/specs/sample/spec.md`, and
  the change is those files and the regenerated `docs/adrs/index.md`
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-SPEC-008 as an error at that entry of `decisions`

##### BHV-validator-235: Accept a superseded citation the base already had

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the spec `docs/specs/sample/spec.md` lists
  ADR-shared-00001 in `decisions` on both, and the head supersedes ADR-shared-00001 by a new accepted ADR and moves it
  to `docs/adrs/superseded/`, and the change is those files and the regenerated `docs/adrs/index.md`
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports no DDV-SPEC-008 finding

##### BHV-validator-236: Count every superseded citation of a new spec as new

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head supersedes ADR-shared-00001 by a new
  accepted ADR, moves it to `docs/adrs/superseded/` and adds the spec `docs/specs/other/spec.md` that lists
  ADR-shared-00001 in `decisions`, and the change is those files and the regenerated `docs/adrs/index.md`
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-SPEC-008 as an error at that entry of `decisions` in `docs/specs/other/spec.md`

##### BHV-validator-237: Count a renamed spec as new

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where `docs/specs/sample/spec.md` lists ADR-shared-00001
  in `decisions` on the base, and the head moves that spec to `docs/specs/renamed/spec.md`, supersedes
  ADR-shared-00001 by a new accepted ADR and moves it to `docs/adrs/superseded/`, and the change is those files and the
  regenerated `docs/adrs/index.md`
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-SPEC-008 as an error at that entry of `decisions` in `docs/specs/renamed/spec.md`

##### BHV-validator-239: Count every superseded citation as new when the base spec does not parse

- Status: active
- Given: a base whose spec `docs/specs/sample/spec.md` lists ADR-shared-00001 in `decisions` and has a YAML syntax
  error in its front matter, and a head that passes `dd-dev validate`, where the head fixes that front matter,
  supersedes ADR-shared-00001 by a new accepted ADR and moves it to `docs/adrs/superseded/`, and the change is those
  files and the regenerated `docs/adrs/index.md`
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-SPEC-008 as an error at that entry of `decisions`

##### BHV-validator-240: Skip a head spec whose front matter does not parse

- Status: active
- Given: a base that passes `dd-dev validate`, and a head where ADR-shared-00002 is superseded by a new accepted ADR and
  moved to `docs/adrs/superseded/`, the spec `docs/specs/sample/spec.md` adds ADR-shared-00002 to `decisions` but has a
  YAML syntax error in its front matter, and the change is those files and the regenerated `docs/adrs/index.md`
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports no DDV-SPEC-008 finding

#### DDV-SPEC-009: A changed spec cites no ADR with a proposed follow-up

- Severity: warning
- Applies to: spec files that the change adds or modifies, with `--base`
- Source: ADR-shared-00053

No ADR that a changed spec lists in `decisions` is named in the `follows-from` of an ADR with `status: proposed`. A
spec file is changed when the change adds or modifies it. The base gives only the list of changed files; `decisions`,
statuses and `follows-from` lists are read from the head, as DDV-SPEC-007 reads statuses. The finding is at each such
entry of `decisions` and names every proposed ADR that follows from it, in ID order. The warning ends when each
follow-up is accepted or rejected. Without `--base` the rule does not run.

##### BHV-validator-246: Warn at a modified spec that cites an ADR with a proposed follow-up

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, both with a proposed ADR-shared-00003 that has `follows-from: [ADR-shared-00001]`,
  where the head changes the H1 of `docs/specs/sample/spec.md`, which lists ADR-shared-00001 in `decisions`, to
  `# Sample capability`, and the change is that file
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-SPEC-009 as a warning at that entry of `decisions`, naming ADR-shared-00003

##### BHV-validator-247: Warn at an added spec that cites an ADR with a proposed follow-up

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, both with a proposed ADR-shared-00003 that has `follows-from: [ADR-shared-00001]`,
  where the head adds the spec `docs/specs/other/spec.md`, which lists ADR-shared-00001 in `decisions`, and the change
  is that file
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-SPEC-009 as a warning at that entry of `decisions` in `docs/specs/other/spec.md`, naming
  ADR-shared-00003

##### BHV-validator-248: Name every proposed follow-up in one finding

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, both with proposed ADRs ADR-shared-00003 and ADR-shared-00004 that each have
  `follows-from: [ADR-shared-00001]`, where the head changes the H1 of `docs/specs/sample/spec.md`, which lists
  ADR-shared-00001 in `decisions`, to `# Sample capability`, and the change is that file
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports one DDV-SPEC-009 warning at that entry of `decisions`, naming ADR-shared-00003 and then
  ADR-shared-00004

##### BHV-validator-249: Skip a spec the change leaves alone

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head adds a proposed ADR-shared-00003 that has
  `follows-from: [ADR-shared-00001]`, while `docs/specs/sample/spec.md`, which lists ADR-shared-00001 in `decisions`,
  is unchanged, and the change is that ADR and the regenerated `docs/adrs/index.md`
- When: `dd-dev validate --base --strict` compares the head with the base
- Then: it reports no DDV-SPEC-009 finding and exits 0

##### BHV-validator-250: Accept a changed spec once the follow-up is accepted

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the base has a proposed ADR-shared-00003 that has
  `follows-from: [ADR-shared-00001]`, and the head sets it to `status: accepted` and changes the H1 of
  `docs/specs/sample/spec.md`, which lists ADR-shared-00001 in `decisions`, to `# Sample capability`, and the change is
  those files and the regenerated `docs/adrs/index.md`
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports no DDV-SPEC-009 finding

##### BHV-validator-251: Accept a changed spec once the follow-up is rejected

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the base has a proposed ADR-shared-00003 that has
  `follows-from: [ADR-shared-00001]`, and the head sets it to `status: rejected`, moves it to `docs/adrs/rejected/` and
  changes the H1 of `docs/specs/sample/spec.md`, which lists ADR-shared-00001 in `decisions`, to `# Sample capability`,
  and the change is those files and the regenerated `docs/adrs/index.md`
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports no DDV-SPEC-009 finding

##### BHV-validator-252: Skip a changed spec whose front matter does not parse

- Status: active
- Given: a base that passes `dd-dev validate` and has a proposed ADR-shared-00003 that has
  `follows-from: [ADR-shared-00001]`, and a head where `docs/specs/sample/spec.md`, which lists ADR-shared-00001 in
  `decisions`, has a YAML syntax error in its front matter, and the change is that file
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports no DDV-SPEC-009 finding

##### BHV-validator-253: Do not run without --base

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that it has a proposed ADR-shared-00003 that has
  `follows-from: [ADR-shared-00001]`, while `docs/specs/sample/spec.md` lists ADR-shared-00001 in `decisions`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-SPEC-009 finding

#### DDV-BHV-001: Behaviour headings

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00033, ADR-shared-00034

Every heading inside `## Behaviour` that starts with `BHV-` reads `<ID>: <title>`, with an ID of the ADR-shared-00034
form whose capability is the spec's folder name, and a title; no heading outside `## Behaviour` starts with `BHV-`.

##### BHV-validator-114: Report a behaviour heading without a colon

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the heading of a behaviour in the spec
  `docs/specs/sample/spec.md` has no `:` between the ID and the title
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-001 as an error at the line of that heading

##### BHV-validator-115: Report a behaviour ID that names another capability

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a behaviour heading in the spec
  `docs/specs/sample/spec.md` starts with `BHV-other-002:`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-001 as an error at the line of that heading

##### BHV-validator-116: Report a behaviour number of two digits

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a behaviour heading in the spec
  `docs/specs/sample/spec.md` starts with `BHV-sample-02:`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-001 as an error at the line of that heading

##### BHV-validator-117: Report behaviour number 000

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a behaviour heading in the spec
  `docs/specs/sample/spec.md` starts with `BHV-sample-000:`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-001 as an error at the line of that heading

##### BHV-validator-118: Report a behaviour heading outside the Behaviour section

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a heading that starts with a behaviour ID is added
  under `## Choices`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-001 as an error at the line of that heading

##### BHV-validator-119: Accept a behaviour heading at another level

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a `###` behaviour heading becomes a `####` heading
- When: `dd-dev validate` runs on the repository
- Then: it reports nothing

#### DDV-BHV-002: Status, Given, When and Then

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00033

A behaviour heading is followed directly by the four bullets `Status:`, `Given:`, `When:` and `Then:`, in this order,
each with a value; the status is `planned`, `active`, or `retired:` followed by a reason.

##### BHV-validator-120: Report a behaviour without Then

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a behaviour has no `Then:` bullet
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-002 as an error at the line of the behaviour's heading

##### BHV-validator-121: Report bullets in the wrong order

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a behaviour's `When:` bullet comes before its
  `Given:` bullet
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-002 as an error at the line of the behaviour's heading

##### BHV-validator-122: Report an unknown status

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a behaviour has `Status: done`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-002 as an error at the line of `Status:`

##### BHV-validator-123: Report retired without a reason

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a behaviour has `Status: retired:` with nothing
  after it
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-002 as an error at the line of `Status:`

##### BHV-validator-124: Report an empty value

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a behaviour's `When:` bullet has no value
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-002 as an error at the line of `When:`

##### BHV-validator-125: Report prose between the heading and the bullets

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a paragraph is added between a behaviour's heading
  and its bullets
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-002 as an error at the line of the behaviour's heading

##### BHV-validator-126: Accept continuation lines and prose after the bullets

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a behaviour's `Given:` value continues on an
  indented line and a paragraph follows its `Then:` bullet
- When: `dd-dev validate` runs on the repository
- Then: it reports nothing

#### DDV-BHV-003: Unique behaviour IDs

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00034

No two behaviours in a spec share an ID.

##### BHV-validator-127: Report a behaviour ID defined twice

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that two behaviours in the spec
  `docs/specs/sample/spec.md` have the same ID
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-003 as an error at the line of the second heading

#### DDV-BHV-004: No behaviours for a capability ending in three digits

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00034

A spec whose capability name ends in a segment of three digits has no behaviours.

##### BHV-validator-128: Report behaviours of a capability that ends in three digits

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `docs/specs/api-404/spec.md` is added with a
  behaviour
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-004 as an error at the line of that behaviour's heading

#### DDV-BHV-005: Active behaviours are cited

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00033, ADR-shared-00041

Every `active` behaviour is cited by at least one test file.

##### BHV-validator-129: Report an active behaviour that no test cites

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the `planned` behaviour of the spec
  `docs/specs/sample/spec.md`, which no test file cites, is set to `active`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-005 as an error at the line of that behaviour's heading

##### BHV-validator-179: Report an uncited active behaviour of a capability named tests

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the capability `sample` is renamed `tests`, its
  folder and its behaviour IDs wherever they appear, and the test file that cites its `active` behaviour is removed
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-005 as an error at the line of that behaviour's heading, and no DDV-BHV-013

#### DDV-BHV-006: Test citations are defined

- Severity: error
- Applies to: test files
- Source: ADR-shared-00033, ADR-shared-00041

Every behaviour ID the file cites is defined in a spec.

##### BHV-validator-130: Report a test citing an undefined behaviour

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `test/extra.txt` is added with a behaviour ID that
  no spec defines, on its second line
- When: `dd-dev validate` runs on the repository
- Then: it reports only DDV-BHV-006, as an error at the line and column where the ID starts

##### BHV-validator-131: Find test files by folder and name at any depth

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that files citing an undefined behaviour ID are added as
  `packages/a/test/x.txt`, `src/a.test.ts`, `pkg/x_test.go`, `web/a.spec.js`, `tools/test_a.py` and `__tests__/b.js`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in each of these files

##### BHV-validator-132: Leave out fixtures and other files

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that files citing an undefined behaviour ID are added as
  `src/a.ts`, `test/fixtures/x.txt`, `packages/a/testdata/y.txt` and `docs/spec.md.txt`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in none of these files

##### BHV-validator-133: Require a boundary around a citation

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `test/extra.txt` holds an undefined behaviour ID
  three times: after a letter, before a digit and before `_`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-BHV-006 finding

##### BHV-validator-180: Compare test folder names without case

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that files citing an undefined behaviour ID are added as
  `Tests/a.swift` and `pkg/TEST/b.txt`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in each of these files

##### BHV-validator-181: Find test targets whose name ends in Tests

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that files citing an undefined behaviour ID are added as
  `CodeEditTests/a.swift` and `ios/AppUITests/b.swift`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in each of these files

##### BHV-validator-182: Find test source sets directly inside src

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that files citing an undefined behaviour ID are added as
  `app/src/test/a.kt`, `app/src/androidTest/b.kt`, `app/src/testDemo/c.kt`, `app/src/androidTestDemoDebug/d.kt`,
  `shared/src/commonTest/e.kt` and `shared/src/iosArm64Test/f.kt`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in each of these files

##### BHV-validator-183: Find Django and Rust test module files

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that files citing an undefined behaviour ID are added as
  `blog/tests.py` and `src/greet/tests.rs`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in each of these files

##### BHV-validator-184: Find a test that is not Markdown under docs

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a file citing an undefined behaviour ID is added as
  `docs/tests/test_a.py`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in that file

##### BHV-validator-185: Leave out folders that only look like tests

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that files citing an undefined behaviour ID are added as
  `Sources/AppTestHelpers/a.swift`, `src/app/TraceUpdatesTest/b.js`, `src/testFixtures/c.java`,
  `packages/react-test-renderer/d.js`, `src/latest/e.ts`, `Tests/Fixtures/f.swift`, `tools/loadTest/g.js` and
  `web/contests/h.js`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in none of these files

##### BHV-validator-203: Add test files with extend-include

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a config is added whose
  `test-files.extend-include` is `["e2e/**", "**/*_spec.rb"]`, and files citing an undefined behaviour ID are added as
  `e2e/login.ts` and `spec/models/user_spec.rb`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in each of these files

##### BHV-validator-204: Remove test files with extend-exclude

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a config is added whose
  `test-files.extend-exclude` is `["test/helpers/**"]`, and files citing an undefined behaviour ID are added as
  `test/helpers/a.ts` and `test/b.txt`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in `test/b.txt` and not in `test/helpers/a.ts`

##### BHV-validator-205: Let extend-exclude win over extend-include

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a config is added whose
  `test-files.extend-include` is `["e2e/**"]` and `extend-exclude` is `["e2e/data/**"]`, and files citing an
  undefined behaviour ID are added as `e2e/a.ts` and `e2e/data/b.txt`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in `e2e/a.ts` and not in `e2e/data/b.txt`

##### BHV-validator-206: Count a fixtures folder that extend-include matches

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a config is added whose
  `test-files.extend-include` is `["e2e/**"]`, and a file citing an undefined behaviour ID is added as
  `e2e/fixtures/a.txt`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in that file

##### BHV-validator-207: Never count Markdown under docs

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a config is added whose
  `test-files.extend-include` is `["docs/notes/**"]`, and files citing an undefined behaviour ID are added as
  `docs/notes/a.md` and `docs/notes/b.txt`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in `docs/notes/b.txt` and not in `docs/notes/a.md`

##### BHV-validator-208: Match entries with their case

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a config is added whose
  `test-files.extend-include` is `["E2E/**"]`, and a file citing an undefined behaviour ID is added as `e2e/a.ts`
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-BHV-006 in that file

##### BHV-validator-209: Match a decomposed name with a decomposed entry

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a config is added whose
  `test-files.extend-include` is `["e2e/café.ts"]` (an `e` and a combining accent), and a file citing an
  undefined behaviour ID is added under that name
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in that file

##### BHV-validator-210: Do not match a composed name with a decomposed entry

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a config is added whose
  `test-files.extend-include` is `["e2e/café.ts"]`, and a file citing an undefined behaviour ID is added as
  `e2e/café.ts` (a composed `é`)
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-BHV-006 in that file

##### BHV-validator-211: Match a path that looks like a git short name

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a config is added whose
  `test-files.extend-include` is `["e2e/**"]`, and a file citing an undefined behaviour ID is added as
  `e2e/git~1/a.txt`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-006 in that file

##### BHV-validator-212: Match untracked files and leave out ignored ones

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed with a config whose `test-files.extend-include` is
  `["e2e/**"]` and a `.gitignore` that ignores `e2e/out/`, then untracked files citing an undefined behaviour ID
  added as `e2e/a.ts` and `e2e/out/b.ts`
- When: `dd-dev validate` runs on it
- Then: it reports DDV-BHV-006 in `e2e/a.ts` and not in `e2e/out/b.ts`

##### BHV-validator-213: Fail when git refuses a path

- Status: active
- Given: a folder without `.git` that passes `dd-dev validate`, changed so that a config is added whose
  `test-files.extend-include` is `["e2e/**"]`, and a file is added as `e2e/.GIT/a.txt`
- When: `dd-dev validate` runs on it
- Then: it exits 2 and names `e2e/.GIT/a.txt` on stderr


#### DDV-BHV-007: Markdown citations are defined

- Severity: error
- Applies to: `AGENTS.md` and Markdown under `docs/`, except `docs/tasks/archive/`
- Source: ADR-shared-00034

Every behaviour ID cited is defined in a spec.

##### BHV-validator-134: Report an undefined behaviour ID in Markdown

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `AGENTS.md` mentions a behaviour ID that no spec
  defines
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-BHV-007 as an error at the line of the mention

#### DDV-BHV-008: A new behaviour starts planned

- Severity: error
- Applies to: spec files, with `--base`
- Source: ADR-shared-00035

A behaviour that the base does not have is `planned`.

##### BHV-validator-135: Report a new behaviour that is active

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head adds a behaviour with `Status: active` to
  the spec `docs/specs/sample/spec.md`, and the change is that spec
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-008 as an error at the line of the new behaviour's heading

#### DDV-BHV-009: Changed text goes back to planned

- Severity: error
- Applies to: spec files, with `--base`
- Source: ADR-shared-00035

A behaviour whose text differs from the base's is `planned` or retired.

##### BHV-validator-136: Report changed text that stays active

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head changes the Given of an `active` behaviour
  and keeps it `active`, and the change is the spec
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-009 as an error at the line of that behaviour's heading

##### BHV-validator-137: Accept a new title, white space and continuation lines

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head changes the title of an `active` behaviour,
  adds spaces inside its Given and splits the Given over two lines, and the change is the spec
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports nothing

#### DDV-BHV-010: Activating keeps the text and changes a citing test

- Severity: error
- Applies to: spec files, with `--base`
- Source: ADR-shared-00035

A behaviour that the base has, that was not `active` there and is `active` now, has the base's text, and the change adds
or modifies a test file that cites it on the head.

##### BHV-validator-138: Accept activating with an added test that cites the behaviour

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head sets a `planned` behaviour to `active` and
  adds a test file that cites it, and the change is the spec and that test file
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports nothing

##### BHV-validator-139: Accept activating with a modified test that cites the behaviour

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head sets a `planned` behaviour to `active` and
  modifies a test file to cite it, and the change is the spec and that test file
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports nothing

##### BHV-validator-140: Report activating without a changed test

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head sets a `planned` behaviour to `active` and a
  test file cites it, but the change is only the spec
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-010 as an error at the line of that behaviour's heading

##### BHV-validator-141: Report activating with a changed test that does not cite the behaviour

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head sets a `planned` behaviour to `active`, and
  the change is the spec and an added test file that does not cite it
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-010 as an error at the line of that behaviour's heading

##### BHV-validator-142: Report activating with changed text

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head sets a `planned` behaviour to `active` and
  changes its Then, and the change is the spec and an added test file that cites it
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-010 as an error at the line of that behaviour's heading

#### DDV-BHV-011: Leaving active is a docs-only change

- Severity: error
- Applies to: spec files, with `--base`
- Source: ADR-shared-00035

When a behaviour that was `active` on the base is not `active`, every path in the change is Markdown under `docs/`.

##### BHV-validator-143: Accept leaving active in a change to the spec only

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head sets an `active` behaviour to `planned`, or
  to `retired:` with a reason, and the change is only the spec
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports nothing

##### BHV-validator-144: Report leaving active in a change that touches a test

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head sets an `active` behaviour to `planned`, and
  the change is the spec and a modified test file
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-011 as an error at the line of that behaviour's heading

##### BHV-validator-145: Count a deleted source file as a change outside docs

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head sets an `active` behaviour to `planned`, and
  the change is the spec and a deleted `src/greet.ts`
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-011 as an error at the line of that behaviour's heading

#### DDV-BHV-012: No behaviour disappears and retired ones stay

- Severity: error
- Applies to: spec files, with `--base`
- Source: ADR-shared-00035

Every behaviour ID of the base is still defined; a behaviour retired on the base has the same status line and text.

##### BHV-validator-146: Report a deleted behaviour

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head deletes a behaviour from the spec
  `docs/specs/sample/spec.md`, and the change is that spec
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-012 as an error at line 1 of the head's spec

##### BHV-validator-147: Report the behaviours of a deleted spec

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head deletes the spec
  `docs/specs/sample/spec.md`, which defines three behaviours, and the change is that deletion
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-012 three times, as errors at line 1 of the deleted spec's path

##### BHV-validator-148: Report a changed reason of a retired behaviour

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head changes the reason in the `retired:` status
  of a behaviour
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-012 as an error at the line of that behaviour's heading

##### BHV-validator-149: Report changed text of a retired behaviour

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head changes the Then of a retired behaviour
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports DDV-BHV-012 as an error at the line of that behaviour's heading

#### DDV-BHV-013: No citation of a retired behaviour

- Severity: warning
- Applies to: test files
- Source: ADR-shared-00033

The file cites no retired behaviour.

##### BHV-validator-150: Warn about a test citing a retired behaviour

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `test/extra.txt` is added and cites a retired
  behaviour
- When: `dd-dev validate` runs on the repository
- Then: it reports only DDV-BHV-013, as a warning at the line of the citation

#### DDV-TASK-001: Task front matter

- Severity: error
- Applies to: task files
- Source: ADR-shared-00032

Front matter parses and matches the schema: required `title`, `owner`, `behaviours` (a non-empty list of strings); no
unknown keys.

##### BHV-validator-151: Report a missing owner in a task file

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the task file
  `docs/tasks/2026-11-29-french-greeting.md` has no `owner`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-TASK-001 as an error at line 1 of the task file

##### BHV-validator-152: Report a task file without front matter

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the task file
  `docs/tasks/2026-11-29-french-greeting.md` has no front-matter block
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-TASK-001 as an error at line 1 of the task file

##### BHV-validator-153: Report an empty behaviours list

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the task file
  `docs/tasks/2026-11-29-french-greeting.md` has `behaviours: []`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-TASK-001 as an error at the line of `behaviours`

##### BHV-validator-154: Report an unknown key in a task file

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the task file
  `docs/tasks/2026-11-29-french-greeting.md` has the extra key `status: open`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-TASK-001 as an error at the line of `status`

#### DDV-TASK-002: Task file names

- Severity: error
- Applies to: `docs/tasks/`
- Source: ADR-shared-00032

Each task file is named `<YYYY-MM-DD>-<slug>.md`, with a valid date and `<slug>` lowercase kebab-case; every Markdown
file under `docs/tasks/` is directly in it or directly in `archive/`.

##### BHV-validator-155: Report a task file name without a date

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a task file is renamed to `docs/tasks/french.md`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-TASK-002 as an error at line 1 of that file

##### BHV-validator-156: Report an impossible date

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a task file `docs/tasks/2026-02-30-x.md` is added
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-TASK-002 as an error at line 1 of that file

##### BHV-validator-157: Report a task file in a subfolder

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a task file `docs/tasks/sub/2026-01-01-y.md` is
  added
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-TASK-002 as an error at line 1 of that file

##### BHV-validator-158: Report a subfolder of the archive

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a file `docs/tasks/archive/sub/2026-01-01-z.md` is
  added
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-TASK-002 as an error at line 1 of that file

#### DDV-TASK-003: Task behaviours are defined

- Severity: error
- Applies to: task files
- Source: ADR-shared-00032

Every ID in `behaviours` is defined in a spec.

##### BHV-validator-159: Report a task behaviour that no spec defines

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the task file
  `docs/tasks/2026-11-29-french-greeting.md` lists, in `behaviours`, an ID that no spec defines
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-TASK-003 as an error at the line of `behaviours`

#### DDV-TASK-004: Finished task files are archived

- Severity: warning
- Applies to: task files
- Source: ADR-shared-00032

At least one behaviour in `behaviours` is neither `active` nor retired; otherwise the change is finished and the file
belongs in `docs/tasks/archive/`.

##### BHV-validator-160: Warn when every listed behaviour is done

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the task file
  `docs/tasks/2026-11-29-french-greeting.md` lists only an `active` and a retired behaviour, and mentions no other
  behaviour
- When: `dd-dev validate` runs on the repository
- Then: it reports only DDV-TASK-004, as a warning at the line of `behaviours`

#### DDV-IDX-001: Index is up to date

- Severity: error
- Applies to: `docs/adrs/index.md`
- Source: ADR-shared-00029

The file equals what `dd-dev index` generates.

##### BHV-validator-161: Report a stale index

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's title changes and the index is not
  regenerated
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-IDX-001 as an error at line 1 of `docs/adrs/index.md`

##### BHV-validator-162: Report a missing index

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `docs/adrs/index.md` is deleted
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-IDX-001 as an error at line 1 of `docs/adrs/index.md`

#### DDV-SKILL-001: Both copies of a skill match

- Severity: warning
- Applies to: skill files
- Source: ADR-init-00003

When either copy of a skill is a skill file, both `.agents/skills/<name>/SKILL.md` and `.claude/skills/<name>/SKILL.md`
are, with the same bytes. A missing copy is reported at the copy that exists, and two copies that differ at the
`.claude/skills/` copy, each at line 1. In a git repository a copy that git ignores is not one of the repository's
files, so it counts as missing.

##### BHV-validator-186: Warn about a skill missing from .claude/skills

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `.agents/skills/ddd-build/SKILL.md` is added and
  `.claude/skills/ddd-build/SKILL.md` is not
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SKILL-001 as a warning at line 1 of `.agents/skills/ddd-build/SKILL.md`

##### BHV-validator-187: Warn about a skill missing from .agents/skills

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `.claude/skills/ddd-build/SKILL.md` is added and
  `.agents/skills/ddd-build/SKILL.md` is not
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SKILL-001 as a warning at line 1 of `.claude/skills/ddd-build/SKILL.md`

##### BHV-validator-188: Warn about two copies that differ

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that both copies of `ddd-build` are added and the
  `.claude/skills/` copy has one more line
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SKILL-001 as a warning at line 1 of `.claude/skills/ddd-build/SKILL.md`, and nothing at the
  other copy

##### BHV-validator-189: Accept matching copies and other skills

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that both copies of `ddd-build` are added with the
  same bytes, and `.agents/skills/team-tool/SKILL.md` is added alone
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-SKILL-001 finding

##### BHV-validator-190: Warn when git ignores the .claude copies

- Status: active
- Given: a git repository on which `dd-dev init` has run, whose `.gitignore` ignores `.claude/`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SKILL-001 as a warning at line 1 of each of the five `.agents/skills/ddd-<step>/SKILL.md`

#### DDV-CFG-001: Config parses

- Severity: error
- Applies to: the head's config file, with `--base`
- Source: ADR-shared-00042, ADR-shared-00048

`.dd-dev/config.yaml` is valid YAML 1.2, one document, with a mapping at the top, or nothing but comments, and no
duplicate key. The finding points at the problem's line and column, or at 1:1.

##### BHV-validator-214: Report a head config that is not valid YAML

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with no config, then in the
  working tree a config added whose second line is `test-files: [`
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-001 as an error in `.dd-dev/config.yaml`, and no other DDV-CFG finding

##### BHV-validator-215: Report a head config that is not a mapping

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with no config, then in the
  working tree a config added that holds the list `- e2e/**`
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-001 as an error at 1:1 of `.dd-dev/config.yaml`

##### BHV-validator-216: Report a head config with two documents

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with no config, then in the
  working tree a config added with `test-files: {}`, a line `---`, and `test-files: {}` again
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-001 as an error in `.dd-dev/config.yaml`

##### BHV-validator-217: Report a duplicate key in the head config

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with no config, then in the
  working tree a config added with `test-files` twice
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-001 as an error at the line of the second `test-files`

#### DDV-CFG-002: Config matches the schema

- Severity: error
- Applies to: the head's config file, with `--base`
- Source: ADR-shared-00048, ADR-shared-00051, ADR-shared-00052

The config meets every constraint of the schema: every key is one the schema allows, looked up as the schema's own
property, every required key is present, and every value has the type, value, length and number of items the schema
gives it. The schema is the running version's, or the one the head's pinned version publishes (Configuration). One
finding per problem, at the key or value. The message for a key the running version's own schema does not allow names
the running version and has the hint that the key may need a newer dd-dev, and that upgrading in the same pull request
(`npx @decision-driven/dd-dev@latest upgrade`) has the head's config checked against the newer version's schema.

##### BHV-validator-218: Report an unknown key, with the upgrade hint

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with no config, then in the
  working tree a config added with the key `tests: true` on its first line
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-002 as an error at 1:1, whose message contains `tests` and the running version, and whose
  hint contains `npx @decision-driven/dd-dev@latest upgrade`

##### BHV-validator-219: Report a key named like an object property

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with no config, then in the
  working tree a config added whose `test-files` holds the key `constructor: []`
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-002 as an error at the line of `constructor`

##### BHV-validator-220: Report a value of the wrong type

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with no config, then in the
  working tree a config added whose `test-files.extend-include` is the string `e2e/**`
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-002 as an error at the line of `extend-include`

##### BHV-validator-221: Accept a key the head's pinned version knows

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with `.dd-dev/version` holding the
  running dd-dev's version, then in the working tree `.dd-dev/version` set to a later version and a config added with
  the key `future: true`, and a stand-in `npm` first on `PATH` that prints a schema for that version allowing `future`
- When: `dd-dev validate --base main` runs on it
- Then: it reports no DDV-CFG finding

##### BHV-validator-222: Report a key the head's pinned version removed

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with `.dd-dev/version` holding the
  running dd-dev's version and a config with `test-files`, then in the working tree `.dd-dev/version` set to a later
  version, and a stand-in `npm` first on `PATH` that prints a schema for that version without `test-files`
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-002 as an error at the line of `test-files`

##### BHV-validator-223: Report a value outside a constraint of the fetched schema

- Status: active
- Given: the repository of BHV-validator-221, with a stand-in `npm` that prints a schema whose `test-files` requires
  `extend-include` and a config whose `test-files` has only `extend-exclude`
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-002 as an error at the line of `test-files`

##### BHV-validator-224: Check against the running version's schema when the head deletes its version file

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with `.dd-dev/version`, then in the
  working tree `.dd-dev/version` deleted and a config added with the key `tests: true`, and a stand-in `npm` first on
  `PATH` that records each call
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-002 for `tests`, and the stand-in `npm` was not called

#### DDV-CFG-003: Valid test-files entries

- Severity: error
- Applies to: the head's config file, with `--base`
- Source: ADR-shared-00031, ADR-shared-00051, ADR-shared-00052

Every string that the schema marks with the format `dd-dev-glob-1`, which every `extend-include` and
`extend-exclude` entry has, is a glob as DDV-ADR-013 states it. One finding per invalid entry, at its line, naming
the entry and its first problem.

##### BHV-validator-225: Report an invalid test-files entry

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main` with no config, then in the
  working tree a config added whose `test-files.extend-include` is a block list of `e2e/**` and `a**`, one per line
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-003 once, as an error at the line of `a**`, whose message contains `"a**"` and `**`

#### DDV-CFG-004: The head's pinned version can check the config

- Severity: error
- Applies to: the head's `.dd-dev/version`, with `--base`
- Source: ADR-shared-00052

When the head has a config, the head's `.dd-dev/version`, if it differs from the running version, holds one SemVer
2.0.0 version, the pattern `dd-dev upgrade` accepts; otherwise nothing is fetched. The schema that version publishes
uses only the keywords and formats of ADR-shared-00052's subset; the finding names the first keyword or format outside
it and says to upgrade through a release whose checker knows it. The finding points at 1:1 of `.dd-dev/version`, and
the head's config is then not checked by DDV-CFG-002 and DDV-CFG-003.

##### BHV-validator-226: Report a pinned version that is not a version

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`, then in the working tree
  `.dd-dev/version` set to `latest` and a config added with `test-files`, and a stand-in `npm` first on `PATH` that
  records each call
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-004 as an error at 1:1 of `.dd-dev/version`, and the stand-in `npm` was not called

##### BHV-validator-227: Report a fetched schema with a keyword outside the subset

- Status: active
- Given: the repository of BHV-validator-198, with a stand-in `npm` that prints a schema using `anyOf`
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-004 as an error at 1:1 of `.dd-dev/version`, whose message contains `anyOf`

##### BHV-validator-228: Report a fetched schema with a format outside the subset

- Status: active
- Given: the repository of BHV-validator-198, with a stand-in `npm` that prints a schema with the format
  `dd-dev-glob-2`
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-004 as an error at 1:1 of `.dd-dev/version`, whose message contains `dd-dev-glob-2`

#### DDV-CFG-005: The head's pinned version publishes its schema

- Severity: warning
- Applies to: the head's `.dd-dev/version`, with `--base`
- Source: ADR-shared-00052

When the head has a config and its pinned version comes before the first release that publishes the config schema,
nothing is fetched, the head's config is not checked, and this warning says so at 1:1 of `.dd-dev/version`.

##### BHV-validator-229: Warn about a pinned version without a schema

- Status: active
- Given: a git repository that passes `dd-dev validate`, committed on branch `main`, then in the working tree
  `.dd-dev/version` set to a version before the first release that publishes the schema and a config added with the
  key `tests: true`, and a stand-in `npm` first on `PATH` that records each call
- When: `dd-dev validate --base main` runs on it
- Then: it reports DDV-CFG-005 as a warning at 1:1 of `.dd-dev/version` and no DDV-CFG-002, and the stand-in `npm`
  was not called

### Retired rules

A rule whose check, severity or applies-to changes gets a new ID and its old ID is listed here with what replaced it;
IDs are never reused (ADR-validator-00002).

| Retired rule | Replaced by |
| --- | --- |
| DDV-SPEC-002 | DDV-SPEC-007 and DDV-SPEC-008 (ADR-shared-00010, revision 2) |
| DDV-REF-002 | DDV-REF-003 and DDV-REF-004 (ADR-shared-00055) |

#### DDV-SPEC-002: Cited ADRs are accepted (retired)

- Severity: error
- Applies to: spec files
- Source: ADR-shared-00010

Every ADR in `decisions` has `status: accepted` in the files being checked; reading it from the base branch is planned
(see Scope).

Retired: ADR-shared-00010 (revision 2) no longer fails a spec that cites an ADR superseded after the spec cited it;
DDV-SPEC-007 and DDV-SPEC-008 replace this rule. Its behaviour stays here so that its ID is not reused.

##### BHV-validator-104: Report a cited ADR that is not accepted

- Status: retired: replaced by BHV-validator-231 of DDV-SPEC-007, ADR-shared-00010 revision 2
- Given: a repository that passes `dd-dev validate`, changed so that an ADR that a spec lists in `decisions` has
  `status: proposed`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-002 as an error at the line of `decisions`

#### DDV-REF-002: No mention of a superseded ADR (retired)

- Severity: warning
- Applies to: `AGENTS.md` and Markdown under `docs/`, except `docs/tasks/archive/`, the superseded ADR itself, its
  successor, the index, and ADRs in `superseded/` and `rejected/` (never edited again)
- Source: ADR-shared-00008, ADR-shared-00010

No superseded ADR is mentioned. The finding names the ADR in force, the one at the end of the chain of
`superseded-by` links, so that a spec that still cites a superseded ADR is told which ADR to move to. When the chain
loops, names a missing ADR or ends at an ADR that is not accepted, the finding names no ADR in force; DDV-ADR-010
reports the chain.

Retired: ADR-shared-00055 keeps the warning outside ADRs (DDV-REF-003) and, in ADRs, gives it only at a `depends-on`
entry that does not name a predecessor and at a proposed ADR's `follows-from` entry (DDV-REF-004); its applies-to
changed, so it has new IDs (ADR-validator-00002). Its behaviours stay here so that their IDs are not reused.

##### BHV-validator-099: Warn about mentions of a superseded ADR

- Status: retired: replaced by BHV-validator-266 of DDV-REF-003, ADR-shared-00055
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by ADR-shared-00002
  and moved to `docs/adrs/superseded/`, while `AGENTS.md`, the spec and ADR-shared-00002 still mention it
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-002 as a warning at each mention in `AGENTS.md` and in the spec, front matter included, and
  at none in ADR-shared-00002

##### BHV-validator-100: Do not warn inside archived ADRs

- Status: retired: replaced by BHV-validator-273 of DDV-REF-004, ADR-shared-00055
- Given: a repository that passes `dd-dev validate`, changed so that ADRs in `docs/adrs/superseded/` and
  `docs/adrs/rejected/` mention a superseded ADR
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-REF-002 warning in those ADRs

##### BHV-validator-230: Name the ADR at the end of a supersede chain

- Status: retired: replaced by BHV-validator-267 of DDV-REF-003, ADR-shared-00055
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by ADR-shared-00002,
  which is in turn superseded by a new accepted ADR-shared-00003, both superseded ADRs moved to
  `docs/adrs/superseded/`, while the spec still lists ADR-shared-00001 in `decisions`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-002 as a warning at that entry of `decisions`, naming ADR-shared-00003 as the ADR in force

##### BHV-validator-238: Name no ADR in force when the chain does not end at an accepted ADR

- Status: retired: replaced by BHV-validator-268 of DDV-REF-003, ADR-shared-00055
- Given: a repository that passes `dd-dev validate`, changed so that ADR-shared-00001 is superseded by ADR-shared-00002
  and moved to `docs/adrs/superseded/`, ADR-shared-00002 has `status: proposed`, and the spec still lists
  ADR-shared-00001 in `decisions`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-002 as a warning at that entry of `decisions`, naming no ADR in force, and DDV-ADR-010 as an
  error at the line of `superseded-by` in ADR-shared-00001

### Edge cases

- An empty `docs/adrs/` is valid (a new repository).
- Missing, unclosed or empty front matter in a spec is reported under DDV-SPEC-001 (for ADRs, see DDV-ADR-001 and
  DDV-ADR-002).
- A YAML error in an ADR stops the other DDV-ADR rules for that file, and the ADR counts as absent for the
  reference, spec and index rules, so citing it reports DDV-REF-001, and DDV-IDX-001 is not checked until it is fixed. A YAML error in a spec stops DDV-SPEC-007, DDV-SPEC-008,
  DDV-SPEC-009 and DDV-SPEC-006. Other files are still checked.
- Mentions inside inline code spans or fenced code blocks are examples and are ignored by DDV-REF-001, DDV-REF-003,
  DDV-ADR-014, DDV-SPEC-005 and DDV-SPEC-006; plain-text mentions are checked.
- Markdown is read line by line. Recognised: `#` headings at the start of a line; `*` and `-` bullets at the start
  of a line, joined with their indented continuation lines (an indented bullet is neither a bullet nor a
  continuation); paragraphs, whose lines are joined; inline code spans within one line; fenced code blocks opened
  by three or more backticks or tildes. Not recognised: underlined (setext) headings, `+` and numbered list items, indented code blocks, and HTML
  comments, whose text is read as ordinary text. This subset is part of what each rule checks, so changing it
  changes the rules (ADR-validator-00002).
- Line endings: LF and CRLF files are accepted and reported with the same line numbers.
- In an `applies-to` entry (DDV-ADR-013), `\` makes the next character literal, inside and outside bracket
  expressions. A bracket expression starts at an unescaped `[`; a `!` or `^` right after it, and then a `]` right
  after that, belong to the expression; it ends at the next unescaped `]`. Segments are split at every `/` outside
  a bracket expression, and at an escaped `\/`, which git also reads as a separator. Characters are counted as
  Unicode code points. An entry that is not a string is left to DDV-ADR-002. In YAML, an entry with `\` is written
  in single quotes; inside double quotes `\[` is not a valid escape and is reported under DDV-ADR-001.
- A file that cannot be read, including a broken symbolic link, ends the run as a tool failure, with no findings.
  Test files that are not valid UTF-8 are the exception: they are skipped, because test folders hold binary data.
- Behaviours use the Markdown subset above: a bullet's value continues on its indented continuation lines, and prose
  after the four bullets is not part of the behaviour. A behaviour heading may be at any level below `##`. Behaviours
  are read even when the spec's front matter has an error.
- Front matter of task files follows the spec-file cases: missing or unclosed front matter is DDV-TASK-001.
- A citation counts anywhere in a test file, code included, so an ID in an unrelated test (a list of IDs, a fixture
  string) counts too; whether a test really tests the behaviour is left to later checks (ADR-shared-00035).
- A finding about a behaviour points at its heading on the head; one about a behaviour missing on the head
  (DDV-BHV-012) points at line 1 of the head's spec file, or at that path when the file is gone.
- Renaming a capability that has behaviours changes their IDs, so DDV-BHV-012 reports the old IDs as missing; such a
  rename is not supported by the base/head rules yet (ADR-shared-00034).
- Two PRs that take the same behaviour number are caught by DDV-BHV-003 when CI validates the merge result.
- A citation of a retired behaviour is a warning (DDV-BHV-013), so a spec PR can retire an `active` behaviour while
  its tests still cite it; the tests are removed later.
- Paths are `/`-separated on Linux, macOS and Windows; line endings and symlinks are compared by git, not by bytes.
- A symbolic link to a folder is not a file and is left out of the repository's files; a broken link is kept, so
  reading it fails as above.
- Behaviour numbers run from `001` to `999`; a heading with `000` is reported by DDV-BHV-001 (ADR-shared-00034).
- The base/head rules compare behaviours by ID within the whole repository, so moving a behaviour between headings or
  sections of its spec is not a change.
- A config that applies and is invalid stops the run before any rule; with `--base`, an invalid head config is a set
  of DDV-CFG findings while the base's config applies, so the pull request that adds the mistake cannot merge.
- A pull request that deletes `.dd-dev/version` has its config checked against the running version's schema.

##### BHV-validator-163: Accept a new repository without ADRs

- Status: active
- Given: a repository with an `AGENTS.md` that mentions no ADR, and no ADRs, specs, task files or test files
- When: `dd-dev validate` runs on the repository
- Then: it reports nothing

##### BHV-validator-164: Treat an ADR with a YAML error as absent for references

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the front matter of ADR-shared-00001 has a YAML
  syntax error, while `AGENTS.md` mentions that ADR
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-001 at the mention in `AGENTS.md`

##### BHV-validator-165: Wait with the index check while an ADR has a YAML error

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the front matter of ADR-shared-00001 has a YAML
  syntax error, while `AGENTS.md` mentions that ADR
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-IDX-001 finding

##### BHV-validator-166: Skip the decision checks of a spec with a YAML error

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a spec lists a proposed ADR in `decisions`, cites
  an ADR missing from `decisions` in Choices, and has a YAML syntax error in its front matter
- When: `dd-dev validate` runs on the repository
- Then: it reports neither DDV-SPEC-007 nor DDV-SPEC-006

##### BHV-validator-167: Ignore ADR mentions in code

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `AGENTS.md` mentions missing ADRs only in an inline
  code span and a fenced code block
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-REF-001 finding

##### BHV-validator-168: Do not count a citation in code as a choice

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the only ADR that a Choices bullet mentions is
  inside an inline code span
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-SPEC-005 as an error at the line of that bullet

##### BHV-validator-169: Ignore Choices mentions in code

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a Choices bullet mentions, inside an inline code
  span, an ADR that `decisions` does not list
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-SPEC-006 finding

##### BHV-validator-170: Ignore behaviour IDs in code

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `AGENTS.md` mentions an undefined behaviour ID only
  in an inline code span and a fenced code block
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-BHV-007 finding

##### BHV-validator-171: Do not read a plus item as a bullet

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the only Decision Drivers bullet of one ADR starts
  with `+`
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-008 as an error at the line of `## Decision Drivers`

##### BHV-validator-172: Do not read an underlined heading as a heading

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR's `## Decision Drivers` heading is replaced
  by the text `Decision Drivers` underlined with dashes
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-ADR-005 as an error at the line of the ADR's H1

##### BHV-validator-173: Read HTML comments as text

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that `AGENTS.md` mentions a missing ADR inside an HTML
  comment
- When: `dd-dev validate` runs on the repository
- Then: it reports DDV-REF-001 as an error at the line of the comment

##### BHV-validator-174: Report the same lines for CRLF files

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that one ADR has `revision: 2` and is saved with CRLF
  line endings
- When: `dd-dev validate` runs on the repository
- Then: it reports only DDV-ADR-009, as an error at the line of `revision`

##### BHV-validator-175: Skip a test file that is not UTF-8

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that a test file that is not valid UTF-8 holds a
  behaviour ID that no spec defines
- When: `dd-dev validate` runs on the repository
- Then: it reports nothing

##### BHV-validator-176: Read behaviours of a spec whose front matter has an error

- Status: active
- Given: a repository that passes `dd-dev validate`, changed so that the front matter of the spec
  `docs/specs/sample/spec.md` has a YAML syntax error, and `AGENTS.md` mentions one of its behaviours
- When: `dd-dev validate` runs on the repository
- Then: it reports no DDV-BHV-007 finding

##### BHV-validator-177: Leave out a symbolic link to a folder

- Status: active
- Given: a folder without `.git` that passes `dd-dev validate`, with a symbolic link to a folder at
  `packages/a/test/data`
- When: `dd-dev validate` runs on it
- Then: it ends without a tool failure

##### BHV-validator-178: Accept moving a behaviour within its spec

- Status: active
- Given: a base and a head that both pass `dd-dev validate`, where the head moves a retired behaviour to the top of the
  Behaviour section of its spec, and the change is the spec
- When: `dd-dev validate --base` compares the head with the base
- Then: it reports nothing

## Design

- **Data flow:** the loader reads the repository's file set (ADR-validator-00007) into a model of its ADRs, specs,
  behaviours, task files and test files; each rule area (ADR, REF, SPEC, BHV, TASK, IDX, SKILL, CFG) maps the model to
  findings; the findings are sorted and printed. With `--base`, a second model is read from the merge base's git objects
  (ADR-validator-00006), and the base/head rules map both models and the change to findings. The base/head rules take
  two loaded models and the change, not git, so they are tested on models loaded from fixture folders with a change
  written in the test; only reading the base, computing the change and matching `test-files` entries need git.
- **Index format:** `# Decision index`, a note that the file is generated, then `## In force` (accepted ADRs) and
  `## Proposed` (proposed ADRs), as tables of ID, Decision (the title), Scope and Applies to, and
  `## Superseded and rejected` (ID, Decision, Status, Superseded by); `None.` when a section is empty; rows sorted
  by ID.
- **JSON Schema files:** `schema/adr-front-matter.schema.json`, `schema/spec-front-matter.schema.json`,
  `schema/task-front-matter.schema.json`, `schema/validate-output.schema.json` and `schema/config.schema.json`,
  generated from the Zod schemas (`bun run schema:write`) and committed; the build fails when they differ. The config
  schema is emitted with Zod's `io: "input"`, copied into `package.json` under `dd-dev.configSchema`, and checked to
  use only ADR-shared-00052's subset; `schema:check` fails when the copy differs or the schema leaves the subset.
- **Config checker:** a small checker for that subset, not `z.fromJSONSchema`, checks the head's config against the
  running version's emitted schema or a fetched one; the config that applies is read with the Zod schema. A test
  runs the same configs through both and expects the same verdicts.
- **Packaging:** bundled into `dist/cli.js` with `bun build --target=node`; the `bin` entry is `dd-dev`.

## Choices

- Commands, arguments and flags, including `--strict` and `--write`: ADR-shared-00028.
- Output formats and exit codes: ADR-validator-00003.
- Rule IDs `DDV-<AREA>-<NNN>`, never reused: ADR-validator-00002.
- Front matter parsed with `yaml`, keeping positions: ADR-validator-00001; validated with Zod: ADR-shared-00020.
- Runs under Node 24 or later: ADR-shared-00025; developed and tested with Bun: ADR-shared-00019.
- JSON Schema files generated from the Zod schemas, committed and checked at build: ADR-validator-00004.
- The ADR index is generated, committed and compared with the generated text: ADR-shared-00029.
- Archive folders and `superseded-by` chains: ADR-shared-00008.
- Spec front matter, with every ADR cited in Choices listed in `decisions`: ADR-shared-00021; the Choices section:
  ADR-shared-00024.
- ADR scopes are `shared` or a capability: ADR-shared-00030.
- `applies-to` entries mean git's `:(glob)` pathspec, and the forms it rejects are errors: ADR-shared-00031.
  Matching entries runs git, hardened for untrusted entries, and is planned with the base/head rules:
  ADR-validator-00005.
- The CLI is bundled into one file with its dependencies: ADR-shared-00020.
- Which files a repository holds, through git when its root has `.git`: ADR-validator-00007. The `--base` flag, the
  merge base and reading the base from git objects: ADR-validator-00006.
- Both copies of each skill `init` writes, and the check that they match: ADR-init-00003.
- spec-level: a finding's message cites the dd-dev ADR it rests on as `(dd-dev ADR-<scope>-NNNNN)`, so that in an
  adopter's repository it is not read as one of the repository's own ADRs; message text is not part of the output
  interface (ADR-validator-00003).
- A spec citation of an ADR superseded after the spec cited it warns instead of failing; a superseded citation that a
  change adds fails: ADR-shared-00010.
- spec-level: that gate is two rules, DDV-SPEC-007 for one checkout and DDV-SPEC-008 with `--base`, because the rules
  that read one checkout and those that compare a base and a head are kept apart (ADR-validator-00006) and a rule has
  one severity. A spec citation counts as already there when the same spec file on the base lists the same ID; a
  renamed spec counts as new, since a rename is a deletion and an addition (ADR-validator-00006).
- spec-level: DDV-REF-002 kept its ID when its message began to name the ADR at the end of the chain, since message
  text is not part of the output interface (ADR-validator-00003); DDV-REF-003 and DDV-REF-004 give that message now.
- The `follows-from` key, its form, the existence check by DDV-REF-001, DDV-ADR-002 keeping its ID, and a warning
  with `--base` at a changed spec that cites an ADR with a proposed follow-up: ADR-shared-00053. DDV-ADR-002 keeps its
  ID because no file that passed it fails it now: the key was rejected as unknown before.
- spec-level: that warning is DDV-SPEC-009, in the spec area because it points at a spec's `decisions`; one finding
  per entry of `decisions`, naming every proposed follow-up in ID order, so a spec citing one origin with two open
  follow-ups gets one finding.
- The `depends-on` key and its form, the check that every ADR mentioned in an ADR's decision text is listed in it
  (predecessors exempt), and, in ADRs, a warning about a superseded ADR only at a `depends-on` entry and at a proposed
  ADR's `follows-from` entry: ADR-shared-00055. DDV-ADR-002 keeps its ID, as for `follows-from`.
- spec-level: DDV-REF-002 is replaced by two rules, because its applies-to changes (ADR-validator-00002): DDV-REF-003
  for the files DDV-REF-002 checks other than ADRs, with today's check and hint, and DDV-REF-004 for ADRs, whose hint
  asks for a person's decision instead of a new ID. The missing-entry check is DDV-ADR-014, an error like DDV-SPEC-006,
  reported at the first mention of each missing ADR on a line, at the mention's column as DDV-REF-001 reports. A
  shortened second ID such as `-00017` is not a mention, as for DDV-REF-001; none of this repository's ADRs uses one in
  decision text.
- spec-level: DDV-SKILL-001 is a warning, not an error: a missing or edited copy leaves the other harness working, and
  it never blocks a team that has chosen not to use one harness.
- Behaviour blocks, their status, test files and citations: ADR-shared-00033; behaviour IDs and their pattern:
  ADR-shared-00034; the base/head behaviour rules: ADR-shared-00035.
- The languages whose usual test layouts the default rules find: ADR-shared-00040; the default test-file rule:
  ADR-shared-00041.
- Task files, their front matter and the archive: ADR-shared-00032.
- The config file's path and format: ADR-shared-00042; which config applies: ADR-shared-00043; an invalid config:
  ADR-shared-00048; the pinned version in `.dd-dev/version`: ADR-shared-00047.
- The `test-files` key, its `extend-include` and `extend-exclude` lists and their precedence: ADR-shared-00051;
  matching their entries through a temporary git index: ADR-validator-00009.
- Checking the head's config against the schema its pinned version publishes, the schema subset and its own checker:
  ADR-shared-00052.
- spec-level: config problems get their own rule area, `DDV-CFG`, one rule per kind of problem as for ADR front
  matter (parse, schema, globs), plus one error and one warning for the head's pinned version, so a consumer can tell
  them apart by rule ID.
- spec-level: a pinned version before the first release that publishes the schema is known from its number, so no
  `npm view` call is made for it; nor is one made when the head has no config, since there is nothing to check.
- spec-level: a config file that is empty or holds only comments sets nothing, like a missing file, so `init` can
  later write a config of commented defaults (ADR-shared-00042).
- spec-level: the behaviours of the config file that applies sit under Configuration, as the commands' behaviours sit
  under Commands; those of the head's config sit under the DDV-CFG rules.
- Rules are the normative text and behaviours are examples placed under the rule they illustrate: ADR-shared-00036.
  The Rules table is an index of the rule headings; behaviours of commands and edge cases sit under those headings.
- spec-level: a rule gets one behaviour per condition that can fail on its own, and one per stated allowance, so that
  each condition is pinned by an example; behaviours are numbered in the order of the spec when they are added.
- spec-level: a test cites a behaviour by starting its name with the ID, such as `test("<ID>: ...")`, so the ID shows
  in the test output and `bun test -t <ID>` runs it alone.
- spec-level: test folders count at any depth, so packages in a monorepo are covered; ADR-shared-00041 names the
  folders, and anchors only Gradle source sets, to `src/`.
- spec-level: which files are test files is a definition, not a rule, so it has no rule ID; its behaviours sit under
  DDV-BHV-006, whose finding shows a file is a test file, and the self-citation case under DDV-BHV-005. Look-alike
  folders that must not count share one behaviour, as fixtures do in BHV-validator-132.
- spec-level: DDV-BHV-007 checks behaviour IDs mentioned in Markdown as DDV-REF-001 checks ADR IDs, so a typo in a
  task file or an Acceptance item is caught; it adds no new decision.
- spec-level: DDV-TASK-002 fixes the task-file name and allows only `archive/` below `docs/tasks/`, the layout
  ADR-shared-00032 describes.
- spec-level: test files that are not valid UTF-8 are skipped instead of failing the run, because test folders hold
  binary data.
- spec-level: a `BHV-` heading outside `## Behaviour` is an error, so a misplaced behaviour is not silently ignored.
- spec-level: Markdown is read line by line with no Markdown library. The recognised subset is stated in Edge
  cases and is part of the rules; the reader itself is not a public interface. A replacement must recognise the
  same subset; this repository and the test fixtures are its regression check.

## Acceptance

1. `dd-dev validate` on this repository exits 0 with no errors.
2. Every rule has at least one behaviour (ADR-shared-00036). A test of a rule starts from the valid fixture
   (`test/fixtures/valid/`), changes one thing and gets that rule's finding at the expected file and line, and no
   other finding of that rule; each edge case has a test; the CLI tests check every command, flag and exit code above.
3. `--json` output validates against the published JSON schema.
4. `dd-dev index --write` on this repository reproduces the committed `docs/adrs/index.md`, so DDV-IDX-001 passes.
5. The bundled CLI passes the bundle tests under Bun and under Node 24 and 26, on Linux, macOS and Windows.
6. A test fails when a rule the code reports is missing from the Rules table, when a rule in the table is not
   reported by the code, when a retired ID is still in use, or when the rule table in `docs/guide/validator.md`
   differs from the spec's.
7. The base/head rules are tested on base and head file sets read from fixture folders under `test/fixtures/`, one
   failing case per rule. Sample behaviours live only in fixtures, which are not test files, and tests assert on
   rule, file and line, so this repository's own test sources cite no sample behaviour ID.
8. `--base` and the file set are tested on temporary git repositories, on Linux, macOS and Windows: a branch, a tag
   and a commit ID as `<ref>`; a branch behind its base; an unknown ref, a ref starting with `-`, a tree, a
   repository with no commit, git older than 2.41.0 and a depth-1 clone of a merge commit as tool failures; a
   depth-2 clone as a success; a base with a submodule entry and a file with a filter attribute; `* text eol=crlf`,
   `core.autocrlf=true` and a tracked symlink, where untouched files are not in the change; an ignored
   `node_modules/` test file, an untracked test file and a deleted, unstaged file; `GIT_DIR` set in the environment.
   A plain fixture folder is read without git unless its config has `test-files` entries.
9. The config is tested on fixture folders and temporary git repositories: each DDV-CFG rule, which config applies
   with and without `--base` and without a file, and `test-files` matching with and without `.git`. The `npm view`
   call is tested with a stand-in `npm` first on `PATH`, as the upgrade tests use a stand-in `npx`. A test compares
   the Zod schema's and the subset checker's verdicts on the same configs, and `schema:check` is tested to fail on a
   stale `package.json` copy and on a schema outside the subset. Matching a base file the change deleted
   (ADR-validator-00009) is tested when a rule first reads the base's test files; none does yet.
