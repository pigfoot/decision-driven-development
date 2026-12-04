---
id: ADR-shared-00029
title: "Keep a generated ADR index at docs/adrs/index.md, committed and checked to equal the generator's output"
status: accepted
scope: shared
applies-to: ["docs/adrs/index.md", "src/index-gen.ts", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00023, ADR-shared-00028]
---

# ADR-shared-00029: Keep a generated ADR index at docs/adrs/index.md, committed and checked to equal the generator's output

## Context and Problem Statement

Agents and people find decisions through an index of all ADRs: ADR-shared-00023 relies on "`docs/adrs/` and its
index", ADR-shared-00001 on humans skimming the index, and ADR-shared-00024 on keeping internal details out of it.
No decision fixes whether the index exists, where it lives, how it is produced or how it is kept current. The
validator already generates it (`dd-dev index`) and fails when the committed file differs (DDV-IDX-001), and the
validator spec marks its layout `spec-level:`. Every adopter commits this file, so its path and the check on it
are a file layout the tool reads (ADR-shared-00024, criterion 2).

## Decision Drivers

* An agent or person can read every decision's ID, title, status and scope from one file, on GitHub and in an
  editor, without running a tool.
* The index never disagrees with the ADRs' front matter.
* Nobody maintains it by hand.
* Upgrading the toolkit must not leave adopters with a failing check they cannot fix in one step.

## Considered Options

* A generated `docs/adrs/index.md`, committed, and checked by the validator to equal the generator's output byte for byte
* No committed index; `dd-dev index` prints it on demand
* A hand-maintained index; the validator checks only that it lists every ADR with the right status
* A generated, committed index checked by comparing its rows (ID, title, status, scope, applies-to, superseded-by) instead of its bytes

## Decision Outcome

Chosen option: "A generated `docs/adrs/index.md`, committed, and checked by the validator to equal the generator's
output byte for byte", because it gives one readable file that cannot drift from the ADRs and costs one command to
update.

* The path is `docs/adrs/index.md`. Its content comes only from the ADRs' front matter and file paths;
  `dd-dev index --write` writes it (ADR-shared-00028).
* The file states that it is generated and names the command that regenerates it.
* A PR that adds an ADR or changes ADR front matter also regenerates the index. Two PRs that both add ADRs conflict
  on this file; the second rebases and regenerates.
* The layout (sections, columns, ordering, the generated note) belongs to the generator and the validator spec. A
  layout change is not a breaking change of the package, but its release notes must tell adopters to run
  `dd-dev index --write`, and DDV-IDX-001's hint names that command.

### Consequences

* Good, because the index is readable without the toolkit and always matches the front matter.
* Good, because the conflict on the index is where two PRs taking the same ADR number meet, so duplicate IDs surface
  before merge.
* Bad, because every ADR PR touches one shared file, and concurrent ADR PRs conflict on it.
* Bad, because a layout change in a new release fails DDV-IDX-001 in every adopting repository until they
  regenerate.

### Confirmation

DDV-IDX-001 fails when `docs/adrs/index.md` differs from the generator's output (validator spec, acceptance item 4).

## Pros and Cons of the Options

### No committed index; `dd-dev index` prints it on demand

* Good, because ADR PRs never conflict on a shared file.
* Bad, because the index cannot be read on GitHub or by an agent that does not run the tool, which defeats
  ADR-shared-00023's "an agent finds every decision through `docs/adrs/` and its index".

### A hand-maintained index; the validator checks only that it lists every ADR with the right status

* Good, because authors can group and annotate decisions freely.
* Bad, because someone has to maintain it, and titles, scopes and globs can still drift where the check does not
  look.

### A generated, committed index checked by comparing its rows (ID, title, status, scope, applies-to, superseded-by) instead of its bytes

* Good, because a layout change in a new release does not fail the check in adopters' repositories.
* Bad, because the validator needs a parser for its own table format, and hand edits to the layout pass unnoticed,
  so the file is no longer purely generated.

## More Information

Proposed by Claude on 2026-11-29 after a review of the validator spec found that no ADR decides the index and that
the spec marked its layout `spec-level:` (an EGM review of the validator spec on 2026-11-29, not kept in the repository; finding R2; Stage 5
finding Z-6). A format version in the generated note, suggested in the review so that a layout change could give a
specific hint, was not adopted while the package is unpublished; it can be added later without changing this
decision.

## Revisit when

Adopters report frequent conflicts on the index, or a layout change in a release breaks many adopting repositories.

## Revisions

* r1, 2026-11-29, initial (proposed by Claude). Accepted by @pigfoot on 2026-11-29.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
