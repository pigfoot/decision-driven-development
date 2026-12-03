---
id: ADR-shared-00007
title: "Revise an ADR in place while its chosen option and problem stay, and supersede it with a new ADR when either changes"
status: proposed
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00007: Revise an ADR in place while its chosen option and problem stay, and supersede it with a new ADR when either changes

## Context and Problem Statement

Decisions change: a detail is refined, or the chosen option or the problem itself is replaced. If every change adds a
new ADR, old and new versions pile up and agents read the stale one; if changes are noted in a header, readers must
rebuild the rule from a changelog. The ADR body should always state the decision in force, while the old text stays
recoverable.

## Decision Drivers

* The ADR body states the decision in force.
* Old text stays recoverable.
* Old and new versions do not pile up for agents to confuse.

## Considered Options

* Revise in place with a revision number and a Revisions line; supersede when the chosen option or the problem changes
* Accepted ADRs never change; every change is a new ADR that supersedes the old one
* Amendment notes in the old ADR's header

## Decision Outcome

Chosen option: "Revise in place with a revision number and a Revisions line; supersede when the chosen option or the
problem changes", because the body then always states the decision in force, while git keeps the old text.

* While the chosen option and the problem stay, edit the ADR, raise `revision` by one and add one line under
  Revisions saying what changed and who decided it.
* When the chosen option or the problem changes, write a new ADR. In the change that accepts it, mark the old one
  `status: superseded` with `superseded-by` naming the new ID, and move it to `docs/adrs/superseded/`; marking it
  earlier fails the validator, which needs a supersede chain to end at an accepted ADR.
* Statuses: `proposed`, `accepted`, `rejected`, `superseded`. An ADR counts as accepted when it has
  `status: accepted` on the base branch.
* A change that alters the rule, a revision that changes it or a supersede, lists in its pull request the specs and
  documents that cite the ADR. After merge, one issue tracks moving them, opened by the person who authored the
  change; an agent may draft it.

### Consequences

* Good, because one file per decision states what is in force.
* Bad, because accepted text changes; readers use git history to see what applied earlier.
* Bad, because where a refinement ends and a replacement begins is partly a judgement call.
* Bad, because the issue that tracks the specs still to move can be left open.

### Confirmation

`dd-dev validate` checks that `revision` equals the number of Revisions lines (DDV-ADR-009), and that a superseded
ADR sits in `docs/adrs/superseded/` with a `superseded-by` chain that ends at an accepted ADR (DDV-ADR-010). That an
edit to an accepted ADR raised `revision`, or that a changed `Chosen option:` line came with a new ADR, is not checked.
These checks run whether or not this ADR is accepted; rejecting the ADR does not turn them off.

## Pros and Cons of the Options

### Accepted ADRs never change; every change is a new ADR that supersedes the old one

* Good, because it is established practice, and accepted text never changes.
* Bad, because every refinement adds an ADR; old and new pile up and agents read the stale one.

### Amendment notes in the old ADR's header

* Good, because there is no new file and the history is in one place.
* Bad, because the rule in force must be rebuilt from a changelog.
* Bad, because `dd-dev validate` expects `revision` to match the Revisions lines, not header notes.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* Readers often need the text that applied at an earlier time.

## Revisions

* r1, initial. Proposed by dd-dev.
