---
id: ADR-init-00006
title: "Keep an edited team file and write the new text and dd-dev's changes beside it, as .dd-dev-new and .dd-dev-diff"
status: accepted
scope: init
applies-to: ["src/**", "test/**", "docs/specs/init/**", "docs/guide/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-init-00001, ADR-init-00002, ADR-init-00004, ADR-init-00005, ADR-init-00007, ADR-init-00008, ADR-init-00012, ADR-shared-00047]
---

# ADR-init-00006: Keep an edited team file and write the new text and dd-dev's changes beside it, as .dd-dev-new and .dd-dev-diff

## Context and Problem Statement

`dd-dev upgrade` (ADR-init-00004) never overwrites a team file the team has edited (ADR-init-00002,
ADR-init-00008), and tells an edited file from an unedited one by the pinned version's own output (ADR-init-00005).
`AGENTS.md` is nearly always edited, since it is where the team adds its own rules, so how an edited file gets a new
version's changes decides whether a new rule ever reaches it. `AGENTS.md` belongs to the team: dd-dev replaces it only
while it is exactly as a release wrote it (ADR-shared-00047, ADR-init-00001).

Spec Kit stops the upgrade when a managed file was edited, unless `--force` overwrites it
([Spec Kit CLI reference](https://github.github.com/spec-kit/integrations/cli.html)). OpenSpec overwrites edited
skills with a notice; its older versions kept a block of `AGENTS.md` between `<!-- OPENSPEC:START -->` markers, which
OpenSpec 2.x no longer writes and removes ([prior-art spike](../spikes/2026-11-28-prior-art.md)).

## Decision Drivers

* The team's text is never lost or changed.
* The team sees what dd-dev changed, not only the result, also at the second and later upgrades.
* The upgrade never stops on an edited file, since `AGENTS.md` almost always is one.
* `AGENTS.md` stays the team's file; a team that rejected a process rule keeps its own wording.
* The work left to do shows in the pull request.

## Considered Options

* Keep the file; write the new text as `<file>.dd-dev-new` and dd-dev's changes as `<file>.dd-dev-diff` beside it
* Keep the file; write only the new text beside it
* Keep the file and report it, writing nothing
* Stop the upgrade unless `--force` overwrites edited files
* A block in `AGENTS.md`, between markers, that dd-dev manages and replaces

## Decision Outcome

Chosen option: "Keep the file; write the new text as `<file>.dd-dev-new` and dd-dev's changes as `<file>.dd-dev-diff`
beside it", because the team's file is untouched, the next step is in the pull request, and the diff shows exactly
what dd-dev changed, however many upgrades have passed.

* **When.** For an edited team file whose new text differs from the old text (ADR-init-00005), and for an
  `AGENTS.md` written with `--process-adrs`, which counts as edited (ADR-init-00007). When dd-dev did not change the
  file between the two versions, the file is kept and nothing is written beside it. The pull request template is
  the exception: an edited one is kept with nothing beside it (ADR-init-00012).
* **The two files.** `<file>.dd-dev-new` holds the running version's full text. `<file>.dd-dev-diff` is a unified
  diff from the old version's text to the new one, labelled with both versions; it is not written when the pinned
  version could not be run (ADR-init-00005). Every upgrade first deletes the
  `.dd-dev-new` and `.dd-dev-diff` files beside the team files, then writes the ones it needs, so none is left from an
  earlier version. dd-dev never reads them.
* **Output.** The file's line says it was kept because it is edited, and names the two files.
* **What the team does.** It applies the changes it wants to its file and deletes both files before merging; the
  guide says so. Their names do not end in `.md`, so no validator rule reads them as documents. While the pull
  request is open, `AGENTS.md.dd-dev-new` and `AGENTS.md.dd-dev-diff` sit at the repository root, where the process
  rule on documents (`shared-00013-documents-under-docs.md` in the adopter's `docs/adrs/`) allows only `AGENTS.md`,
  `README.md` and `LICENSE`; they are temporary and removed before the merge.

### Consequences

* Good, because an edited team file never changes without the team.
* Good, because a later upgrade gives only that upgrade's changes, against the version recorded in `.dd-dev/version`.
* Good, because the pull request shows the files left to merge.
* Bad, because merging is manual, and leftover files can be committed by mistake.
* Bad, because a change the team skips without merging is not offered again by a later upgrade, which compares with
  the new pinned version.
* Bad, because producing a unified diff needs code or a dependency; which one is a choice for the spec.

### Confirmation

The `init` spec's upgrade behaviours, cited by tests: an edited file kept with both files written; an edited file
that dd-dev did not change kept with nothing written; the diff's content for a known change.

## Pros and Cons of the Options

### Keep the file; write only the new text beside it

* Good, because no diff is produced.
* Bad, because from the second upgrade on, the team must find dd-dev's changes inside a whole file that also differs
  by the team's own edits.

### Keep the file and report it, writing nothing

* Good, because nothing extra appears in the repository.
* Bad, because the team must look up the new text elsewhere.

### Stop the upgrade unless `--force` overwrites edited files

* Good, because nothing changes without a decision.
* Bad, because `AGENTS.md` is almost always edited, so every upgrade stops, and `--force` then deletes the team's
  rules.

### A block in `AGENTS.md`, between markers, that dd-dev manages and replaces

* Good, because new rules reach `AGENTS.md` with no manual merge.
* Bad, because an edit the team makes inside the block, such as rewording a process rule it rejected, is undone by
  the next upgrade.
* Bad, because it reverses ADR-shared-00047's and ADR-init-00001's premise that dd-dev never writes into `AGENTS.md`,
  and 0.0.1 repositories have no markers.

## More Information

Session of 2026-12-01. Claude proposed keeping the file with the new text beside it, reporting only, and stopping
with `--force`, and recommended the first. @pigfoot asked what a second upgrade would do; Claude showed that a whole
new text hides dd-dev's changes and proposed adding a diff, which needs the old texts (ADR-init-00005); @pigfoot chose
it. Claude then asked about a managed block in `AGENTS.md`; @pigfoot chose not to have one. The file names, skipping
the files when dd-dev did not change the text, and deleting earlier ones at each upgrade were proposed by Claude when
drafting, the last after a fresh-context review.

## Revisit when

* Teams often commit the files by mistake, or ask for a merge rather than a diff.
* Harnesses start reading files beside `AGENTS.md`.

## Revisions

* r1, 2026-12-01, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r2, 2026-12-02, substantive: the pull request template is an exception, decided in ADR-init-00012. Proposed by
  Claude; accepted by @pigfoot on 2026-12-02.
* r3, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
