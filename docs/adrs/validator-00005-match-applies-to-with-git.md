---
id: ADR-validator-00005
title: "Match applies-to entries by running git with a :(glob) pathspec, hardened for untrusted entries"
status: accepted
scope: validator
applies-to: ["package.json", "src/**", "test/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00009, ADR-shared-00019, ADR-shared-00031]
---

# ADR-validator-00005: Match applies-to entries by running git with a :(glob) pathspec, hardened for untrusted entries

## Context and Problem Statement

ADR-shared-00031 defines an `applies-to` entry to match a path exactly when git's `:(glob)` pathspec does, and lists
the entries the validator rejects. Something must perform the match. Every place that needs it already works from
git data: the files a pull request changes, the files in a base or head revision for the stale-entry warning, the
impact list of a revision, and the review job's decision set (concept brief). Entries come from ADR files that a pull
request can change, while the review job runs on the default branch with more permissions (ADR-shared-00009), so
an entry is untrusted input there. The package runs under Node and Bun (ADR-shared-00019).

## Decision Drivers

* Exactly git's meaning, with no second implementation that could drift from it.
* Bounded time and no code execution for any entry or path a pull request can supply.
* No new runtime dependency (AGENTS.md rule 6).
* The same result under Node and Bun, on Linux, macOS and Windows.

## Considered Options

* Run git with a `:(glob)` pathspec per entry, with the hardening below
* A matcher in `src/` that reimplements git's `:(glob)` rules, checked against git in tests
* picomatch 4.0.7 with options and a wrapper
* minimatch 11 with options and a wrapper

## Decision Outcome

Chosen option: "Run git with a `:(glob)` pathspec per entry, with the hardening below", because git defines the
meaning, so running it cannot disagree with ADR-shared-00031, and the commands that need matching already read
from git.

* **Syntax first.** Before any entry reaches git, the validator's own check (ADR-shared-00031) rejects the forbidden
  forms, including a leading `:` and more than two or consecutive `**` segments. This check needs no git and also
  runs in the single-checkout rules.
* **Commands.** Files in a revision: `git diff --name-only -z <empty tree> <rev> -- :(glob)<entry>`. Files a change
  touches: `git diff --name-status -z --no-renames <base> <head> -- :(glob)<entry>`, so a rename is seen as a delete
  and an add and both paths are matched. `git ls-tree` does not accept `:(glob)` and is not used.
* **No shell, no options from input.** git is started with `execFile` and an argument array; the entry is always
  after `--` and always prefixed by dd-dev with `:(glob)`.
* **Environment.** git runs with `GIT_LITERAL_PATHSPECS`, `GIT_GLOB_PATHSPECS`, `GIT_NOGLOB_PATHSPECS` and
  `GIT_ICASE_PATHSPECS` removed, since each changes how pathspecs are read (git(1)), plus `--no-ext-diff` and
  `--no-textconv`. The pull request's tree is read as objects and never checked out in the review job, so no
  configuration or diff driver comes from it.
* **Output.** Output is NUL-separated (`-z`), so a path containing a newline or quote cannot forge another entry.
* **Time-out.** Each git call has a time-out of 10 seconds. A time-out or any non-zero exit is an error naming the
  ADR and the entry; it never counts as "no match".
* **Version.** git 2.41.0 or later is required, the first release with the wildmatch fixes for exponential matching
  time; an older git is an error with the version found.

### Consequences

* Good, because the match is git's by construction; tests check dd-dev's use of git, not a copy of git's rules.
* Good, because no dependency is added and no matcher code is maintained.
* Bad, because matching needs git and a repository; the single-checkout rules can check syntax but not matches.
* Bad, because each entry costs a git process, about 8 ms each on the author's machine and more on Windows; a
  repository with hundreds of entries spends seconds.
* Bad, because a git release could change matching time or behaviour; the version check and the time-out limit the
  damage, and the case table detects a change in behaviour.

### Confirmation

None yet. Intended: a case table runs against a fixture repository in `bun test` and in the bundle tests under Node,
on Linux, macOS and Windows; tests cover a rejected `**/**` entry, a git call that times out, a path containing a
newline, and each environment variable above set to `1`.

## Pros and Cons of the Options

### A matcher in `src/` that reimplements git's `:(glob)` rules, checked against git in tests

* Good, because no process per entry, and matching works without a repository.
* Good, because a dynamic-programming matcher has a known time bound.
* Bad, because git's wildmatch rules (bracket expressions, escapes, the `**` forms) are reimplemented and must be
  kept equal to git's, with git needed in tests anyway.

### picomatch 4.0.7 with options and a wrapper

* Good, because widely used (MIT, no dependencies), with options to switch off negation, extglobs and brackets.
* Bad, because its semantics differ from git's (dot files by default, brace expansion), so a wrapper must change
  them, and the result is a third dialect checked against git.
* Bad, because it compiles globs to regular expressions and has had ReDoS advisories (fixed in 4.0.4); it adds a
  bundled dependency.

### minimatch 11 with options and a wrapper

* Good, because widely used.
* Bad, because the same semantic gap and wrapper as picomatch, also via regular expressions.
* Bad, because it brings two dependencies (`brace-expansion`, `@isaacs/nonrecursive-glob-match`) under the
  BlueOak-1.0.0 licence.

## More Information

Proposed by Claude on 2026-11-29. The author first chose a matcher written in the toolkit for a closed dd-dev syntax;
after ADR-shared-00031 moved to git's `:(glob)` rules, the author asked to use git and then asked about security,
which added the hardening and the `**` limits. Checked on 2026-11-29: git 2.54.0 supports `:(glob)` in `git diff`
and `git ls-files` but not `git ls-tree`; matching stays case-sensitive with `core.ignorecase=true` on macOS; the
four environment variables are documented in git(1); the wildmatch fixes are in the git 2.41.0 release notes; 100
calls of `git ls-files -- ':(glob)docs/**/*.md'` took 0.79 s. The timings of repeated `**/` entries are in
ADR-shared-00031. picomatch and minimatch facts were read from the npm registry and GitHub advisories the same day.

## Revisit when

Matching must work outside a git repository, process start-up makes large repositories slow, or git's matching time
for accepted entries regresses.

## Revisions

* r1, 2026-11-29, initial (proposed by Claude). Accepted by @pigfoot on 2026-11-29.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
