---
id: ADR-shared-00031
title: "Match applies-to globs exactly as git's :(glob) pathspec does"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "src/**", "test/**", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00001, ADR-shared-00010, ADR-shared-00019, ADR-validator-00005]
---

# ADR-shared-00031: Match applies-to globs exactly as git's :(glob) pathspec does

## Context and Problem Statement

Every ADR lists `applies-to` globs (ADR-shared-00001), and the design relies on them: the review job's decision set
is the ADRs whose `applies-to` matches the diff, and the impact list of a revision includes files they match
(concept brief, "Code PR review" and "What happens to work built on a decision that changes"). Today the validator
only stores the globs and prints them in the index (`src/rules/common.ts`, `src/index-gen.ts`); no decision says
what a glob means, so the answer would depend on whatever library or runtime matches it.

Glob dialects disagree exactly where dd-dev cares. Under Node 26.13.1, `path.matchesGlob(".github/x.yml", "**")` is
`false`; under Bun 1.4.5 it is `true`, and the package runs under both (ADR-shared-00019). adrkit and ripgrep hide
files whose names start with `.` unless asked, so `**` skips `.github/` and `.agents/`, the folders that hold CI
and agent configuration. ripgrep also matches `*.yml` at any depth, as `.gitignore` patterns do. In dd-dev a decision
may come before its code (ADR-shared-00010): ADR-shared-00016 and -00017 apply to `.agents/skills/**`, which matches
no file yet.

## Decision Drivers

* The same ADR and the same change give the same match in the validator, the review job and any later command, under
  Node and Bun.
* An author can look up what a glob means in existing documentation, and a test can check the implementation against
  a reference rather than against itself.
* `**` covers the whole repository, including `.github/` and `.agents/`.
* The paths matched are the paths git reports for a change.
* A glob may match nothing yet, because decisions come before code; a glob that stops matching because files moved or
  were deleted must surface.

## Considered Options

* git's `:(glob)` pathspec, with the forms git calls invalid rejected
* A closed glob syntax defined by dd-dev (`*`, `?`, whole-segment `**`, `{a,b}`, every other character literal)
* Typed matchers as in adrkit's `affects` (path, package and other types)
* `.gitignore`-style patterns, as ripgrep's `-g` uses them
* Leave the meaning to whatever glob library or runtime the implementation uses

## Decision Outcome

Chosen option: "git's `:(glob)` pathspec, with the forms git calls invalid rejected", because git already documents
these rules (gitglossary, "pathspec", magic word `glob`), treats files whose names start with `.` like any other, is
the source of every path dd-dev matches, and can serve as the reference in tests.

* **Meaning.** An `applies-to` entry matches a repository-relative path exactly when
  `git ls-files -- ':(glob)<entry>'` would list that path, as documented in gitglossary and observed with git 2.54.0.
  In short:
  * `*` and `?` do not match `/`; `[...]` is a bracket expression (`[a-z]`, `[!a]`, `[^a]`); `\` makes the next
    character literal, so `app/(authed)/\[id\]/**` matches the folder `[id]`.
  * `**/` at the start matches in all directories, `/**` at the end matches everything inside, `/**/` matches zero
    or more directories, and `**` alone matches every file.
  * An entry without wildcards matches the path itself and, if it names a folder, every file inside it (`src`
    matches `src/cli.ts`).
  * Matching is case-sensitive, and files and folders whose names start with `.` match like any other.
* **Rejected forms.** The validator reports an error for an entry that is empty, which git reads as every file;
  starts with `:` (pathspec magic) or `/`; has an empty segment (`a//b`, a trailing `/`) or a `.` segment, which git
  drops (so `.` alone means every file, and `**/./**` means `**/**`); contains a `..` segment; has a `[` that opens a
  bracket expression without a closing `]`, or ends with an unescaped `\`, both of which git silently matches against
  nothing; uses `**` in any other position, which gitglossary calls invalid (`a**`, `**.ts`); uses a POSIX class such
  as `[[:alpha:]]`; has a `**` segment directly after another (`**/**`, which means the same as `**`); has more than
  two `**` segments; or is longer than 512 characters. Every accepted entry therefore means what git means. The `**`
  limits exist because entries come from pull requests and git's matching time grows steeply with consecutive `**`
  segments (More Information).
* **A change.** An ADR applies to a change when any of its entries matches any path the change adds, modifies,
  deletes or renames (both the old and the new path).
* **Matching nothing.** An entry that matches no file in a checkout is valid. A change that makes an entry of an
  accepted ADR stop matching, because it deleted or renamed the last file the entry matched, gets a warning naming the
  ADR and the entry; this is a base/head rule in the validator spec.
* **One implementation.** The validator and every later command match entries the same way, tested on one table of
  cases under Node and Bun. Runtime built-ins whose results differ (`path.matchesGlob`, `Bun.Glob`) are not used.
  How matching is done is decided in ADR-validator-00005.

### Consequences

* Good, because the meaning is documented outside dd-dev, and git itself can do or check the matching.
* Good, because `**` covers dot folders, so CI and agent configuration are never left out of a decision by accident.
* Good, because a decision can be recorded before its code exists, and a stale entry still surfaces when files move.
* Bad, because a literal `[`, `]`, `*`, `?` or `\` in a path must be escaped with `\`, which is easy to forget for
  paths such as Next.js route folders, and such an entry must be written in single quotes in YAML, since `\[` is not
  a valid escape inside double quotes.
* Bad, because there are no braces; `src/{a,b}/**` is written as two entries.
* Bad, because a decision about a dependency version cannot be targeted more narrowly than the manifest file.
* Bad, because "everything except X" cannot be written; git's `:(exclude)` magic is rejected with the other magic,
  and the ADR lists the paths it covers instead.
* Bad, because a few globs git accepts (more than two `**` segments) are rejected to keep matching time bounded.

### Confirmation

DDV-ADR-013 rejects the forms above, with a table of cases in `test/glob.test.ts`, including an entry of 150
repeated `**/` segments (validator spec). Intended: the same table runs against a fixture repository through git once
matching is built (ADR-validator-00005), and the base/head rule warns when a change makes an entry of an accepted ADR
stop matching.

## Pros and Cons of the Options

### A closed glob syntax defined by dd-dev (`*`, `?`, whole-segment `**`, `{a,b}`, every other character literal)

* Good, because brackets and parentheses in paths need no escaping, and braces are available.
* Bad, because dd-dev would define and document its own dialect, and tests could only compare the implementation
  with dd-dev's own reading of it.
* Bad, because authors would have to learn rules that differ from git's in small ways.

### Typed matchers as in adrkit's `affects` (path, package and other types)

* Good, because a decision about a dependency can be matched by package and version range instead of by file.
* Bad, because the field becomes a list of objects, and each extra type needs its own input: package matching needs
  a lockfile-diff parser, and adrkit's catalog types need a catalog most repositories do not have.
* Bad, because in adrkit only `path` works outside its CI Action, and its paths skip dot folders by default.

### `.gitignore`-style patterns, as ripgrep's `-g` uses them

* Good, because many developers know the syntax from `.gitignore` files and ripgrep.
* Bad, because a pattern's meaning depends on whether it contains `/` (`*.yml` matches at any depth), and on ordering
  for `!` negation, so a later entry can silently remove a path an earlier one covered.
* Bad, because ripgrep hides dot files unless `--hidden` is given (with ripgrep 16.0.0 in this repository,
  `-g '.github/**'` listed nothing), lists files on disk rather than files git tracks, and is an extra
  binary adopters may not have.

### Leave the meaning to whatever glob library or runtime the implementation uses

* Good, because nothing extra to specify or test.
* Bad, because the same glob already matches differently under Node and Bun (`**` and dot files), so a review could
  pick a different decision set depending on where it ran.
* Bad, because a library upgrade could silently change which decisions apply.

## More Information

Proposed by Claude on 2026-11-29 as candidate 1 of the [adrkit spike](../spikes/2026-11-29-adrkit.md), after the
author asked whether adrkit's `affects` should be copied whole. A first draft defined a closed dd-dev syntax; the
author asked for a better way than choosing a dot-file rule by hand, and chose git's `:(glob)` pathspec after Claude
compared it with ripgrep's globs. Behaviour was checked locally on 2026-11-29 with git 2.54.0 (`git ls-files --
':(glob)…'`), ripgrep 16.0.0, Node 26.13.1 and Bun 1.4.5. gitglossary says "other consecutive asterisks are
considered invalid", while git 2.54.0 matched `docs/a**` like `docs/a*`; rejecting those forms keeps dd-dev on the
documented behaviour.

Timing with git 2.54.0 on 2026-11-29, `git diff --name-only -z <empty tree> HEAD -- ':(glob)<entry>'`: an entry of
`**/` repeated n times followed by `x` took 0.03 s for n = 20, 0.44 s for n = 40, 5.9 s for n = 60, and did not
finish within 15 s for n = 80 (241 characters) or within 120 s for n = 150. Entries with two `**` segments and up to
120 `*` wildcards, eight alternating `**/d1` segments, or 29 `*/` segments, matched against a path 30 folders deep,
each took about 0.03 s. git 2.41.0 had already fixed exponential behaviour in its wildmatch code
("pw/wildmatch-fixes"); consecutive `**` segments still grow steeply. The limits above, and the time-out in
ADR-validator-00005, were added after the author asked about security.

Three rejected forms were added on 2026-11-29 while writing the validator spec (proposed by Claude, accepted by
@pigfoot): with git 2.54.0, `git ls-files -- ':(glob)'` listed every file in this repository, while an unclosed
`[` (`docs/adrs/shared-0001[0-2*`) and a trailing `\` (`src/cli.ts\`) listed nothing and reported no error.
Empty and `.` segments were added the same day after an advisor review of the implementation (proposed by Claude,
accepted by @pigfoot): `git ls-files -- ':(glob).'` and `':(glob)**//**'` each listed every file, and
`':(glob)docs//adrs'` matched like `docs/adrs`. The same check showed that git reads an escaped `\/` as a separator.

## Revisit when

Adopters need to target decisions by package version, API or another unit that paths cannot express, git changes the
documented `:(glob)` rules, or escaping brackets proves a frequent source of wrong entries.

## Revisions

* r1, 2026-11-29, initial (proposed by Claude). Accepted by @pigfoot on 2026-11-29.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
