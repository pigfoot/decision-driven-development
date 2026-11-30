---
id: ADR-shared-00003
title: "Hold one decision per ADR"
status: proposed
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00003: Hold one decision per ADR

## Context and Problem Statement

An ADR can hold one decision or a bundle of related ones. When several decisions share a file, a change to one looks
like a change to all, a single `Chosen option:` line cannot describe them, and a reader or a review cannot tell which
part was revised and which replaced. Agents that load the ADRs relevant to a change also load the unrelated parts.

## Decision Drivers

* A reader and a tool can tell a revision of a decision from its replacement.
* Reviews and changes target one decision.
* Agents load only the decision relevant to a change.

## Considered Options

* One decision per ADR
* Several numbered decisions per ADR
* References to clauses inside an ADR (such as `#D3`)

## Decision Outcome

Chosen option: "One decision per ADR", because a change to the single `Chosen option:` line then means the decision was
replaced, and every review and change concerns one decision.

* Each ADR has one `Chosen option:` line; a second decision gets its own ADR.
* Related decisions link to each other in their text.

### Consequences

* Good, because reviews and changes work per decision, not per bundle.
* Good, because replacing a decision is visible as a changed `Chosen option:` line.
* Bad, because there are more files, and related decisions need links between them.

### Confirmation

`dd-dev validate` reports an ADR with more than one `Chosen option:` line (DDV-ADR-006) and warns when Decision Outcome
names numbered decisions such as `Decision 2` or `D2:` (DDV-ADR-011); a bundle written without those words is not
caught. These checks run whether or not this ADR is accepted; rejecting the ADR does not turn them off.

## Pros and Cons of the Options

### Several numbered decisions per ADR

* Good, because one file per topic is easy to browse.
* Bad, because an edit to one decision looks like a change to all, and one `Chosen option:` line cannot describe
  several decisions.
* Bad, because `dd-dev validate` allows only one `Chosen option:` line.

### References to clauses inside an ADR (such as `#D3`)

* Good, because citations are precise without splitting files.
* Bad, because authors must keep clause numbering stable, and a change to one clause can alter another's meaning.
* Bad, because `dd-dev validate` warns about numbered decisions such as `D2:`, and `--strict` fails on that warning.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* Related decisions are hard to follow across files.

## Revisions

* r1, initial. Proposed by dd-dev.
