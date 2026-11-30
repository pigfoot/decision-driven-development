---
id: ADR-shared-00005
title: "Use the capability folder name under docs/specs/ as an ADR's scope, or shared when the decision applies to more than one capability or the whole repository"
status: proposed
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00005: Use the capability folder name under docs/specs/ as an ADR's scope, or shared when the decision applies to more than one capability or the whole repository

## Context and Problem Statement

Every ADR ID carries a scope. Someone working on one capability wants to find the decisions that apply only to it,
and `shared` should stay limited to decisions that really apply across the repository. The capabilities already have
names: their folders under `docs/specs/`. A capability's first ADR is often written before its spec exists.

## Decision Drivers

* A person or agent working on one capability finds its decisions by the ID prefix.
* The scope can be checked without a second list of names to maintain.
* `shared` stays limited to decisions that apply across capabilities.
* A capability's first ADR is not blocked because its spec does not exist yet.

## Considered Options

* The capability folder name under `docs/specs/`, or `shared`
* Free scope names chosen by the author, with no check
* Only `shared`, with the governed files expressed by `applies-to` alone

## Decision Outcome

Chosen option: "The capability folder name under `docs/specs/`, or `shared`", because the capability name already exists
and connects a decision to the spec that builds on it without a second list.

* A decision is `shared` when it constrains more than one capability, the workflow, the document formats, or the
  repository as a whole (language, runtime, licence, CI). Otherwise its scope is its capability.
* A capability decision that later applies to more capabilities is replaced by a `shared` ADR; IDs never change.

### Consequences

* Good, because the prefix tells whether a decision is local to one capability or applies everywhere.
* Good, because the scope can be checked against the specs folder.
* Bad, because choosing between `shared` and a capability needs judgement, and a decision that grows beyond its
  capability needs a replacement.
* Bad, because a typo in a new capability's scope is only a warning until its spec exists.

### Confirmation

`dd-dev validate` warns when a scope is neither `shared` nor a folder under `docs/specs/` (DDV-ADR-012). This check
runs whether or not this ADR is accepted; rejecting the ADR does not turn it off.

## Pros and Cons of the Options

### Free scope names chosen by the author, with no check

* Good, because a scope can name a team or a component that is not a capability.
* Bad, because nothing catches a typo or two names for one area.
* Bad, because `dd-dev validate` warns about every scope that is not a capability folder.

### Only `shared`, with the governed files expressed by `applies-to` alone

* Good, because there is nothing to decide.
* Bad, because the scope in the ID carries no information.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* Many decisions grow beyond their capability and need replacing.

## Revisions

* r1, initial. Proposed by dd-dev.
