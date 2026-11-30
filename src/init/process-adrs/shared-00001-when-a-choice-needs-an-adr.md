---
id: ADR-shared-00001
title: "List the choices before writing a spec or code, and give a choice an ADR when it has a real alternative and reaches beyond one document, is a public interface or is hard to reverse"
status: proposed
scope: shared
applies-to: ["**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00001: List the choices before writing a spec or code, and give a choice an ADR when it has a real alternative and reaches beyond one document, is a public interface or is hard to reverse

## Context and Problem Statement

This repository expects agents to write most specs and code. While doing so they make choices: a file format, a command
name, a dependency, how two documents relate. A choice made silently in a chat or buried in a spec is lost to the
next session and to the reviewers, yet giving every small choice an ADR would flood the index and bury the decisions
that matter. The repository needs a test that tells, from the text alone, which choices need an ADR.

## Decision Drivers

* A new session can tell, from the text alone, whether a choice needs an ADR.
* Decisions do not hide in chat or inside a spec.
* Internal details of one spec do not flood the ADR index.

## Considered Options

* A test: a real alternative, and at least one of reaches beyond one document, is a public interface, is hard to
  reverse; every spec lists its choices
* Every choice with an alternative gets an ADR
* Only architecture-level decisions get an ADR

## Decision Outcome

Chosen option: "A test: a real alternative, and at least one of reaches beyond one document, is a public interface,
is hard to reverse; every spec lists its choices", because it catches the choices other work depends on while leaving
a spec's internals to the spec.

* Before writing a spec or code, list the choices being made.
* A choice needs an ADR when it has a real alternative and at least one of these holds: it constrains another
  document, capability or code outside one spec; it is a public interface (commands, output formats, file layouts
  others rely on); it is hard to reverse (data or history that would need migration).
* An agent that finds such a choice stops and drafts the ADR as `proposed`; a person decides it before the work that
  depends on it goes on.
* Every spec has a `## Choices` section; each bullet cites the ADR that covers the choice, or starts with
  `spec-level:` and says why the choice stays inside the spec.

### Consequences

* Good, because every choice is visible in review, in the spec's Choices section.
* Good, because internal details stay in specs and the ADR index stays readable.
* Bad, because "real alternative" and "public interface" still need judgement.
* Bad, because the agent stops more often to ask.

### Confirmation

`dd-dev validate` checks that every spec has a Choices section whose bullets cite an ADR or start with `spec-level:`
(DDV-SPEC-005). Whether a choice needed an ADR, and whether the agent asked, is not checked. These checks run whether or
not this ADR is accepted; rejecting the ADR does not turn them off.

## Pros and Cons of the Options

### Every choice with an alternative gets an ADR

* Good, because nothing is left to judgement.
* Bad, because internal details flood the index and bury the decisions that matter.

### Only architecture-level decisions get an ADR

* Good, because there are the fewest ADRs.
* Bad, because public interfaces and document formats, which others depend on, stay in chat or in specs.
* Bad, because `dd-dev validate` still expects every spec to have a Choices section.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* Reviews often find choices that should have had an ADR.
* The ADR index fills with decisions nobody reads.

## Revisions

* r1, initial. Proposed by dd-dev.
