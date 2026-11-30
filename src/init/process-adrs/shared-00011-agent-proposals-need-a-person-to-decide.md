---
id: ADR-shared-00011
title: "An agent's proposal stays a proposal until a person decides, and the document records who decided what"
status: proposed
scope: shared
applies-to: ["AGENTS.md", "docs/**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00011: An agent's proposal stays a proposal until a person decides, and the document records who decided what

## Context and Problem Statement

This repository expects agents to draft most ADRs and specs, often with options and a recommendation of their own. An
ADR counts as accepted when it has `status: accepted` on the base branch, but nothing says who may set `accepted`, or
how a later reader tells what a person chose from what the agent assumed. When the same agent proposes, accepts and
builds, no one checks its choices.

## Decision Drivers

* A person, not the agent that proposed it, decides every ADR and every choice the agent cannot settle alone.
* A later reader can tell what was decided by whom, and what the agent added on its own.
* Who decides, and how many people, stays the team's choice.

## Considered Options

* An agent's proposal stays proposed until a person decides; the document records who proposed and who decided
* Merging the pull request is the decision; nothing else is recorded
* The agent accepts its own proposals when the checks pass
* A person decides, with no record of who decided what

## Decision Outcome

Chosen option: "An agent's proposal stays proposed until a person decides; the document records who proposed and who
decided", because it keeps the decision with a person, and the record shows later which parts a person chose and which
the agent supplied.

* An agent writes ADRs with `status: proposed` and never sets `accepted` or `rejected` itself; it changes the status
  only when a person has said so. A choice the agent presents as a question is not settled until a person answers.
* The ADR's More Information says who proposed the decision and its parts, and who decided them; `decision-makers`
  lists the people who decided. Parts the agent added without being asked are marked as the agent's.
* Who may decide is the team's choice: one owner, any co-owner, or a review the team sets up.
* To accept an ADR, a person sets `status: accepted`, adds themselves to `decision-makers`, records the decision in
  More Information, and completes the first Revisions line as `r1, <YYYY-MM-DD>, initial. Proposed by <who>; accepted
  by <who> on <YYYY-MM-DD>.`; the change merges like any other.

### Consequences

* Good, because no decision is made by the agent that proposed it.
* Good, because a reader can tell a person's choice from the agent's assumption.
* Bad, because the agent must stop and ask more often.
* Bad, because the record is prose that no tool checks.
* Bad, because a person who approves without reading still counts as having decided.

### Confirmation

Not checked by `dd-dev validate`; a reviewer checks that a pull request accepting an ADR shows the person's decision.

## Pros and Cons of the Options

### Merging the pull request is the decision; nothing else is recorded

* Good, because nothing extra is written; git shows who merged.
* Bad, because a merge approves the whole pull request at once, and does not show which options a person chose and
  which the agent assumed.

### The agent accepts its own proposals when the checks pass

* Good, because the work never waits for a person.
* Bad, because the agent judges its own proposal; passing checks show the document is well formed, not that the
  decision is right.

### A person decides, with no record of who decided what

* Good, because the decision stays with a person, and documents stay shorter.
* Bad, because a later reader cannot tell a person's choice from the agent's assumption.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* The team wants the agent to decide some class of choices on its own.

## Revisions

* r1, initial. Proposed by dd-dev.
