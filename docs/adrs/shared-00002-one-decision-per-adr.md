---
id: ADR-shared-00002
title: "Keep one decision per ADR"
status: accepted
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00004]
---

# ADR-shared-00002: Keep one decision per ADR

## Context and Problem Statement

ADRs that bundle many decisions make every edit ambiguous: a change to one decision looks like a change to all of them, and a machine cannot tell a refinement from a replacement.

## Decision Drivers

* A machine must tell a revision from a supersede.
* Impact lists and reviews should target one decision.
* Agents should load only the decision relevant to a diff.

## Considered Options

* One decision per ADR
* Several numbered decisions per ADR
* Clause-level references (`ADR-x#D3`)

## Decision Outcome

Chosen option: "One decision per ADR", because a change to the single `Chosen option:` line then means the decision was replaced, which makes the revision-or-supersede rule (ADR-shared-00004) machine-checkable.

Existing repositories often bundle many numbered decisions per ADR. How a phase 2 importer handles them (keep as legacy and cite as `ADR-x decision N`, or split) is not decided.

### Consequences

* Good, because impact lists and reviews work per decision, not per bundle.
* Bad, because more files; related decisions need links between them.

### Confirmation

Validator rules DDV-ADR-006 (one `Chosen option:` line) and DDV-ADR-011 (a warning on numbered decisions in Decision
Outcome).

## Pros and Cons of the Options

### Several numbered decisions per ADR

* Good, because one file per topic is easy to browse.
* Bad, because an edit to one decision looks like a change to all of them, and one `Chosen option:` line cannot describe several decisions.
* Bad, because bundled decisions are a common source of stale rules: a change to one is easily missed in the others.

### Clause-level references (`ADR-x#D3`)

* Good, because precise citations without splitting files.
* Bad, because authors must keep clause discipline and the validator must track clause IDs; a change to one clause can alter another's meaning (first review round).

## More Information

Proposed by Claude and confirmed by the author (2026-11-28). Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

Edited at @pigfoot's request (2026-11-30), before the first release: a description of another project replaced with
general ones.

## Revisit when

Authors split decisions so finely that readers cannot follow a topic, or clause-level references prove cheaper.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
