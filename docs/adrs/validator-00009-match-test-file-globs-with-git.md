---
id: ADR-validator-00009
title: "Match test-files globs by loading the paths into a temporary git index and running git ls-files"
status: accepted
scope: validator
applies-to: ["src/**", "test/**", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00031, ADR-shared-00048, ADR-shared-00051, ADR-validator-00003, ADR-validator-00005, ADR-validator-00007]
---

# ADR-validator-00009: Match test-files globs by loading the paths into a temporary git index and running git ls-files

## Context and Problem Statement

`test-files` entries are globs with git's `:(glob)` meaning (ADR-shared-00051, ADR-shared-00031). `applies-to`
entries with the same meaning are matched by running git against revisions (ADR-validator-00005). Test files must be
decided for two lists of paths:

* the working tree's files, which include new files not yet added, from `git ls-files` when the root has `.git` and
  from a walk of every file otherwise (ADR-validator-00007); these are not in any git revision;
* the base's files under `--base`, the merge base's tree (ADR-validator-00006), since the fails-on-base check must
  know whether a file the change deleted was a test file (ADR-shared-00037); these could be matched as
  ADR-validator-00005 matches a revision.

A directory without `.git`, such as a test fixture, must still be validated. Config entries come from the base under
`--base` (ADR-shared-00043), but a local run reads the working tree's config, so entries are treated as untrusted as
in ADR-validator-00005.

Letting git walk the folder instead does not give ADR-shared-00031's meaning on every system. Tried with git 2.54.0 on
macOS on 2026-12-01: on a case-insensitive file system, `git ls-files --others -- ':(glob)Spec/**'` listed
`Spec/m/a_spec.rb` for the file `spec/m/a_spec.rb`, with and without `.git`; and `git init` sets
`core.precomposeunicode`, so git printed a decomposed `é` in a file name in composed form, while Bun's directory walk
returns it decomposed. git also refuses some paths outright: `core.protectNTFS`, on by default on every system,
and `core.protectHFS`, on by default on macOS, make `update-index` skip names such as `git~1/x` and `.git./x`, which
a working tree can hold.

## Decision Drivers

* Exactly ADR-shared-00031's meaning, case-sensitive and byte for byte, with no second implementation that could
  drift from git.
* One way to match any list of paths: with and without `.git`, head and base.
* Bounded time and no code execution for any entry or path, as in ADR-validator-00005.
* No new runtime dependency and no new matcher to maintain (AGENTS.md rule 6).
* Linux, macOS and Windows, under Node and Bun.

## Considered Options

* Load the paths into a temporary git index and run `git ls-files` with `:(glob)` pathspecs
* Let git walk the folder: `git ls-files --others` with `:(glob)` pathspecs, through a temporary empty repository when
  the root has no `.git`
* A matcher in `src/` that reimplements git's `:(glob)` rules, checked against git in tests
* `git ls-files` with `:(glob)` pathspecs when the root has `.git`; a tool failure when it has none and the config
  has entries

## Decision Outcome

Chosen option: "Load the paths into a temporary git index and run `git ls-files` with `:(glob)` pathspecs", because
git defines the meaning, the file system plays no part in it, and the same steps serve every list of paths.

* **Syntax first.** Each entry passes ADR-shared-00031's syntax check (`src/glob.ts`) before it reaches git; a
  rejected entry makes the config invalid (ADR-shared-00048).
* **Only when needed.** git is run for matching only when the config that applies has at least one `extend-include`
  or `extend-exclude` entry.
* **Steps.** For one list of paths:
  1. Create a temporary folder outside the root and run `git init --bare -q --object-format=sha1` in it, so the
     empty blob ID below stays valid when git's default object format changes.
  2. Load the paths, without duplicates, with `git --git-dir=<temporary> update-index -z --add --index-info`, with
     `GIT_INDEX_FILE` set to a file in the temporary folder, writing `100644 e69de29bb2d1d6434b8b29ae775ad8c2e48c5391
     <path>` per path (the empty blob, which need not exist).
  3. Check that `git ls-files -z` lists exactly the paths loaded. git skips, with exit 0, a path it refuses; with the
     settings below that is a path with a `.`, `..` or `.git` segment (in any case, such as `.GIT/`), which git never
     tracks, and on Windows a path git reads as having a drive prefix. A difference is a tool failure naming the
     paths.
  4. Run `git ls-files -z -- :(glob)<entry>...` for the `extend-include` entries and for the `extend-exclude`
     entries, each entry prefixed by dd-dev, in as many calls as keep each command line under 30 000 characters
     (Windows limits one to about 32 000); `ls-files` takes no pathspec file.
  5. Remove the temporary folder, also on failure.
* **Settings.** Every call on the temporary repository passes `-c core.precomposeunicode=false`, so git does not
  rewrite decomposed Unicode in entries on macOS, and `-c core.protectNTFS=false -c core.protectHFS=false`, so the
  same paths are accepted on every system.
* **Hardening.** As ADR-validator-00005 and ADR-validator-00007: `execFile` with an argument array, entries only after
  `--`, every `GIT_*` environment variable removed before dd-dev sets `GIT_INDEX_FILE`, and, for the calls on the
  temporary repository only, `GIT_CONFIG_GLOBAL` to an empty file and `GIT_CONFIG_NOSYSTEM=1` so no user or system
  setting applies (ADR-validator-00007's `ls-files` keeps them, for the user's ignore rules); NUL-separated input and
  output, a
  time-out of 10 seconds per call, and git 2.41.0 or later. A missing or older git, a time-out, a non-zero exit or
  unparsable output is a tool failure (exit 2, ADR-validator-00003) naming the config key, never an empty match.

### Consequences

* Good, because `test-files` and `applies-to` entries mean the same thing, checked by one syntax check and matched by
  git.
* Good, because matching is case-sensitive and byte for byte on every file system: with git 2.54.0 on macOS,
  `:(glob)spec/**` did not match a loaded `Spec/x_spec.rb`, composed and decomposed `é` names came back unchanged, and
  with `core.precomposeunicode=false` a decomposed entry matched only the decomposed name.
* Good, because the working tree's files and the base's, including files the change deleted, are matched the same
  way.
* Good, because no matcher is written or maintained; measured on 2026-12-01, creating the temporary repository took
  about 10 ms and each `ls-files` call about 8 ms.
* Bad, because a run without `.git` but with entries now needs git, where it needed only the file system.
* Bad, because each list costs four or five git processes and a temporary folder outside the root.
* Bad, because a file whose path has a `.git` segment in another case, such as `.GIT/x`, stops the run with a tool
  failure.

### Confirmation

Tests on temporary directories, with and without `.git`: an `extend-include` entry that matches an untracked file, an
`extend-exclude` entry, an entry whose case differs from the file, a file name and an entry with a decomposed accented
character, a path such as `git~1/x`, a base file the change deleted, and, with `.git`, an ignored file that is never
matched; the validator spec's behaviours for
`test-files` are cited by them.

## Pros and Cons of the Options

### Let git walk the folder: `git ls-files --others` with `:(glob)` pathspecs, through a temporary empty repository when the root has no `.git`

* Good, because no list is built: git reads the working tree itself, and with `.git` its ignore rules apply directly.
* Bad, because only files on disk can be matched, so the base's files need a second method (ADR-validator-00005's
  `git diff` against the merge base).
* Bad, because on a case-insensitive file system git prints a path in the entry's case, and on macOS in composed
  Unicode form, so the output must be compared with the repository's files and a decomposed name is dropped.
* Bad, because files inside a nested folder with its own `.git` are listed by the walk but not by git.

### A matcher in `src/` that reimplements git's `:(glob)` rules, checked against git in tests

* Good, because no process is started and no temporary folder is written.
* Bad, because it is a second implementation of ADR-shared-00031's meaning that can drift from git, which
  ADR-validator-00005 rejected for `applies-to`.
* Bad, because it must be protected against slow patterns itself, which git 2.41.0 already handles.

### `git ls-files` with `:(glob)` pathspecs when the root has `.git`; a tool failure when it has none and the config has entries

* Good, because it is the simplest: no temporary repository.
* Bad, because a fixture directory cannot test a config with entries, so the validator's own tests need a git
  repository for each case.
* Bad, because a directory that validates without a config stops validating when one is added, and the base's
  files still need a second method.

## More Information

Session of 2026-12-01. Asked whether there was a better way than a matcher of its own, Claude checked that git
matches in a directory without `.git` through a temporary empty repository whose work tree is the root, and
recommended it; @pigfoot chose ADR-shared-00031's `:(glob)` meaning matched by git. While drafting, Claude found the
case-insensitive file system problem. A fresh-context review then found that deleted base files could not be matched
and that composed and decomposed names differ, and proposed loading the paths into a temporary index; Claude
reproduced the findings and the proposal with git 2.54.0 and recommended it; @pigfoot chose it. A second
fresh-context review corrected the claim that base files could not be matched by the other options, and found the
`core.precomposeunicode`, `core.protectNTFS` and `core.protectHFS` effects, the object format and the command-line
limit; Claude reproduced the first two on macOS. The count check, the config isolation and the tool-failure option were
added by Claude when drafting.

## Revisit when

* git gains a command that matches pathspecs against a given list of paths without an index.
* Adopters run the validator where git is not installed.
* The number of git processes per run becomes noticeable in large repositories.

## Revisions

* r1, 2026-12-01, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
