---
id: ADR-init-00004
title: "Upgrade a repository with dd-dev upgrade, run as the version to upgrade to: npx @decision-driven/dd-dev@latest upgrade"
status: accepted
scope: init
applies-to: ["src/**", "test/**", "docs/specs/init/**", "docs/guide/**", "README.md", "docs/i18n/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00005, ADR-shared-00028, ADR-shared-00047, ADR-validator-00003]
---

# ADR-init-00004: Upgrade a repository with dd-dev upgrade, run as the version to upgrade to: npx @decision-driven/dd-dev@latest upgrade

## Context and Problem Statement

`dd-dev init` writes the starter files once and never changes an existing file (spec:init). After 0.0.1, an adopter
has no way to take a later version's skills or rules: the spec of `init` leaves this to an upgrade command, which is
a public interface (ADR-shared-00028). What the command does with each file is decided in ADR-init-00008, and how it
treats the team's files and ADRs in ADR-init-00005, -00006 and -00007; this ADR decides the command.

OpenSpec refreshes its files with `openspec update`, run by the installed CLI ([OpenSpec CLI](https://openspec.dev/docs/cli)).
Spec Kit upgrades its CLI first and then the project's files with a second command
([Spec Kit upgrade guide](https://github.github.com/spec-kit/upgrade.html)). dd-dev runs through `npx` with the version
in `.dd-dev/version` (ADR-shared-00047), not as an installed CLI. Whether a bare `npx <package>` always runs the newest
release is unclear: npm documents that `npm exec` uses its package cache, and a secondary source reports newer npm
preferring a version whose `engines` match the running Node over the `latest` tag (not reproduced here).

## Decision Drivers

* Only the new version knows its own files, so the new version does the work; it gets the pinned version's files
  by running that version (ADR-init-00005).
* One command; upgrading to the newest release is the plain case, a chosen version is possible.
* No network beyond `npx` fetching packages, and no git: like `init`, it works in any folder (spec:init).
* An upgrade is a change the team reviews in a pull request (ADR-shared-00047); the command writes files and commits
  nothing.
* Running it twice, or with the version already pinned, changes nothing.

## Considered Options

* `dd-dev upgrade [--dry-run] [path]`, upgrading to the running version
* The same, named `update`
* `dd-dev upgrade --to <version>`, run by the pinned version, which fetches the target version

## Decision Outcome

Chosen option: "`dd-dev upgrade [--dry-run] [path]`, upgrading to the running version", because the running version
holds its own files and can run the pinned version for the old ones (ADR-init-00005), so one command upgrades, and
the version to upgrade to is chosen the way every other `npx` command chooses it.

* **Command.** `dd-dev upgrade [--dry-run] [path]`; `path` defaults to the current directory. The guide names it as
  `npx @decision-driven/dd-dev@latest upgrade`, with `@latest` written out so the target is explicit whatever `npx`
  caches, and `npx @decision-driven/dd-dev@<version> upgrade` for a chosen version.
* **Versions.** The pinned version is read from `.dd-dev/version`:
  * the same as the running version: nothing changes; exit 0, with a message on stderr naming the command that
    upgrades to the newest release;
  * an earlier version: the upgrade runs; when that version cannot be run, it goes on as ADR-init-00005 says;
  * later than the running version: a tool failure (exit 2, ADR-validator-00003); downgrading is not supported;
  * no file, or a value that is not a version number: a tool failure whose message says to restore
    `.dd-dev/version` from the repository's history. It never suggests `init`, which would pin the new version over
    the old files.
* **Output.** One line per file on stdout, like `init`'s, saying what was done or, with `--dry-run`, what would be
  done; `--dry-run` writes nothing. Messages go to stderr. Exit 0, or 2 on tool failure.
* **Network and git.** Only through `npx`, which fetches the running version and, for the old files, the pinned
  version (ADR-init-00005); no git. It writes files under `path` and in temporary folders it removes.

### Consequences

* Good, because upgrading is one command, and the pull request shows every change it made.
* Good, because the version to upgrade to is chosen like any other `npx` version, with no flag of its own.
* Good, because running the pinned version's `upgrade` by mistake changes nothing and says what to run.
* Bad, because a plain `npx @decision-driven/dd-dev upgrade`, without `@latest`, might run an older release.
* Bad, because downgrading needs a manual revert of the upgrade's commit.
* Bad, because a repository that lost `.dd-dev/version` must restore it by hand before it can upgrade.

### Confirmation

The `init` spec states the command, its output and exit codes with behaviours, and tests cite them: same version,
downgrade, missing or malformed `.dd-dev/version`, and `--dry-run` writing nothing.

## Pros and Cons of the Options

### The same, named `update`

* Good, because OpenSpec users know `openspec update`.
* Bad, because "update" also reads as editing the repository's documents, and the handoff, guide and ADRs already
  say "upgrade".

### `dd-dev upgrade --to <version>`, run by the pinned version, which fetches the target version

* Good, because the command can be copied from `AGENTS.md` with the pinned version.
* Bad, because it adds a flag, and the old version would still have to hand the work to the new version's code,
  which alone knows the new files.

## More Information

Session of 2026-12-01. Claude proposed upgrading to the running version and the name `upgrade`; @pigfoot asked that
upgrading without a version go to the newest release, and accepted the interface with `@latest` written out. Refusing
downgrades and the message to restore `.dd-dev/version` were proposed by Claude when drafting, the last after a
fresh-context review found that suggesting `init` would leave the old files pinned to the new version. Before any
commit, with @pigfoot's approval, the network bullet and the version cases were edited when ADR-init-00005 changed to
running the pinned version.

## Revisit when

* dd-dev ships as a standalone binary or an installed CLI rather than through `npx`.
* Teams ask to downgrade or to upgrade only some files.

## Revisions

* r1, 2026-12-01, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
