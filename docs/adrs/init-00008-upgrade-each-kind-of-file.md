---
id: ADR-init-00008
title: "In an upgrade, managed files follow the new version, recreated when deleted; team files are replaced only when unedited and never recreated"
status: accepted
scope: init
applies-to: ["src/**", "test/**", "docs/specs/init/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-init-00002, ADR-init-00003, ADR-init-00004, ADR-init-00005, ADR-init-00006, ADR-init-00007, ADR-init-00012, ADR-shared-00047]
---

# ADR-init-00008: In an upgrade, managed files follow the new version, recreated when deleted; team files are replaced only when unedited and never recreated

## Context and Problem Statement

`dd-dev upgrade` (ADR-init-00004) changes the files `init` wrote. They are of two kinds. Files dd-dev manages, which
an upgrade replaces: both copies of each skill (ADR-init-00003) and `.dd-dev/version` (ADR-shared-00047). The team's
files, which an upgrade never overwrites once edited (ADR-init-00002): `AGENTS.md`, the templates and
`.dd-dev/.gitignore`; and, under `docs/adrs/`, the process ADRs and the index, which ADR-init-00007 keeps out of any
upgrade. Between two versions a file can be changed, added or retired, and a team can delete a file `init` wrote, such
as `.claude/skills/` in a team that uses only Codex.

## Decision Drivers

* Every harness the toolkit supports finds the skills right after a clone (ADR-init-00003).
* The team's text is never lost (ADR-init-00002).
* What the upgrade did shows in the pull request.
* The same rule for every file of a kind, with no case-by-case prompts.

## Considered Options

* Managed files follow the new version and are recreated when deleted; team files are replaced only when unedited and never recreated
* The same, but managed files the team deleted stay deleted
* Replace every file the new version ships, edited or not, and let the pull request's diff show what was lost

## Decision Outcome

Chosen option: "Managed files follow the new version and are recreated when deleted; team files are replaced only
when unedited and never recreated", because it keeps ADR-init-00003's promise that every harness finds the skills,
and never loses or revives the team's own files.

* **Managed files.** Each one the new version ships is written with the new text, whether it was edited, unchanged or
  deleted. Each one the pinned version wrote and the new version no longer ships is deleted. `.dd-dev/version` is set
  to the running version.
* **Team files.** One the new version ships:
  * unedited (ADR-init-00005): replaced with the new text;
  * edited: kept, with the new text and dd-dev's changes beside it (ADR-init-00006);
  * absent, and written by the pinned version: the team deleted it; it stays deleted;
  * absent, and new in this version: created.

  A team file the new version no longer ships is left as it is. The pull request template follows its own rule
  instead (ADR-init-00012).
* **`docs/adrs/`.** Never written (ADR-init-00007).
* **Output.** Each file's line says which of these happened.

### Consequences

* Good, because a clone works in every harness after any upgrade.
* Good, because the team's files are never overwritten once edited, and never brought back once deleted.
* Bad, because a team that deleted one harness's skill folder sees it come back at every upgrade, until a setting to
  choose the harnesses exists (a later config key).
* Bad, because deleting retired managed files needs the pinned version's file list, which comes from running it
  (ADR-init-00005); when it cannot be run, nothing is deleted.

### Confirmation

The `init` spec's upgrade behaviours, cited by tests: an edited skill replaced, a deleted skill recreated, a retired
managed file deleted, an unedited team file replaced, a deleted team file left deleted, a new team file created.

## Pros and Cons of the Options

### The same, but managed files the team deleted stay deleted

* Good, because a team that removed a harness's folder is not asked to remove it again.
* Bad, because it changes ADR-init-00003's rule that an upgrade replaces both copies, a substantive revision of that
  ADR, and a copy deleted by accident leaves the two folders apart.

### Replace every file the new version ships, edited or not, and let the pull request's diff show what was lost

* Good, because it is the simplest rule, close to what OpenSpec does with its skills.
* Bad, because the team's edits to `AGENTS.md` and the templates would be overwritten at every upgrade.

## More Information

Session of 2026-12-01. A fresh-context review of the first drafts asked for the per-file rules, first written inside
ADR-init-00004, to be their own decision. Claude first recommended leaving deleted managed files deleted, and
@pigfoot chose it; when Claude then said this needed ADR-init-00003 revised, @pigfoot asked whether recreating them was
better; Claude agreed that recreating keeps ADR-init-00003 as it is and leaves the single-harness case to a later
config key, and @pigfoot chose recreating. Deleting retired managed files, leaving retired team files, and never
recreating a deleted team file were proposed by Claude when drafting.

## Revisit when

* A setting lets a team choose its harnesses.
* Teams often delete managed files.

## Revisions

* r1, 2026-12-01, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r2, 2026-12-02, substantive: the pull request template follows ADR-init-00012 instead of the team-file rules.
  Proposed by Claude; accepted by @pigfoot on 2026-12-02.
* r3, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
