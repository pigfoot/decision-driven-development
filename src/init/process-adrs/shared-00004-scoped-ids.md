---
id: ADR-shared-00004
title: "Identify ADRs as ADR-<scope>-NNNNN, numbered per scope, in docs/adrs/<scope>-NNNNN-<slug>.md, and never reuse an ID"
status: proposed
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00004: Identify ADRs as ADR-<scope>-NNNNN, numbered per scope, in docs/adrs/<scope>-NNNNN-<slug>.md, and never reuse an ID

## Context and Problem Statement

Specs, code, tests and other ADRs refer to a decision by its ID, so the ID is the only link to it. Replacing a decision
takes a new ID, so IDs keep being used up. Readers want to tell a decision that applies everywhere from one that
applies to one part at a glance, and two people writing ADRs at the same time need a rule for who takes which number.

## Decision Drivers

* The ID is the stable link to a decision; it never changes once issued.
* A scope does not run out of numbers.
* A reader tells the scope from the ID alone.
* No bot rewrites files on the protected branch.

## Considered Options

* `ADR-<scope>-<NNNNN>`, five digits counted per scope, taken when the pull request opens
* One global sequence (`ADR-00042`), with the scope only in front matter
* Numeric bands per scope (`0xxxx` for shared, `1xxxx` and up per area)
* Placeholder IDs replaced when the pull request merges

## Decision Outcome

Chosen option: "`ADR-<scope>-<NNNNN>`, five digits counted per scope, taken when the pull request opens", because the
scope stays visible in the ID, each scope has its own numbers, and no bot has to rewrite citations.

* Format: `ADR-<scope>-<NNNNN>`, five digits, counted per scope. File: `docs/adrs/<scope>-<NNNNN>-<slug>.md`. The
  `scope` front-matter field equals the prefix.
* The author of the second pull request to take a number renumbers before merging.
* An ID is never reused, also not after the ADR is rejected or superseded.

### Consequences

* Good, because the scope shows in every citation.
* Good, because each scope has 99,999 numbers.
* Bad, because IDs are long.
* Bad, because when a scope is renamed, existing IDs keep the old name.

### Confirmation

`dd-dev validate` checks the ID, file name and scope (DDV-ADR-003), unique IDs (DDV-ADR-004) and that every ADR ID
mentioned in `AGENTS.md` and `docs/` exists (DDV-REF-001). An ID reused after its file was deleted is not caught, nor a
collision with an ID on the base branch. These checks run whether or not this ADR is accepted; rejecting the ADR does
not turn them off.

## Pros and Cons of the Options

### One global sequence (`ADR-00042`), with the scope only in front matter

* Good, because IDs are short and renaming a scope never touches them.
* Bad, because the ID no longer shows whether a decision applies everywhere.
* Bad, because `dd-dev validate` expects the scope in the ID.

### Numeric bands per scope (`0xxxx` for shared, `1xxxx` and up per area)

* Good, because IDs are numeric and the band shows the scope.
* Bad, because a band runs out after 10,000 IDs, and only nine areas fit.
* Bad, because `dd-dev validate` expects the scope in the ID.

### Placeholder IDs replaced when the pull request merges

* Good, because authors never handle number collisions.
* Bad, because a bot must rewrite citations on the protected branch, and stacked pull requests citing a placeholder
  break.
* Bad, because `dd-dev validate` rejects a placeholder ID.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* Number collisions between pull requests become frequent.

## Revisions

* r1, initial. Proposed by dd-dev.
