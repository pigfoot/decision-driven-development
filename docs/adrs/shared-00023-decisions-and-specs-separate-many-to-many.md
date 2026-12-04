---
id: ADR-shared-00023
title: "Keep decisions in ADRs and behaviour in specs, linked many-to-many through the spec's decisions list"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-shared-00006, ADR-shared-00010, ADR-shared-00021]
---

# ADR-shared-00023: Keep decisions in ADRs and behaviour in specs, linked many-to-many through the spec's decisions list

## Context and Problem Statement

The workflow has two kinds of document. An ADR answers "why this option and not the others". A spec answers
"what this capability does and how to tell it is done". One capability follows many decisions (the validator spec
builds on more than ten ADRs), and one decision constrains many capabilities (the language choice applies to the
validator, `init` and the review job). Decisions that only concern one feature also need a home. The question is
how decisions and specs relate and where every decision lives.

## Decision Drivers

* Every decision lives in exactly one kind of place, so agents and the validator look in one place.
* A changed decision must lead to every spec it affects (impact list, ADR-shared-00006).
* A spec must state which decisions it builds on, so the gate "cites an ADR only once it is accepted" can be checked
  (ADR-shared-00010).
* Feature-level decisions must not be lost or hidden inside feature documents.

## Considered Options

* Separate documents: all decisions are ADRs (feature-level ones in an area scope such as `ADR-cache-00001`), all behaviour is in specs, linked many-to-many through each spec's `decisions` list
* One ADR per spec
* Two layers: feature-level decisions in `docs/specs/<capability>/decisions.md`, cross-feature decisions in ADRs

## Decision Outcome

Chosen option: "Separate documents: all decisions are ADRs (feature-level ones in an area scope such as
`ADR-cache-00001`), all behaviour is in specs, linked many-to-many through each spec's `decisions` list", because
decisions then live in one place with one format and one lifecycle (revision, supersede, impact list), and the
`decisions` list (ADR-shared-00021) lets the validator follow the many-to-many links in both directions.

A spec lists the ADRs it builds on; the reverse direction (which specs an ADR affects) is computed by the
validator from those lists, so ADRs never list their specs.

### Consequences

* Good, because an agent finds every decision through `docs/adrs/` and its index, never inside feature folders.
* Good, because a revision's impact list reaches every spec that lists the ADR.
* Bad, because there are more ADRs, including small feature-level ones; area scopes and the index keep them
  findable.
* Bad, because a spec author must keep the `decisions` list complete; the review agent checks for decisions the
  spec relies on but does not list.

### Confirmation

Validator rules DDV-SPEC-001, DDV-SPEC-007 and DDV-SPEC-008 read the `decisions` list. Not yet: the impact list.

## Pros and Cons of the Options

### One ADR per spec

* Good, because the link is simple to follow.
* Bad, because a capability follows many decisions and a decision constrains many capabilities, so a one-to-one link cannot describe the real structure.

### Two layers: feature-level decisions in `docs/specs/<capability>/decisions.md`, cross-feature decisions in ADRs

* Good, because small decisions stay next to the feature they concern; this was the author's earlier research.
* Bad, because decisions live in two places with two formats, so agents must search both, the validator and impact list must handle both, and a feature decision that later becomes cross-feature has to move.

## More Information

Decided by the author on 2026-11-28, choosing one place for all decisions over the two-layer model of the
author's earlier research.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

Edited at @pigfoot's request (2026-11-30), before the first release: an example scope replaced with general ones.

## Revisit when

Feature-level ADRs become so numerous that the index stops being useful, even with area scopes.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, clarifying: the gate is worded as in ADR-shared-00010 revision 2, and the Confirmation names
  DDV-SPEC-007 and DDV-SPEC-008, which replaced DDV-SPEC-002; the rule is unchanged. Proposed by Claude; accepted by
  @pigfoot on 2026-12-04.
* r3, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
