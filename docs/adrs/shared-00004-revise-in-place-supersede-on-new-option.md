---
id: ADR-shared-00004
title: "Revise accepted ADRs in place; supersede only when the chosen option or the problem changes"
status: accepted
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00004: Revise accepted ADRs in place; supersede only when the chosen option or the problem changes

## Context and Problem Statement

Accepted decisions need corrections after release, for example a cache rule of "keep every response for 24 hours" that turns out to need a different time for login pages. Writing a new ADR for each correction piles up old and new ADRs, and agents read the stale one.

## Decision Drivers

* The ADR body should state the rule in force.
* Old text must stay recoverable.
* ADRs must not pile up into old and new versions that agents confuse.

## Considered Options

* Revise in place with a revision number and a Revisions line; supersede on a new option or problem
* Accepted ADRs are immutable; every change is a new superseding ADR
* Amendment notes in the old ADR's header

## Decision Outcome

Chosen option: "Revise in place with a revision number and a Revisions line; supersede on a new option or problem", because the ADR body then always states the decision in force, while git keeps the old text; header notes force readers to rebuild the rule from a changelog.

Statuses: proposed, accepted, rejected, superseded. An ADR counts as accepted when it has `status: accepted` on the base branch. A revert of a revision is a new revision that says "reverts rN".

### Consequences

* Good, because one file per decision states what is in force.
* Bad, because accepted text changes; readers must use git history (`dd-dev adr show ADR-x --at <sha>`) to see what applied earlier.
* Bad, because where a refinement ends and a replacement begins is partly a judgement call; ADR-shared-00002 narrows it.

### Confirmation

Validator rule DDV-ADR-009 (`revision` equals the number of Revisions lines). Not yet: requiring `revision` +1 and one
new Revisions line on an edit to an accepted ADR, and rejecting a changed `Chosen option:` line unless the ADR is
superseded.

## Pros and Cons of the Options

### Accepted ADRs are immutable; every change is a new superseding ADR

* Good, because established practice (Nygard, AWS, Azure, log4brains, Fowler); accepted text never changes.
* Bad, because every refinement adds an ADR; old and new pile up and agents read the stale one.

### Amendment notes in the old ADR's header

* Good, because no new file; the change history is visible in one place.
* Bad, because the rule in force must be rebuilt from a changelog, and changes recorded in other ADRs never reach the body.

## More Information

Decided by the author in the explore session (2026-11-28). Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

Edited at @pigfoot's request (2026-11-30), before the first release: an example replaced with general ones.

## Revisit when

Reviews often disagree whether a change is a revision or a supersede.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
