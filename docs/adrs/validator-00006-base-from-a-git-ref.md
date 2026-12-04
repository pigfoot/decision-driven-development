---
id: ADR-validator-00006
title: "Give the base/head rules their base as a git ref with --base, read from git objects without a checkout"
status: accepted
scope: validator
applies-to: ["src/**", "test/**", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00009, ADR-validator-00003, ADR-validator-00005, ADR-validator-00007]
---

# ADR-validator-00006: Give the base/head rules their base as a git ref with --base, read from git objects without a checkout

## Context and Problem Statement

Several rules compare a change's base and head: the behaviour rules of ADR-shared-00035 (a new behaviour starts
`planned`, an activated one keeps its text, a downgrade changes only Markdown under `docs/`), and the rules the
validator spec already plans (revision bumps, ID collisions against the base branch, the stale `applies-to` warning).
Today `dd-dev validate` reads one directory. It needs a way to receive the base, which is part of the command-line
interface and so public (ADR-shared-00028).

The head is the directory being validated: in CI a checkout of the pull request, locally a working directory with
uncommitted changes. Its files are those of ADR-validator-00007, which already runs git. ADR-validator-00005 matches
`applies-to` entries with `git diff <base> <head>` and reads a pull request's tree as git objects rather than
checking it out.

## Decision Drivers

* A local run is one command, with no extra checkout to create and clean up.
* Reading the base runs no hooks or filters and needs no checkout; nothing a repository's own files contain makes
  git start a program.
* The same change gives the same result on Linux, macOS and Windows.
* The base is defined the way the other git-based rules define it (ADR-validator-00005).
* The flag is unambiguous: one flag takes one kind of value.
* Tests can exercise the rules without much setup.

## Considered Options

* `--base <ref>`, a commit in the head's repository, read with `git ls-tree` and `git cat-file`
* `--base <dir>`, a second checkout read as plain files
* Both, as `--base <dir>` and `--base-ref <ref>`
* `--base <ref>`, read by creating a temporary worktree

## Decision Outcome

Chosen option: "`--base <ref>`, a commit in the head's repository, read with `git ls-tree` and `git cat-file`",
because locally it is one command (`dd-dev validate --base origin/main`), it reads the base as objects without a
checkout or any hook, and it uses the same repository and the same kind of git commands as ADR-validator-00005 and
-00007.

* **Interface.** `dd-dev validate [--json] [--strict] [--base <ref>] [path]`. Without `--base`, only the rules that
  read one checkout run. With it, the base/head rules run as well. `path` is the head, as before.
* **Resolving the base.** `<ref>` is anything `git rev-parse --verify --end-of-options <ref>^{commit}` accepts in the
  repository at `path`: a branch, a tag or a commit ID. `path` must have `.git` (ADR-validator-00007); a path without
  it, an unknown ref, or a ref that is not a commit is a tool failure (exit 2, ADR-validator-00003). In CI the history
  that joins `<ref>` and `HEAD` must be fetched: for a pull request's merge commit a fetch depth of 2 is enough, while
  with depth 1 `git merge-base` finds no merge base even when the base commit itself was fetched (checked with git
  2.54.0). The tool-failure message then says to fetch more history.
* **The base is the merge base.** The base compared is `git merge-base <commit> HEAD`, run on the resolved commit IDs,
  so only the head's own changes are compared, as `git diff <ref>...HEAD` shows them. A branch that is behind
  `<ref>` is therefore not reported as deleting what `<ref>` added since. When the head is the result of merging the
  change into `<ref>` (as GitHub's merge ref for a pull request is), the merge base is `<ref>` itself. No common
  ancestor, or a repository without a commit at `HEAD`, is a tool failure.
* **Reading the base.** The base's files are the blobs that `git ls-tree -r -z --full-tree <commit>` lists, with
  submodule entries left out; their content comes from `git cat-file --batch`, which applies no filters and no text
  conversion. Nothing is checked out or written.
* **What a change touches.** The paths that `git diff --name-status -z --no-renames --no-ext-diff --no-textconv
  <merge base>` lists, which compares the merge base with the working tree, plus the untracked files that are not
  ignored (`git ls-files -z --others --exclude-standard`). A rename is a deletion and an addition, as in
  ADR-validator-00005. git decides what changed, so line-ending conversion (`eol`, `core.autocrlf`) and symlinks do
  not make an untouched file look changed, as comparing bytes with the blob would (checked with git 2.54.0).
  Comparing the working tree can run a clean filter that the git configuration defines (git-lfs, for example);
  filter programs come only from the configuration, never from the repository's files.
* **Operating systems.** Linux, macOS and Windows. Paths come from git, separated by `/`, on every system; Windows
  defaults such as `core.autocrlf=true` and `core.symlinks=false` give the same change as on Linux.
* **Running git.** The same hardening as ADR-validator-00007: `execFile`, every `GIT_*` variable removed, a time-out
  of 10 seconds per call, git 2.41.0 or later; `<ref>` is passed after `--end-of-options`, so it is never read as an
  option. A failure of any call is a tool failure.
* **Running from the base branch.** Which copy of dd-dev runs, and how CI passes the base, is decided with the CI
  wiring (ADR-shared-00009); this ADR only defines the flag.

### Consequences

* Good, because a local run needs no worktree, and the base is never written to disk.
* Good, because reading the base starts no hooks or filters, even in a repository with its own git configuration.
* Good, because line endings and symlinks are git's business, so Windows, macOS and Linux agree.
* Good, because ADR-validator-00005's `git diff <base>` uses the same base.
* Good, because a branch that is behind its base can be validated locally without rebasing first.
* Bad, because CI must fetch enough history to join the base and the head (`actions/checkout` fetches one commit by
  default); missing history is a tool failure rather than a silent pass.
* Bad, because computing the change can run clean filters from the git configuration.
* Bad, because the command-line tests of the base/head rules need temporary git repositories; the rules themselves
  take two loaded models and the change, so they are tested on models loaded from fixture folders without git.
* Bad, because a run without `--base` silently skips the base/head rules, so CI must pass it.
* Bad, because `git cat-file --batch` output is parsed by dd-dev, which is more code than reading files.

### Confirmation

`test/base.test.ts`, on temporary repositories: a branch, a tag and a commit ID as `<ref>`; an unknown ref, a ref
starting with `-` and a tree; depth-1 and depth-2 clones (validator spec, Acceptance 8).

## Pros and Cons of the Options

### `--base <dir>`, a second checkout read as plain files

* Good, because the tool reads two directories, and tests use two fixture folders.
* Bad, because a local run first needs `git worktree add` and a clean-up afterwards.
* Bad, because ADR-validator-00005's `git diff <base> <head>` needs both commits in one repository, so the stale
  `applies-to` warning would need a revised command.
* Bad, because the base has to be checked out as files, unlike the "read as objects" approach of ADR-validator-00005.

### Both, as `--base <dir>` and `--base-ref <ref>`

* Good, because each user picks the form that suits them.
* Bad, because two forms of the same input double the interface and the tests.

### `--base <ref>`, read by creating a temporary worktree

* Good, because the rules then read plain directories, as with `--base <dir>`.
* Bad, because `git worktree add` runs the post-checkout hook (githooks(5)) and checkout filters, so validating
  starts programs from the user's git configuration.
* Bad, because a failed run can leave a worktree behind.

## More Information

Decided on 2026-11-29 while listing the choices for the validator spec. Claude recommended `--base <dir>`, and
@pigfoot first chose it and asked whether worktrees would work with it. While answering, Claude found that the
coverage search needs git's file list (ADR-validator-00007), and once the validator runs git anyway, the main cost
of a ref went away; Claude then recommended `--base <ref>`, and @pigfoot changed the choice to it. Claude checked in
githooks(5) for git 2.54.0 that `git worktree add` runs the post-checkout hook unless `--no-checkout` is used. The
details of resolving, reading and comparing were proposed by Claude when drafting.

Edited after acceptance, before the first release and before the file was committed, at @pigfoot's request
(2026-11-29), without a revision bump: Claude found that comparing a branch with a newer base reports everything the
base added since as deleted by the branch, and proposed comparing with the merge base (chosen over requiring the base
to be an ancestor of `HEAD`, and over comparing as given); @pigfoot chose the merge base and asked for this ADR to be
edited. In the same way, again at @pigfoot's request: Claude found by testing that comparing bytes reports untouched
files as changed under `eol` attributes and for symlinks, and that a depth-1 clone has no merge base, so the change
is now computed by git and the history requirement is stated; @pigfoot added that Linux, macOS and Windows must all
be supported. Later the same day, at @pigfoot's request: the consequence on testing was corrected to say that the
base/head rules are tested on models loaded from fixture folders, as built, not on file sets built in memory.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

* CI setups often fail because the base commit was not fetched.
* A second input form is requested by several adopters.

## Revisions

* r1, 2026-11-29, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-29, before the files were
  committed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
