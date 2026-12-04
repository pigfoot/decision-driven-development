---
id: ADR-shared-00005
title: "Change a decision only in the ADR that owns it"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00006]
---

# ADR-shared-00005: Change a decision only in the ADR that owns it

## Context and Problem Statement

When a later ADR changes what an earlier ADR's decision covers by writing the change in its own file, the earlier ADR's body is never updated, so an agent reading it reads an outdated rule, and no impact list is produced.

## Decision Drivers

* The owning ADR's body must stay current.
* Every change to a decision must produce an impact list.

## Considered Options

* A decision changes only in its own file, as a revision or a supersede
* Amend from another ADR or a spec, with a note in the original's header
* An `amends` relation in front matter

## Decision Outcome

Chosen option: "A decision changes only in its own file, as a revision or a supersede", because it is the only option that keeps the owning ADR's body current and routes every change through the impact list (ADR-shared-00006).

### Consequences

* Good, because agents that read one ADR read the rule in force.
* Bad, because a PR that changes two decisions must edit two ADRs.

### Confirmation

None yet. Intended: the validator flags amend-type wording that points at another accepted ADR unless that ADR is revised in the same PR.

## Pros and Cons of the Options

### Amend from another ADR or a spec, with a note in the original's header

* Good, because one PR can change several decisions by editing a single file.
* Bad, because the owning ADR's body goes stale and no impact list is produced.

### An `amends` relation in front matter

* Good, because a machine-readable link between the two ADRs.
* Bad, because the owning body is still stale, so an agent reading it still reads the old rule; MADR itself rejected a typed links table (its ADR-0009).

## More Information

Proposed by Claude and confirmed by the author (2026-11-28). Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Edited at @pigfoot's request (2026-11-30), before the first release: a description of another project replaced with
general ones.

## Revisit when

Cross-cutting changes become common enough that editing every owning ADR is impractical.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
