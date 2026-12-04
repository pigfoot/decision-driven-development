---
id: ADR-init-00012
title: "In an upgrade, replace the pull request template only when unedited, and otherwise leave it with a note"
status: accepted
scope: init
applies-to: ["src/init/**", "test/**", "docs/specs/init/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00005, ADR-init-00006, ADR-init-00008, ADR-init-00009]
---

# ADR-init-00012: In an upgrade, replace the pull request template only when unedited, and otherwise leave it with a note

## Context and Problem Statement

`init` writes `.github/pull_request_template.md` unless the repository already has a pull request template, and the
file belongs to the team (ADR-init-00009). `dd-dev upgrade` learns what the pinned version wrote by running its `init`
in an empty folder (ADR-init-00005), so that output always holds the template, whether or not `init` wrote it in the
repository. For a team file, an upgrade replaces an unedited one, keeps an edited one with the new text and a diff
beside it (ADR-init-00006), and leaves a deleted one deleted (ADR-init-00008).

For the pull request template these rules misjudge two cases. A team's own template at the same path, which `init`
skipped, looks like an edited copy of dd-dev's, so every upgrade would put `.dd-dev-new` and `.dd-dev-diff` beside it.
A team's own template elsewhere, such as `docs/`, leaves `.github/pull_request_template.md` absent, which looks like a
file the team deleted. A copy of dd-dev's template that the team rewrote is in practice the team's own too. Only an
unedited copy, whose text equals the pinned version's, is certainly dd-dev's.

## Decision Drivers

* A team's own template, or one it rewrote, is never treated as dd-dev's and never gets files beside it.
* An unedited copy follows dd-dev's new template.
* No state beyond the repository's files (ADR-init-00005 keeps no history).
* The output says what happened and why.

## Considered Options

* Replace only an unedited copy; otherwise keep the file and say so, with nothing beside it
* A marker line in dd-dev's template; an upgrade applies the team-file rules only to a file that carries it
* `init` writes the template; an upgrade never touches it
* Record in `.dd-dev/` which files `init` wrote

## Decision Outcome

Chosen option: "Replace only an unedited copy; otherwise keep the file and say so, with nothing beside it", because
text equal to the pinned version's is the only certain sign that a template is still dd-dev's, and every other case
is the team's to keep.

In the cases below, "the template" is `.github/pull_request_template.md`, "the repository has a template elsewhere"
is any other template GitHub reads (ADR-init-00009, names compared without case), and "the pinned version ships it"
means the pinned version's `init` output holds the template, whether or not `init` wrote it in this repository. The
output lines use the upgrade's verbs; with `--dry-run` they take `would` and the base form, as the other lines do.

* **Unedited:** the template equals the pinned version's (with CRLF read as LF, as ADR-init-00005 compares): replaced
  with the running version's text, `updated <path>`, or `unchanged <path>` when it already holds those bytes.
* **Edited, or the team's own:** the template differs from the pinned version's, or the pinned version does not ship
  it and it differs from the running version's: kept, with no `.dd-dev-new` or `.dd-dev-diff` beside it, as
  `kept <path> (edited or the team's own)`. When the pinned and the running version's templates differ, the line adds
  `; dd-dev's template: <URL>`, the running version's template at its release tag, as the upgrade links to the process
  ADRs. This is an exception to ADR-init-00006.
* **Not a regular file:** a folder or a symbolic link at the path: left alone, `skipped <path> (not a regular file)`.
* **Absent, with a template elsewhere:** nothing is written, `skipped <path> (the team's template: <found path>)`.
  This check comes before the two below.
* **Absent, no template anywhere, and the pinned version ships it:** taken as deleted by the team; it stays deleted,
  `skipped <path> (deleted by the team)` (ADR-init-00008).
* **Absent, no template anywhere, and the pinned version does not ship it:** created, `created <path>`.
* **The pinned version cannot be run** (ADR-init-00005's fallback): present, `unchanged` when it equals the running
  version's text and otherwise kept as edited or the team's own, with nothing beside it; absent, the check for a
  template elsewhere first, then `skipped <path> (absent)`.

ADR-init-00006 and ADR-init-00008 name this ADR as their exception for the template.

### Consequences

* Good, because no team template is mistaken for dd-dev's, however it was edited, with or without any marker.
* Good, because an unedited copy keeps up with dd-dev's template.
* Good, because no state file or marker is added.
* Bad, because a team that edited dd-dev's template gets no diff of dd-dev's changes; it compares with the guide by
  hand.
* Bad, because one team file is handled differently from the others, which the output and the guide must explain.
* Bad, because a repository whose `init` skipped the template, and whose team later removed its own, is told the
  template was deleted by the team, since the pinned version ships it; nothing is written, so only the line misleads.

### Confirmation

The init spec states each case with a behaviour of `dd-dev upgrade`; the tests cite them, with a stand-in `npx` as the
other upgrade tests use.

## Pros and Cons of the Options

### A marker line in dd-dev's template; an upgrade applies the team-file rules only to a file that carries it

* Good, because a team's own template at the same path, without the marker, is left alone.
* Bad, because a team that rewrites dd-dev's template but keeps the marker line, or starts its own from a copy of it,
  gets `.dd-dev-new` and `.dd-dev-diff` beside it on every upgrade that changes the template.
* Bad, because the template carries a line whose only purpose is the tool's bookkeeping.

### `init` writes the template; an upgrade never touches it

* Good, because no case can be misjudged, and nothing is added.
* Bad, because an unedited copy never gets dd-dev's improvements.

### Record in `.dd-dev/` which files `init` wrote

* Good, because a team's template that existed before `init` is known for certain, and a template `init` skipped is
  never reported as deleted by the team.
* Bad, because a copy of dd-dev's template that the team rewrote is still recorded as dd-dev's; with ADR-init-00006's
  rule it gets files beside it as with the marker, and with the chosen rule the record adds nothing but the line above.
* Bad, because it adds a state file that every version must keep, which ADR-init-00005 avoided.

## More Information

Session of 2026-12-02. A fresh-context review of ADR-init-00009 found that an upgrade would take a team's own template
for an edited copy of dd-dev's. Claude proposed a marker line, `init` writing only, or a record in `.dd-dev/`, and
recommended the marker; @pigfoot rejected it, because a team that edits the template but keeps the marker line would
still be misjudged. Claude then proposed replacing only an unedited copy and keeping every other file with a note;
@pigfoot chose it. A further fresh-context review asked for the exact output lines, the fallback when the pinned
version cannot be run, a pinned version that does not ship the template, a path that is not a regular file, and
revisions of ADR-init-00006 and -00008; these were drafted by Claude.

## Revisit when

* Teams that edited the template ask for dd-dev's changes as a diff.
* GitHub lets a repository hold more than one default template.

## Revisions

* r1, 2026-12-02, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-02.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
