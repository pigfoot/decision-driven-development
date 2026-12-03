---
id: ADR-shared-00006
title: "A spec cites an ADR only once it is accepted, and a pull request that changes behaviour names the spec it builds"
status: proposed
scope: shared
applies-to: ["**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00006: A spec cites an ADR only once it is accepted, and a pull request that changes behaviour names the spec it builds

## Context and Problem Statement

Work in this repository moves from a decision (ADR) to a spec to code. If a spec builds on a decision nobody has
accepted yet, or code changes behaviour no spec describes, decisions enter the code without anyone having made them.
The order needs a gate at each step, without stopping people from working while an ADR is in review.

## Decision Drivers

* No spec builds on a decision that is not accepted.
* No behaviour change is made without a spec.
* Several people can keep working while an ADR is in review.
* Superseding a decision does not fail the specs written while it was in force.

## Considered Options

* Hard gates: a spec cites an ADR only once it is accepted, a behaviour change names its spec; a spec pull request may
  stack on an unmerged ADR pull request
* Soft gates that only warn
* No gates

## Decision Outcome

Chosen option: "Hard gates: a spec cites an ADR only once it is accepted, a behaviour change names its spec; a spec
pull request may stack on an unmerged ADR pull request", because undocumented decisions then have a defined place to be caught, and
stacking keeps work going while the ADR is reviewed.

* A spec lists the ADRs it builds on in its `decisions` front matter; each must be accepted on the base branch when
  the spec merges.
* A spec may keep citing an ADR that was superseded after the spec cited it, with a warning that names the ADR in
  force, until a later spec change moves it there; a change that adds a superseded ADR to a spec fails. Until then,
  building follows that spec's active behaviours, not the newer ADR, and stops to ask whether to move the spec first.
* A pull request that changes behaviour names the spec it builds, as `spec:<capability>`.

### Consequences

* Good, because a decision is always accepted before work builds on it.
* Good, because superseding a decision does not fail every spec that cites the old one, so the spec moves in its own
  change.
* Good, because a stacked spec pull request lets the next step start before the ADR merges.
* Bad, because a spec waits for its ADRs to be accepted before it can merge.
* Bad, because small behaviour changes still need a spec to cite.
* Bad, because a spec that still cites a superseded ADR passes with a warning, which can be ignored until someone moves
  it.

### Confirmation

`dd-dev validate` reports a spec that cites an ADR which is proposed or rejected in the files it checks (DDV-SPEC-007),
and with `--base` a superseded ADR that a pull request adds to a spec (DDV-SPEC-008); a spec that still cites an ADR
superseded after it cited it gets a warning that names the ADR in force (DDV-REF-002). It does not read the status from
the base branch, so an ADR accepted in the same pull request passes. That a pull request changing behaviour names its
spec is not checked. These checks run whether or not this ADR is accepted; rejecting the ADR does not turn them off.

## Pros and Cons of the Options

### Soft gates that only warn

* Good, because nobody is ever blocked.
* Bad, because warnings get ignored, so a later step is written before an earlier one.
* Bad, because `dd-dev validate` reports a spec citing a proposed or rejected ADR as an error.

### No gates

* Good, because there is no friction.
* Bad, because undocumented decisions enter the code with nothing to catch them.
* Bad, because `dd-dev validate` still reports a spec that cites a proposed or rejected ADR.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* Specs regularly wait long for their ADRs.

## Revisions

* r1, initial. Proposed by dd-dev.
