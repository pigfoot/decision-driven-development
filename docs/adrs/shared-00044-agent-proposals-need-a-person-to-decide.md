---
id: ADR-shared-00044
title: "An agent's proposal stays a proposal until a person decides, and the document records who decided what"
status: accepted
scope: shared
applies-to: ["AGENTS.md", "docs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00001, ADR-shared-00004, ADR-shared-00014, ADR-shared-00021, ADR-shared-00024]
---

# ADR-shared-00044: An agent's proposal stays a proposal until a person decides, and the document records who decided what

## Context and Problem Statement

In Decision-Driven Development an agent drafts most ADRs and specs, often with options, drivers and a recommendation
of its own. An ADR counts as accepted when it has `status: accepted` on the base branch (ADR-shared-00004), and a spec
is approved when its pull request merges (ADR-shared-00021). Neither says who may set `accepted`, or how a reader
later tells what a person chose from what the agent assumed. When the same agent proposes, accepts and builds, its
choices are checked by no one: "Do not ask the model to judge itself"
([prior-art spike, section 11](../spikes/2026-11-28-prior-art.md#11-working-with-models-felix-rieseberg)).

This repository has followed such a rule from the start (its `AGENTS.md`), but no ADR records it, and `init` now
writes it into adopters' `AGENTS.md` (ADR-init-00001), which needs a reason to link to.

## Decision Drivers

* A person, not the agent that proposed it, decides every ADR and every choice the agent cannot settle alone
  (ADR-shared-00024).
* A later reader can tell what was decided by whom, and what the agent added on its own.
* No approver rule is imposed: who decides, and how many people, stays the team's choice (ADR-shared-00014).
* Works for a single-owner repository.

## Considered Options

* An agent's proposal stays proposed until a person decides; the document records who proposed and who decided
* Merging the pull request is the decision; nothing else is recorded
* The agent accepts its own proposals when the checks pass
* A person decides, with no record of who decided what

## Decision Outcome

Chosen option: "An agent's proposal stays proposed until a person decides; the document records who proposed and who
decided", because it keeps the decision with a person, and the record shows later which parts a person chose and
which the agent supplied.

* **Proposed until decided.** An agent writes ADRs with `status: proposed` and never sets `accepted` or `rejected`
  itself; it changes the status only when a person has said so. The same holds for any choice the agent presents as
  a question: it is not treated as settled until a person answers.
* **Who decided what.** The ADR's More Information says who proposed the decision and its parts, and who decided
  them, by name or handle; `decision-makers` lists the people who decided. A part is an option, a driver, an Outcome
  bullet or a consequence. Parts the agent added without being asked are marked as the agent's, in a sentence such as
  "Added by Claude, not asked for: ...". Whenever an agent proposed any part, More Information is required, although
  the ADR format otherwise leaves it optional (ADR-shared-00001). A spec records who made its choices in its Choices
  section.
* **Who may decide** is the team's: one owner, any co-owner, or a review the team sets up. This ADR names no approver
  rule.

### Consequences

* Good, because no decision is made by the agent that proposed it.
* Good, because a reader can tell a person's choice from the agent's assumption, which matters when the decision is
  revisited.
* Good, because it works the same for one owner and for a team.
* Bad, because the agent must stop and ask more often, which slows the work.
* Bad, because the record is prose; the validator cannot check that More Information names who decided.
* Bad, because a person who approves without reading still counts as having decided.

### Confirmation

Not checked by the validator. A reviewer checks that a pull request which accepts an ADR shows the person's decision,
and that More Information names who decided.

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

Session of 2026-11-30. This repository's `AGENTS.md` has stated the rule since its first session; it had no ADR.
While listing the rules `init` writes (ADR-init-00001), Claude found that no dd-dev ADR held this rule's reasons and
proposed writing one; @pigfoot chose that over keeping the rule without a reason or dropping it.

Edited at @pigfoot's request (2026-11-30), before the first release, after the Goldfish review: what a part is, how an
agent's own additions are marked, and when More Information is required were stated.

## Revisit when

* Teams want the agent to decide some class of choices on its own, such as routine ones.
* A review job can show reliably which parts of a decision a person chose.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
