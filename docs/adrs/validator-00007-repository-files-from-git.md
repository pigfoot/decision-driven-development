---
id: ADR-validator-00007
title: "Take a repository's files from git ls-files when its root has .git, and every file otherwise"
status: accepted
scope: validator
applies-to: ["src/**", "test/**", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00033, ADR-shared-00035, ADR-validator-00003, ADR-validator-00005, ADR-validator-00006]
---

# ADR-validator-00007: Take a repository's files from git ls-files when its root has .git, and every file otherwise

## Context and Problem Statement

Until now the validator read only `AGENTS.md` and the Markdown under `docs/`, so which files a repository holds never
mattered. Two new needs make it matter. Behaviour coverage (ADR-shared-00033) searches test files across the whole
repository, and the default glob `*.test.*` also matches files under `node_modules/`, so a dependency's test that
mentions a behaviour-like ID would count as a citation, or as a citation of an unknown ID. The base/head rules
(ADR-shared-00035) need the list of files a change touches, and a head directory with installed dependencies or
build output would show all of them as added, so a PR that changes only a spec would look as if it changed code.

The files that matter are the ones git would commit: tracked files and new files that are not ignored. Build output,
dependencies and editor files are ignored by `.gitignore` and `.git/info/exclude`. In a local run the head is a
working directory with uncommitted changes, and a new test that is not yet added must still count.

## Decision Drivers

* Ignored files (dependencies, build output) are never read as part of the repository.
* A local run sees the working directory as it would be committed, including new files not yet added.
* Which files are ignored means what git says, with no second implementation of ignore rules (as for globs,
  ADR-shared-00031).
* A directory that is not a git repository, such as a test fixture, can still be validated, without git.
* git runs only read-only commands that start no hooks, filters or external programs.

## Considered Options

* `git ls-files` (tracked and untracked, not ignored) when the root has `.git`; every file otherwise
* Every file under the root except `.git`
* Every file under the root, minus what the root's `.gitignore` excludes, parsed by dd-dev

## Decision Outcome

Chosen option: "`git ls-files` (tracked and untracked, not ignored) when the root has `.git`; every file otherwise",
because git already knows which files belong to the repository, its ignore rules are the ones the team maintains, and
a directory without git still works.

* **With `.git`.** When `<path>/.git` exists (a folder, or a file as in a worktree), the repository's files are those
  that `git ls-files -z --cached --others --exclude-standard` lists, run with `<path>` as the working directory, that
  exist on disk as files. Deleted but unstaged files and submodule entries are left out. The check looks only at
  `<path>` itself; a folder inside another repository (such as a test fixture) has no `.git` and takes the next rule.
* **Without `.git`.** Every file under `<path>`, at any depth, except a `.git` entry.
* **Every rule uses this set.** The Markdown rules, the index, the test-file search and the base/head comparison
  (ADR-validator-00006) all read from it, so an ignored file is never checked.
* **Running git.** git is started with `execFile` and an argument array, with every `GIT_*` environment variable
  removed so that the repository and its settings come only from `<path>`, a time-out of 10 seconds, and git 2.41.0
  or later, as for matching (ADR-validator-00005). `ls-files` starts no hooks, filters or diff drivers. A missing or
  older git, a time-out, a non-zero exit (for example git's "dubious ownership" refusal) or unparsable output is a
  tool failure (exit 2, ADR-validator-00003), never an empty set.
* **Operating systems.** Linux, macOS and Windows. Paths are `/`-separated on every system: as git prints them, and,
  without `.git`, joined with `/` by dd-dev.

### Consequences

* Good, because dependencies, build output and other ignored files are never read, locally or in CI.
* Good, because a new test that is not yet added counts in a local run, as it will after the commit.
* Good, because test fixtures and other plain directories are validated without git.
* Bad, because validating a repository now needs git, where it needed only the file system.
* Bad, because files ignored only locally (through `.git/info/exclude` or a global excludes file) are skipped in a
  local run but present in CI, so the two can differ; in this repository `docs/reviews/` is such a folder and is no
  longer checked.
* Bad, because the spec's constraint "no git commands" no longer holds and is rewritten.

### Confirmation

`test/files.test.ts`, on temporary git repositories: tracked and untracked files, ignored and deleted ones, and
`GIT_DIR` in the environment (validator spec, Acceptance 8).

## Pros and Cons of the Options

### Every file under the root except `.git`

* Good, because no git and no process to start.
* Bad, because `node_modules/` and build output are read; a dependency's test can count as a citation, and a head
  with installed dependencies shows thousands of added files against its base.
* Bad, because it works only on clean checkouts, which the validator cannot verify, and a local head is never one.

### Every file under the root, minus what the root's `.gitignore` excludes, parsed by dd-dev

* Good, because no git.
* Bad, because dd-dev would reimplement git's ignore rules (nested `.gitignore` files, negation, `.git/info/exclude`,
  global excludes), and the copy could disagree with git, as ADR-shared-00031 rejected for globs.
* Bad, because it still needs tests against git to be trusted.

## More Information

Found while listing the choices for the validator spec on 2026-11-29: Claude pointed out that the coverage search and
the base/head comparison both read ignored files. Claude recommended git's list; @pigfoot chose it. Claude checked
with git 2.54.0 that the command lists 90 files in this repository and none under `node_modules/`, includes new files
not yet added, works in a worktree whose `.git` is a file, and from a subfolder lists the parent repository's files,
which is why only `<path>/.git` decides. The `.git` rule, the removal of `GIT_*` variables and the failure cases were
proposed by Claude when drafting. Edited after acceptance, before the file was committed, at @pigfoot's request
(2026-11-29): @pigfoot added that Linux, macOS and Windows must all be supported.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

* Adopters report that local and CI runs disagree because of locally ignored files.
* git changes what `ls-files --others --exclude-standard` lists.

## Revisions

* r1, 2026-11-29, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-29, before the files were
  committed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
