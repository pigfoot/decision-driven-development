---
id: ADR-init-00007
title: "Never write under docs/adrs/ in an upgrade, nor replace an AGENTS.md that cites the process ADRs; say when they changed"
status: accepted
scope: init
applies-to: ["src/**", "test/**", "docs/specs/init/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00001, ADR-init-00004, ADR-init-00005, ADR-init-00006, ADR-shared-00004, ADR-shared-00005]
---

# ADR-init-00007: Never write under docs/adrs/ in an upgrade, nor replace an AGENTS.md that cites the process ADRs; say when they changed

## Context and Problem Statement

`dd-dev init --process-adrs` writes dd-dev's thirteen process rules as proposed ADRs in `docs/adrs/`, with an index
(ADR-init-00001). The team then accepts, rejects or revises each one, and from then on they are its decisions. A
decision changes only in its own ADR, by a revision or a new ADR that supersedes it (ADR-shared-00004 and
ADR-shared-00005 here; in the adopter's repository the process ADR files
`shared-00007-revise-in-place-supersede-on-new-option.md` and `shared-00008-decision-changes-only-in-its-own-adr.md`).
The `AGENTS.md` that `--process-adrs` writes states each rule and cites these ADRs by ID. A later dd-dev version may
reword a process rule or add one; `dd-dev upgrade` (ADR-init-00004) has to decide whether to carry that into
`docs/adrs/` and into that `AGENTS.md`.

## Decision Drivers

* The decision record changes only through the team's own revisions, never by a tool.
* `AGENTS.md` never states a rule, or cites an ADR, that the team's `docs/adrs/` does not hold.
* No new ADR can take an ID the team already uses.
* The team still learns that dd-dev's reasons changed.

## Considered Options

* Write nothing under `docs/adrs/`, count an `AGENTS.md` written with `--process-adrs` as edited, and report changed process ADRs with a link
* Write nothing under `docs/adrs/`, but replace an unedited `AGENTS.md` written with `--process-adrs` like other team files
* Treat the process ADRs like other team files, and add new rules as proposed ADRs

## Decision Outcome

Chosen option: "Write nothing under `docs/adrs/`, count an `AGENTS.md` written with `--process-adrs` as edited, and
report changed process ADRs with a link", because an ADR is the team's record of a decision, only the team's
revision process may change it, and the `AGENTS.md` that cites those ADRs must change with them, not with dd-dev.

* `dd-dev upgrade` never creates, changes or deletes a file under `docs/adrs/`, the index included.
* An `AGENTS.md` whose text is, or was derived from, the one `--process-adrs` writes counts as edited, even when it
  equals a released text: it is never replaced, and gets the new text and dd-dev's changes beside it
  (ADR-init-00006). It is recognised as the text whose diff is smaller (ADR-init-00005).
* When the repository has the process ADRs that `--process-adrs` writes, and their texts differ between the pinned
  and the running version (compared through the pinned version's output, ADR-init-00005), the output says so and links to dd-dev's process ADRs at the
  running version's tag. A new rule also reaches the team through `AGENTS.md`'s diff (ADR-init-00006).
* The team decides whether to revise its ADRs, through its own workflow.

### Consequences

* Good, because the decision record has one author, the team.
* Good, because no ID collision is possible.
* Bad, because a reworded process ADR stays in its old wording until the team revises it.

### Confirmation

The `init` spec's upgrade behaviours, cited by tests: an upgrade of a repository with process ADRs leaves
`docs/adrs/` byte for byte the same, and reports changed process ADRs.

## Pros and Cons of the Options

### Write nothing under `docs/adrs/`, but replace an unedited `AGENTS.md` written with `--process-adrs` like other team files

* Good, because a team that never touched its `AGENTS.md` gets new rule wording with no merge.
* Bad, because a new rule in the replaced text cites an ADR the upgrade never writes: the validator reports the
  missing ID (DDV-REF-001), or the ID names one of the team's own ADRs.
* Bad, because a reworded rule no longer matches the ADR the team accepted.

### Treat the process ADRs like other team files, and add new rules as proposed ADRs

Unedited ones would be replaced, and edited ones kept with the new text beside them (ADR-init-00006).

* Good, because unedited proposed ADRs would follow dd-dev's wording automatically.
* Bad, because a tool would then change the decision record, against the rules those ADRs state.
* Bad, because a new process ADR could take an ID the team already used for its own `shared` decision.

## More Information

Session of 2026-12-01. Claude proposed writing nothing under `docs/adrs/` or treating the process ADRs like other
team files, and recommended writing nothing; @pigfoot chose it. A fresh-context review then found that replacing an
unedited `AGENTS.md` written with `--process-adrs` would cite ADRs the upgrade never writes; Claude proposed counting it
as edited, and @pigfoot chose that. Reporting only when the texts changed, with a link to the running version's tag,
was proposed by Claude when drafting.

## Revisit when

* Teams ask for their unedited process ADRs to follow dd-dev's wording.

## Revisions

* r1, 2026-12-01, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
