---
id: ADR-shared-00008
title: "Change a decision only in its own ADR, never through another ADR, a spec or code"
status: proposed
scope: shared
applies-to: ["**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00008: Change a decision only in its own ADR, never through another ADR, a spec or code

## Context and Problem Statement

A decision can be changed in its own ADR, or changed from elsewhere: a later ADR or a spec that says "this replaces
part of that decision". When the change lives elsewhere, the original ADR's body still states the old rule, and an
agent that reads only that ADR follows it.

## Decision Drivers

* The owning ADR's body stays current.
* An agent that reads one ADR reads the rule in force.

## Considered Options

* A decision changes only in its own ADR, as a revision or a replacement
* Amend it from another ADR or a spec, with a note in the original's header
* An `amends` relation in front matter

## Decision Outcome

Chosen option: "A decision changes only in its own ADR, as a revision or a replacement", because it is the only option
that keeps the owning ADR's body current.

* A spec, another ADR or code never changes a decision; it cites the ADR, and if the decision must change, the change
  is made in that ADR, by revising or superseding it.

### Consequences

* Good, because agents that read one ADR read the rule in force.
* Bad, because a pull request that changes two decisions edits two ADRs.

### Confirmation

Not checked by `dd-dev validate`; reviews check that a change to a decision is made in its own ADR.

## Pros and Cons of the Options

### Amend it from another ADR or a spec, with a note in the original's header

* Good, because one pull request can change several decisions by editing one file.
* Bad, because the owning ADR's body goes stale.

### An `amends` relation in front matter

* Good, because the link between the two ADRs is machine-readable.
* Bad, because the owning body is still stale, so an agent reading it still reads the old rule.
* Bad, because `dd-dev validate` rejects an unknown front-matter key such as `amends`.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* Changes that touch many decisions at once become common.

## Revisions

* r1, initial. Proposed by dd-dev.
