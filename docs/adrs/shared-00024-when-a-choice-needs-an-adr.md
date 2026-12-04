---
id: ADR-shared-00024
title: "Write an ADR for every choice with real alternatives that reaches beyond one document, is a public interface or is hard to reverse"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "docs/specs/**", "AGENTS.md"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00023]
---

# ADR-shared-00024: Write an ADR for every choice with real alternatives that reaches beyond one document, is a public interface or is hard to reverse

## Context and Problem Statement

ADR-shared-00023 puts every decision in an ADR, but does not say what counts as a decision. Taken literally, a
spec's internal file layout would need an ADR. In practice the opposite happened: a spec front-matter format and
the relation between ADRs and specs were decided in chat or inside a spec, and only recorded after the author
asked. New sessions need a test they can apply without guessing, and a place where each choice is accounted for.

## Decision Drivers

* A new session must be able to tell, from the text alone, whether a choice needs an ADR.
* Decisions must not hide in chat or in a spec's Design section.
* Purely internal details must not flood the ADR index.

## Considered Options

* A three-part test: real alternatives, and at least one of reaches beyond one document, is a public interface, is hard to reverse; every spec lists its choices
* Every choice with alternatives gets an ADR
* Only architecture-level, cross-module decisions get an ADR

## Decision Outcome

Chosen option: "A three-part test: real alternatives, and at least one of reaches beyond one document, is a
public interface, is hard to reverse; every spec lists its choices", because it catches the choices other work
depends on while leaving a spec's internals to the spec.

A choice needs an ADR when it has a real alternative and at least one of these holds:

1. It constrains another document, capability or the code outside one spec (formats, relations between
   documents, IDs, dependencies, shared conventions).
2. It is a public interface: anything adopters, their CI or their agents rely on (commands, output formats, exit
   codes, rule IDs, file layouts the tool reads).
3. It is hard to reverse (data or history that would need migration).

Every spec has a `## Choices` section. Each bullet either cites the ADR that covers the choice, or starts with
`spec-level:` and says why the choice stays inside the spec. A session that finds a choice meeting the test
without an ADR stops and drafts one for the user (AGENTS.md).

### Consequences

* Good, because the test and the Choices section make every choice visible in review.
* Good, because internal details stay in specs and do not flood the index.
* Bad, because "real alternative" and "public interface" still need judgement; the review agent checks spec PRs
  for choices that meet the test without an ADR (ADR-shared-00012).

### Confirmation

Validator rule DDV-SPEC-005 checks that each spec has a Choices section whose bullets cite an ADR or start with
`spec-level:`.

## Pros and Cons of the Options

### Every choice with alternatives gets an ADR

* Good, because nothing is left to judgement.
* Bad, because internal details (file layout, helper structure) flood the index and bury real decisions.

### Only architecture-level, cross-module decisions get an ADR

* Good, because the fewest ADRs.
* Bad, because public interfaces and document formats, which adopters depend on, would stay in chat or specs, which is the failure that prompted this ADR.

## More Information

Decided by the author on 2026-11-28 after asking how new sessions would avoid forgetting ADRs. The bar follows the
openspec-schemas idea of a written threshold for durable decisions (`docs/spikes/2026-11-28-prior-art.md`).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

Reviews keep disagreeing whether a choice meets the test.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
