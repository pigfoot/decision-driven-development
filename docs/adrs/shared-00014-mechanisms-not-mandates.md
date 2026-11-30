---
id: ADR-shared-00014
title: "Ship people and approval rules as optional, recommended defaults"
status: accepted
scope: shared
applies-to: ["**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00014: Ship people and approval rules as optional, recommended defaults

## Context and Problem Statement

The toolkit is a foundation for anyone, including single-owner repositories. Approver counts, fallbacks when someone leaves and emergency overrides differ between teams.

## Decision Drivers

* The toolkit is a foundation for anyone, including single-owner repositories (author).
* Teams organise approval differently.

## Considered Options

* Optional recommended defaults, each documented with what it protects against
* Enforced approver rules (non-author approver, fallback chain, emergency override)

## Decision Outcome

Chosen option: "Optional recommended defaults, each documented with what it protects against", because forcing one team's people rules would block other teams from adopting the toolkit.

### Consequences

* Good, because works for one person and for large teams.
* Bad, because a team can configure away every human check; the docs must say what each default protects against.

### Confirmation

None yet. Intended: `init` and the config file list each people rule as a default that can be turned off.

## Pros and Cons of the Options

### Enforced approver rules (non-author approver, fallback chain, emergency override)

* Good, because stronger guarantees by default.
* Bad, because blocks adoption by teams with other structures and by single-owner repositories (author).

## More Information

Decided by the author in the explore session (2026-11-28). Background: [concept brief](../designs/dd-dev/concepts_brief.md).

## Revisit when

Adopters regularly disable the defaults and then hit the failures they prevent.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
