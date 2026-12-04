---
id: ADR-init-00005
title: "Get the pinned version's files by running its init in a temporary folder at upgrade time, and count a team file as unedited when it equals them"
status: accepted
scope: init
applies-to: ["src/**", "test/**", "docs/specs/init/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00001, ADR-init-00002, ADR-init-00004, ADR-init-00006, ADR-init-00007, ADR-init-00008, ADR-shared-00047]
---

# ADR-init-00005: Get the pinned version's files by running its init in a temporary folder at upgrade time, and count a team file as unedited when it equals them

## Context and Problem Statement

`dd-dev upgrade` (ADR-init-00004) replaces a team file only when the team has not edited it (ADR-init-00008), and
gives the team the changes to an edited one (ADR-init-00006). It must therefore tell an unedited file from an edited
one, and for an edited one it needs the text the pinned version wrote, to show what the new version changed. It also
needs the list of managed files the pinned version wrote, to delete the ones a new version retires (ADR-init-00008),
and to know whether the process ADRs changed (ADR-init-00007). ADR-init-00002 made `init`'s output depend only on the
version and its options, with no date, random value or machine detail, so the pinned version's `init` writes exactly
what it wrote before. The team files are `AGENTS.md` (one text with `--process-adrs`, one without), the two templates
and `.dd-dev/.gitignore`. The default `AGENTS.md` links to dd-dev's reasons at the tag of the version that wrote it
(ADR-init-00001), so its text changes in every release even when no rule does.

OpenSpec ships SHA-256 fingerprints of every file each released version generated
([prior-art spike](../spikes/2026-11-28-prior-art.md)). Spec Kit uses an install manifest with content hashes to
detect local edits ([Spec Kit upgrade guide](https://github.github.com/spec-kit/upgrade.html)); the guide does not say
where the manifest is stored.

## Decision Drivers

* The package does not grow with every release, and a release needs no extra step.
* Works for repositories set up with 0.0.1, which recorded nothing.
* Adds no file to the adopter's repository.
* Gives dd-dev's own old text, also after the team has merged earlier upgrades, so that an edited file can be shown
  the new version's changes.
* A file whose line endings git converted (`core.autocrlf` on Windows) counts as unedited.

## Considered Options

* Run the pinned version's `init` in a temporary folder at upgrade time
* The texts of every released version's team files, in the package
* SHA-256 fingerprints of every released version's files, in the package
* A manifest of hashes that `init` writes into the adopter's repository
* Read the old text from the repository's git history

## Decision Outcome

Chosen option: "Run the pinned version's `init` in a temporary folder at upgrade time", because it gives the exact
files the pinned version wrote, 0.0.1 included, with nothing stored in the package or the adopter's repository, and
`npx`, which runs every dd-dev command, already fetches packages.

* **Getting the old files.** The upgrade runs `npx --yes @decision-driven/dd-dev@<pinned version> init` twice, into
  two new temporary folders, once with `--process-adrs` and once without, and removes the folders afterwards. The
  two outputs give the pinned version's text of each team file, the managed paths it wrote and its process ADRs.
* **Unedited.** A team file is unedited when its text, with CRLF line endings turned into LF, equals that path's text
  in either output.
* **The old text.** For an edited file, the old text is that path's text in the pinned version's output. For
  `AGENTS.md`, which has a text per output, it is the text whose diff against the team's file changes fewer lines.
* **Links.** Before the pinned and the running version's texts of the default `AGENTS.md` are compared or diffed, the
  tag in its links is set to one value, so a release that changes only the links counts as not changing the file;
  the team's links keep the tag that wrote them (ADR-shared-00047).
* **When the pinned version cannot be run** (offline, removed from the registry, or its `init` fails): the upgrade
  goes on without the old files. Every team file counts as edited and gets the new text beside it with no diff
  (ADR-init-00006); managed files are replaced and created, but none is deleted; the process ADRs are not reported.
  The output says why.

### Consequences

* Good, because the package carries no history, and a release has no record to add or check.
* Good, because the old files are what the pinned version really wrote, with no record that could drift from it.
* Good, because 0.0.1 repositories upgrade like any other.
* Bad, because an upgrade downloads the pinned version too, and runs it; it needs `npx` (npm), as ADR-shared-00025
  already requires.
* Bad, because a pinned version that cannot be run gives no diffs and no deletions.
* Bad, because starting `npx` from Node needs care on Windows, where it is `npx.cmd`.
* Bad, because a file the team edited back to the pinned version's text counts as unedited and is replaced.

### Confirmation

The `init` spec's upgrade behaviours, cited by tests: an unedited file, a CRLF copy and an edited file; a pinned
version that cannot be run. Tests may stand in for `npx` with the pinned version's output in a fixture folder.

## Pros and Cons of the Options

### The texts of every released version's team files, in the package

* Good, because the upgrade needs no second download and works offline once the package is cached.
* Bad, because the CLI grows with every release that changes a team file, up to 14,937 bytes (3.6 KB gzipped) per
  release; 20 such releases would add about 300 KB to a 329 KB bundle.
* Bad, because every release must add its entry, checked before publishing.

### SHA-256 fingerprints of every released version's files, in the package

* Good, because the record is small and recognises unedited files from any release.
* Bad, because it has no old text, so an edited file could only be given the whole new text, not what changed.
* Bad, because the package still grows with every release.

### A manifest of hashes that `init` writes into the adopter's repository

* Good, because the project records exactly what it was given.
* Bad, because it adds a committed file that a team or an agent can edit, and 0.0.1 repositories have none.
* Bad, because it has no old text.

### Read the old text from the repository's git history

* Good, because nothing is downloaded or stored: the commit that last changed `.dd-dev/version` holds the files of
  that time.
* Bad, because that commit holds the team's text, not dd-dev's: a team that edits `AGENTS.md` before its first commit,
  or merges an upgrade's new text, leaves no copy of dd-dev's text, so the diff would mix in the team's own edits.
* Bad, because it needs git and enough history, which a shallow clone lacks, against ADR-init-00004's "no git".

## More Information

Session of 2026-12-01. Claude proposed fingerprints in the package, Spec Kit's manifest and generating the old files
again from a download, and recommended fingerprints; @pigfoot chose them. When choosing how to treat an edited file
(ADR-init-00006), @pigfoot asked what a second upgrade would do; Claude showed that fingerprints give no old text, and
@pigfoot chose to ship the texts in the package. This ADR was accepted with that option, then, before it was
committed, @pigfoot asked whether git could find the hashes, and said they did not like the package growing with every
release. Claude explained why git history holds the team's text rather than dd-dev's, measured the growth, and
proposed running the pinned version's `init` at upgrade time; @pigfoot chose it, and this ADR was rewritten in place
with the chosen option changed, before any commit. CRLF handling, choosing the `AGENTS.md` text with the smaller diff,
setting the links' tag to one value and the fallback when the pinned version cannot be run were proposed by Claude
when drafting.

## Revisit when

* Adopters often upgrade offline or from versions that can no longer be fetched.
* dd-dev ships as a standalone binary, which could not run an old version through `npx`.

## Revisions

* r1, 2026-12-01, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
