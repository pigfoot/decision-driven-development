---
id: ADR-shared-00028
title: "Expose the toolkit as one dd-dev binary with subcommands, and treat commands and flags as a public interface"
status: accepted
scope: shared
applies-to: ["src/cli.ts", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00019, ADR-validator-00003]
---

# ADR-shared-00028: Expose the toolkit as one dd-dev binary with subcommands, and treat commands and flags as a public interface

## Context and Problem Statement

Adopters call the toolkit from CI jobs, editor tasks, agent instructions and `package.json` scripts. ADR-validator-00003
fixes what the validator prints and its exit codes, and ADR-shared-00017 fixes the package name, but no decision
fixes how the toolkit is invoked: the command names `validate` and `index`, the `[path]` argument and the flags
`--json`, `--strict` and `--write`. ADR-shared-00024 counts commands as a public interface that needs an ADR, and
the validator spec currently cites ADR-validator-00003 for them, which does not decide them. More commands are planned:
`init` (ADR-shared-00019 names `bunx @decision-driven/dd-dev init` as the entry point) and later the review job.

## Decision Drivers

* Invocations written into adopters' CI, scripts and agent instructions must keep working across releases.
* The toolkit will grow beyond the validator (`init`, review) without adding new package names or binaries.
* One entry point for `bunx @decision-driven/dd-dev ...` and `npx @decision-driven/dd-dev ...`, which
  ADR-shared-00019 already assumes.
* No command modifies files unless the user asks for it, and a user can see what a writing command would change
  before running it.

## Considered Options

* One `dd-dev` binary with subcommands (`dd-dev <command> [flags] [path]`); adding commands or flags is not breaking, removing or renaming them is
* One binary per tool (`dd-validate`, `dd-index`, later `dd-init`)
* One command whose default action is validation, with other actions as flags (`dd-dev --index`, `dd-dev --write-index`)
* Index regeneration as an auto-fix mode of validation (`dd-dev validate --fix`)

## Decision Outcome

Chosen option: "One `dd-dev` binary with subcommands (`dd-dev <command> [flags] [path]`); adding commands or flags
is not breaking, removing or renaming them is", because it gives one stable entry point that `init` and the review
job can join, and each command's flags stay separate.

The interface as of this decision:

* `dd-dev validate [--json] [--strict] [path]`: runs every rule. `--strict` changes only the exit code: warnings
  make it exit 1; severities and the summary are unchanged.
* `dd-dev index [--write] [path]`: prints the generated ADR index to stdout; `--write` writes `docs/adrs/index.md`.
  Without `--write` nothing is written.
* `dd-dev --help` (or `-h`) and `dd-dev --version` print and exit 0; `dd-dev` with no command prints the usage and
  exits 2.
* Every command that writes files supports `--dry-run`: it lists each file it would create or change, writes
  nothing, and exits as the real run would. `index` is the exception that already meets this: without `--write` it
  prints the content it would write, so it has no `--dry-run` flag.
* `path` names the repository root and defaults to the current directory; the tool does not search upward for a
  root.
* An unknown command, an unknown flag or more than one path is a tool failure: exit 2, a message on stderr, nothing
  on stdout. Exit codes otherwise follow ADR-validator-00003.

Adding a command, a flag or an optional argument is not breaking. Removing or renaming a command or flag, changing
its meaning, or changing what `path` refers to is breaking and follows the ADR-validator-00003 rule: a major package
release with a migration note.

### Consequences

* Good, because adopters can rely on the invocations they write into CI and agent instructions.
* Good, because `init` and the review job are added as subcommands without a new binary or package.
* Good, because people and agents can preview any writing command with `--dry-run` before it touches the checkout.
* Bad, because every writing command must implement and test a dry-run path.
* Bad, because a flag added by mistake can only be removed in a major release.
* Bad, because running from a subfolder does not find the repository root; the user must pass the root as `path`.

### Confirmation

`test/cli.test.ts` and `test/init.test.ts` cover each command, flag and exit code that the validator and init specs
list.

## Pros and Cons of the Options

### One binary per tool (`dd-validate`, `dd-index`, later `dd-init`)

* Good, because each binary is small and its help text is short.
* Bad, because every new tool adds a name to the `bin` map and to adopters' PATH, and
  `bunx @decision-driven/dd-dev ...` no longer names a single entry point.

### One command whose default action is validation, with other actions as flags (`dd-dev --index`, `dd-dev --write-index`)

* Good, because the common case, validation, is the shortest to type.
* Bad, because flags of different actions share one namespace, and `init` and the review job do not fit as flags of
  validation.

### Index regeneration as an auto-fix mode of validation (`dd-dev validate --fix`)

* Good, because one command both reports and repairs, which agents find convenient.
* Bad, because validation would write files, which a read-only CI check must never do, and a generic `--fix` invites
  automatic fixes that the validator spec puts out of scope.

## More Information

Proposed by Claude on 2026-11-29 after a review of the validator spec found that its Choices section cited
ADR-validator-00003 for the command names (an EGM review of the validator spec on 2026-11-29, not kept in the repository; finding R1). The interface
listed above is what `src/cli.ts` already does; the decision makes it binding. The `--dry-run` convention was
added at @pigfoot's request while reviewing the draft; no current command needs code for it, since `index` already
previews without `--write`. Two related changes the review
proposed stay in the validator spec, because they fit the existing meaning of exit code 2 (tool failure): exit 2
when `path` contains none of `docs/adrs/`, `docs/specs/` or `AGENTS.md`, and `index` refusing to run while an ADR's
front matter does not parse.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

An adopter needs to run the toolkit from a subfolder or on several roots in one call, or a command needs flags that
conflict with another command's.

## Revisions

* r1, 2026-11-29, initial (proposed by Claude). Accepted by @pigfoot on 2026-11-29, with the `--dry-run` convention
  added at their request.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
