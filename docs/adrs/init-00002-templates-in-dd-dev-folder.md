---
id: ADR-init-00002
title: "Keep the ADR and spec templates in .dd-dev/templates/"
status: accepted
scope: init
applies-to: ["docs/specs/**", "src/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-init-00003, ADR-init-00005, ADR-shared-00042, ADR-shared-00047]
---

# ADR-init-00002: Keep the ADR and spec templates in .dd-dev/templates/

## Context and Problem Statement

`init` gives an adopter a template for a new ADR and one for a new spec (concept brief, "What `init` creates"): the
front matter dd-dev expects (ADR-shared-00001, -00021) and the section headings. The templates cannot live where the
documents live: a Markdown file in `docs/adrs/` without an ADR file name is reported by DDV-ADR-003, and
`docs/specs/<capability>/spec.md` is read as a real spec. Under `docs/` the validator also reads every Markdown file
for ADR and behaviour mentions (DDV-REF-001, DDV-BHV-007), so placeholders there must never look like IDs.

ADR-shared-00042 names `.dd-dev/` as dd-dev's tool folder for its config, and leaves other files to join it by their
own decisions; this is the first such decision. The skills, which also point to the templates, are decided in
ADR-init-00003.

## Decision Drivers

* The validator never reads a template as a document.
* An agent and a person can find the templates from `AGENTS.md`.
* One copy, which the skills can point to later instead of holding their own.
* Not at the repository root (concept brief).

## Considered Options

* `.dd-dev/templates/adr.md` and `.dd-dev/templates/spec.md`
* `docs/templates/`
* No template files
* Inside the skills, such as `.agents/skills/ddd-decide/`

## Decision Outcome

Chosen option: "`.dd-dev/templates/adr.md` and `.dd-dev/templates/spec.md`", because the validator reads nothing
there, the folder is already dd-dev's, and one copy can serve `AGENTS.md` now and the skills later.

* **Files.** `.dd-dev/templates/adr.md` and `.dd-dev/templates/spec.md`, written by `init` from the copies shipped
  in the dd-dev package. `init` never overwrites them; the team may edit them.
* **Content.** The front matter dd-dev requires, with placeholders, and every required section heading in order.
  Placeholders use angle brackets (`<scope>`, `<NNNNN>`), so they never match the ADR or behaviour ID patterns.
* **Not read by the validator.** No rule reads `.dd-dev/templates/`; a template that drifts from what the validator
  requires is caught only when a document copied from it fails.
* **Referenced.** `AGENTS.md` names both files; the skills, when written, point to them.
* **The team's files.** The templates, like `AGENTS.md` and the proposed ADRs, belong to the team once written: an
  upgrade never overwrites one the team has edited. Files that dd-dev manages, the skills (ADR-init-00003) and
  `.dd-dev/version` (ADR-shared-00047), are replaced by an upgrade instead.
* **Same output per version.** What `init` writes depends only on the dd-dev version and its options, with no date,
  random value or machine detail, so that `dd-dev upgrade` can tell an unedited file from an edited one by comparing
  it with what the pinned version's `init` writes when run again (ADR-init-00005).

### Consequences

* Good, because no rule fires on a template, whatever its placeholders say.
* Good, because the skills will not need their own copies.
* Good, because a team can adapt its templates without touching dd-dev's checks.
* Bad, because a hidden folder is less visible to people than `docs/`; `AGENTS.md` has to point to it.
* Bad, because a `CODEOWNERS` line for the whole `.dd-dev/` folder also covers the templates; the generated block
  should name `.dd-dev/config.yaml` alone.
* Bad, because an edited template can drift from the validator's rules, and until an upgrade command exists a dd-dev
  upgrade does not update any written file.

### Confirmation

The `init` spec states that both files are written, never overwritten, and that `dd-dev validate` reports nothing
right after `init`; a test fills each template's placeholders and checks that the result passes the validator.

## Pros and Cons of the Options

### `docs/templates/`

* Good, because it sits with the documents people read.
* Bad, because the validator reads Markdown under `docs/`, so the templates' text is checked for mentions, and a
  placeholder that looks like an ID is an error.

### No template files

* Good, because there are fewer files, and frontier models know MADR.
* Bad, because dd-dev's own front matter (`scope`, `applies-to`, `revision`, `superseded-by`) has no example in the
  repository, so first drafts fail the validator until the agent learns it.

### Inside the skills, such as `.agents/skills/ddd-decide/`

* Good, because the agent sees the template while following the step.
* Bad, because a skill is replaced on upgrade (ADR-init-00003), so a team's edit to its template would be lost.
* Bad, because the ADR template is needed by more than one skill, which would mean copies.

## More Information

Session of 2026-11-30. Claude proposed four places and recommended `.dd-dev/templates/`; @pigfoot chose it.
@pigfoot asked how adopters upgrade. Claude proposed a later upgrade command, in its own ADR, that compares written
files with fingerprints of every released version, as OpenSpec does, but writes a new copy beside an edited file
instead of overwriting it; for now, the same output per version keeps that possible. @pigfoot agreed.

It was first drafted with scope `shared` and renamed into the `init` scope at @pigfoot's request on 2026-11-30, before
the file was committed. The split between the team's files and the files dd-dev manages was stated after the Goldfish
review, as a pre-release edit that @pigfoot approved.

Revision 2 (clarifying, 2026-12-01): ADR-init-00005 chose to run the pinned version's `init` again at upgrade time
rather than compare with fingerprints, so that an upgrade can show an edited file what changed; Claude proposed
updating the reason here, and @pigfoot chose a clarifying revision. The rule, the same output per version, is
unchanged; it now also makes that re-run exact.

## Revisit when

* The upgrade command is decided (its own ADR): the team's unedited files replaced and edited ones never overwritten;
  managed files replaced.
* The skills need templates of their own that differ from these.
* Teams often edit the templates and lose dd-dev's later changes.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-01, clarifying: the reason for the same output per version names ADR-init-00005's re-run of the pinned
  version instead of fingerprints. Decided by @pigfoot.
* r3, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
