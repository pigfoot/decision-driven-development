---
id: ADR-shared-00013
title: "Keep documents out of the repository root: ADRs, specs and other Markdown documents go under docs/"
status: proposed
scope: shared
applies-to: ["docs/**", "*.md"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00013: Keep documents out of the repository root: ADRs, specs and other Markdown documents go under docs/

## Context and Problem Statement

Agents and people look for decisions, specs, designs and research in many places when they lie at the repository
root or next to the code. `dd-dev validate` reads the decisions and specs from `docs/adrs/` and `docs/specs/`. The
repository needs one place for its documents, without dictating where code and tests live.

## Decision Drivers

* One place to look for every document.
* A clean repository root.
* The layout says nothing about code and tests, which follow the language's own conventions.

## Considered Options

* Documents under `docs/`; at the root only `AGENTS.md`, `README.md` and `LICENSE`
* Documents wherever the author puts them
* Documents next to the code they describe

## Decision Outcome

Chosen option: "Documents under `docs/`; at the root only `AGENTS.md`, `README.md` and `LICENSE`", because every
document then has one place, and the root stays readable.

* ADRs in `docs/adrs/`, specs in `docs/specs/<capability>/`, briefs in `docs/designs/<topic>/`, investigations in
  `docs/spikes/`.
* This decision does not govern where code and tests live, nor the Markdown that tools keep in their own folders,
  such as `.dd-dev/`, `.agents/skills/` and `.claude/skills/`.

### Consequences

* Good, because a person or an agent finds every document under `docs/`.
* Good, because the root keeps only the files people open first.
* Bad, because a document about one module sits away from that module's code.

### Confirmation

`dd-dev validate` reads ADRs only from `docs/adrs/` and specs only from `docs/specs/<capability>/spec.md`, and checks
the spec location (DDV-SPEC-004). Other Markdown at the root is not checked. These checks run whether or not this ADR
is accepted.

## Pros and Cons of the Options

### Documents wherever the author puts them

* Good, because nothing needs to be decided.
* Bad, because documents are hard to find, and `dd-dev validate` does not see ADRs or specs outside its folders.

### Documents next to the code they describe

* Good, because a document sits with the code it explains.
* Bad, because decisions that span modules have no home, and `dd-dev validate` does not see ADRs or specs there.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* The team keeps a kind of document that has no place under `docs/`.

## Revisions

* r1, initial. Proposed by dd-dev.
