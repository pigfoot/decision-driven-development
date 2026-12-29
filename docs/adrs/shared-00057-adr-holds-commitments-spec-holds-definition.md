---
id: ADR-shared-00057
title: "Keep the choice, its reasons and its commitments in the ADR, and the complete definition in the spec"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "docs/specs/**", "src/init/**", "docs/guide/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
follows-from: [ADR-shared-00023]
depends-on: [ADR-shared-00004, ADR-shared-00005, ADR-shared-00006, ADR-shared-00007, ADR-shared-00023, ADR-shared-00024]
---

# ADR-shared-00057: Keep the choice, its reasons and its commitments in the ADR, and the complete definition in the spec

## Context and Problem Statement

ADR-shared-00023 keeps decisions in ADRs and behaviour in specs, and ADR-shared-00024 says when a choice needs an ADR.
Neither says how much of the chosen thing the ADR writes down. When a choice does need an ADR, its author often adds the
complete definition too, and the ADR must then be revised when only that detail changes.

This repository shows it. Its 77 ADRs have 84 revisions after r1; 62 of them only added `depends-on` in one migration.
Of the other 22:

* 8 followed validator rule IDs that were replaced or newly built; 2 of these also reworded the gate, and some would
  have been needed anyway, to record that a check was built;
* 2 added a key to the list of front matter keys in ADR-shared-00001, although each key has an ADR of its own.

Some definitions also exist twice: the pattern that finds a behaviour ID is in ADR-shared-00034 and in the validator
spec, and so are the test file names of ADR-shared-00041. No difference between the copies was found, but nothing checks
that they stay equal.

How much of a definition belongs in the ADR that decides it?

## Decision Drivers

* An ADR changes only when its decision changes.
* A reader of an ADR can tell which later changes would break the decision.
* The current, complete definition of an interface or format can be read in one place.
* A person still decides every change that breaks what was accepted (ADR-shared-00044).
* No new section, tool or validator rule without a shown need.

## Considered Options

* The ADR holds the choice, its reasons and its commitments; the spec holds the complete definition
* Only the two known causes: no validator rule IDs in ADRs, and the key list of ADR-shared-00001 moved to the spec
* The complete definition in the ADR that decides it, cited by the spec
* Interfaces and formats decided in specs, without an ADR
* No rule: the author and the reviewer decide each time

## Decision Outcome

Chosen option: "The ADR holds the choice, its reasons and its commitments; the spec holds the complete definition",
because an ADR then changes only with its decision, while a reader still sees what a later change must not break.

* **In the ADR.** The chosen option, why it was chosen, and its *commitments*: what tells the chosen option apart from
  the others, and what the ADR promises about later changes, such as "IDs are never reused" or "removing a flag is
  breaking". An exact name, value or syntax is a commitment when it is part of either.
* **In the spec.** The complete current definition: every command, flag, field, key and pattern, with its edge cases. It
  includes the commitments and cites the ADR for them; where the two differ, the ADR wins (ADR-shared-00006).
* **The test.** For each rule or value in the Decision Outcome: would changing it mean deciding this again, by picking
  another option or dropping a promise? If so, it is a commitment. If the change can be made while the ADR stands as
  written, it is spec content, even when the change is breaking for users and needs a major release. When it is unclear,
  the agent asks the person who decides.
* **Lists that grow.** The ADR says how the list may change, and the spec holds its members. Which validator rules check
  a decision is such a list, so an ADR's Confirmation says that the validator checks it and names no rule ID.
* **Examples.** An ADR may show part of a definition, marked as an example.
* **No spec to hold it.** When no spec will hold a detail, the ADR keeps it. When the spec is still to be written, the ADR
  shows the detail as an example and the spec step completes it.
* **New choices.** ADR-shared-00024 still says whether a choice needs an ADR, a compatible addition such as a new flag
  included.
* **Changing a commitment.** It changes first in the ADR that owns it (ADR-shared-00005), by a revision or a supersede
  (ADR-shared-00004), and then in the spec.
* **Existing ADRs.** They are not rewritten for this rule, and their text stays in force. When one is next revised, detail
  outside its chosen option may move out once the spec holds it in full, and the revision says what moved. That revision
  is at least clarifying, and substantive when a commitment is dropped (ADR-shared-00007).

### Consequences

* Good, because adding a key or replacing a validator rule needs no revision of an ADR that did not decide it, once that
  ADR no longer lists them.
* Good, because a reader of an ADR sees its commitments without sorting them from the details.
* Bad, because the total work does not shrink: the detail still changes, in the spec.
* Bad, because telling a commitment from a detail needs judgement, and a commitment wrongly left to the spec can be
  changed without the ADR.
* Bad, because a reader who wants the full interface must open the spec as well, and commitments stand in both places.
* Bad, because old and new ADRs differ in how much detail they hold until the old ones are revised.

### Confirmation

Not checked by the validator: whether a rule is a commitment needs judgement. Intended: `ddd-decide` applies the test
when it drafts, `ddd-review` reports complete definitions in an ADR and commitments that only a spec states, and the
ADR template no longer suggests naming a validator rule.

## Pros and Cons of the Options

### Only the two known causes: no validator rule IDs in ADRs, and the key list of ADR-shared-00001 moved to the spec

* Good, because it addresses all 10 revisions counted above and needs almost no judgement.
* Bad, because the next list or pattern written into an ADR has the same problem, and no rule says so.
* Bad, because definitions that stand in full in both an ADR and a spec stay that way.

### The complete definition in the ADR that decides it, cited by the spec

* Good, because one document has both the reasons and the full definition, and every change to it passes a person.
* Bad, because each compatible addition revises an accepted ADR, as the key list of ADR-shared-00001 did twice.
* Bad, because when several ADRs extend one interface, none of them holds all of it.

### Interfaces and formats decided in specs, without an ADR

* Good, because an interface has one document and one place to change.
* Bad, because the rejected options and their reasons are lost for the choices that adopters depend on most.
* Bad, because it reverses the public interface test of ADR-shared-00024.

### No rule: the author and the reviewer decide each time

* Good, because nothing is added, and at most 10 of the 84 revisions so far came from such detail.
* Bad, because the skills give an agent nothing to apply, and the template suggests naming a validator rule in the
  Confirmation.

## More Information

Proposed by Claude and accepted by @pigfoot on 2026-12-29, who chose the full rule over the option "only the two known
causes". @pigfoot raised the question whether public interfaces and document
formats are spec content rather than ADR content, asked for reviews and for evidence that detail causes the revisions,
and asked for this draft.

Reviewed before drafting by Codex (gpt-6.2-astra) and by a second advisor model. Both supported the direction. From
them come the word *commitment*, that a compatible addition still goes through ADR-shared-00024, and that moving detail
out is not an editorial revision.

Counted on 2026-12-29 from the Revisions sections of `docs/adrs/`; Claude sorted the 22 revisions, and no one else has
checked the sorting.

A review of the draft by an agent that had not seen the discussion (2026-12-29) found that its two tests disagreed. It
led to the single test, the rules for a missing spec and for text in both places, and the option "only the two known
causes".

Added by Claude, not asked for: the test, the rules for lists, for a missing spec and for existing ADRs, and leaving
validator rule IDs to the spec. Many Confirmation sections that name rule IDs were updated that way at @pigfoot's approval
on 2026-11-30; this ADR ends that practice for new text.

These follow in their own steps: the skills, the ADR template and the process ADRs that `init` writes, and
a first trial on the key list of ADR-shared-00001.

## Revisit when

* A review finds a commitment that was changed through a spec alone.
* Agents or reviewers often disagree on what is a commitment.
* ADRs are still revised mainly for details after the skills apply the test.

## Revisions

* r1, 2026-12-29, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-29.
