---
id: ADR-shared-00014
title: "Keep the choice, its reasons and its commitments in the ADR, and the complete definition in the spec"
status: proposed
scope: shared
applies-to: ["docs/adrs/**", "docs/specs/**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00014: Keep the choice, its reasons and its commitments in the ADR, and the complete definition in the spec

## Context and Problem Statement

An ADR that decides an interface or a format can also write it down in full: every flag, field and pattern. The ADR must
then be revised each time such a detail changes, although nobody decides anything again, and a definition that stands in
both an ADR and a spec can differ between them. An ADR that says too little hides what a later change must not break. How
much of the chosen thing belongs in the ADR?

## Decision Drivers

* An ADR changes only when its decision changes.
* A reader of an ADR can tell which later changes would break the decision.
* The current, complete definition of an interface or format can be read in one place.

## Considered Options

* The ADR holds the choice, its reasons and its commitments; the spec holds the complete definition
* The complete definition in the ADR that decides it, cited by the spec
* Interfaces and formats decided in specs, without an ADR
* No rule: the author and the reviewer decide each time

## Decision Outcome

Chosen option: "The ADR holds the choice, its reasons and its commitments; the spec holds the complete definition",
because an ADR then changes only with its decision, while a reader still sees what a later change must not break.

* An ADR's *commitments* are what tells the chosen option apart from the others, and what the ADR promises about later
  changes, such as "IDs are never reused". An exact name or value is a commitment when it is part of either.
* The test for each rule or value: would changing it mean deciding this again, by picking another option or dropping a
  promise? If so, it is a commitment. If the option and every promise still hold after the change, it belongs in the spec,
  even when the change would break users. When it is unclear, a person decides.
* The spec holds the complete current definition, the commitments included, and cites the ADR for them. Where the spec and
  a commitment differ, the ADR wins; a commitment changes first in its ADR.
* For a list that grows, the ADR says how it may change and the spec holds its members.
* A Confirmation says what `dd-dev validate` checks and names no rule ID: dd-dev keeps that list, and an upgrade may
  change it.
* An ADR may show part of a definition, marked as an example. It does so when the spec is still to be written, and the spec
  then completes it. A detail that no spec will hold stays in the ADR.
* A choice that needs an ADR still gets one, a compatible addition such as a new flag included.
* Existing ADRs are not rewritten for this. When one is next revised, detail may move out once the spec holds it in
  full, and its Revisions line says what moved.

### Consequences

* Good, because adding a field or a flag does not revise an ADR that did not decide it.
* Good, because a reader of an ADR sees its commitments without sorting them from the details.
* Bad, because telling a commitment from a detail needs judgement, and a commitment wrongly left to the spec can be changed
  without the ADR.
* Bad, because a reader who wants the full interface must open the spec as well.

### Confirmation

Not checked by `dd-dev validate`; a review checks the detail a change adds to an ADR, and that no commitment stands only
in a spec.

## Pros and Cons of the Options

### The complete definition in the ADR that decides it, cited by the spec

* Good, because one document has both the reasons and the full definition.
* Bad, because each compatible addition revises an accepted ADR.
* Bad, because when several ADRs extend one interface, none of them holds all of it.

### Interfaces and formats decided in specs, without an ADR

* Good, because an interface has one document and one place to change.
* Bad, because the rejected options and their reasons are lost for the choices that others depend on most.

### No rule: the author and the reviewer decide each time

* Good, because nothing is added to learn.
* Bad, because an agent that drafts an ADR has nothing to apply, and ADRs differ in how much they hold.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* A review finds a commitment that was changed through a spec alone.
* Agents or reviewers often disagree on what is a commitment.

## Revisions

* r1, initial. Proposed by dd-dev.
