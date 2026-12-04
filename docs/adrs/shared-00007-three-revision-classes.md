---
id: ADR-shared-00007
title: "Classify revisions as editorial, clarifying or substantive"
status: accepted
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00006]
---

# ADR-shared-00007: Classify revisions as editorial, clarifying or substantive

## Context and Problem Statement

Without classes, a typo fix would produce an impact list and issues for every file that cites the ADR, which teaches people to close issues without reading them. Some edits change the wording of the decision to make it more precise without changing the rule.

## Decision Drivers

* Typo fixes must stay cheap.
* Reviewers should see who cites a decision whose wording changed.
* Follow-up work only for real rule changes.

## Considered Options

* Three classes: editorial, clarifying, substantive
* Two classes: editorial and substantive
* No classes; always produce an impact list

## Decision Outcome

Chosen option: "Three classes: editorial, clarifying, substantive", because it keeps wording fixes cheap, lets reviewers see who cites a decision whose wording changed, and reserves follow-up work for real rule changes.

* *editorial*: no line that states the decision changed (machine-checked); no impact list, no issue.
* *clarifying*: decision wording changed, rule unchanged; the PR shows the impact list; no guard test change required; no issue after merge. The review agent checks that the rule is unchanged.
* *substantive*: the rule changed; impact list, guard test changes (or "not testable") and one issue after merge (ADR-shared-00006).

### Consequences

* Good, because editorial fixes cost nothing and are machine-checked.
* Good, because clarifying edits show their reach without opening issues.
* Bad, because clarifying and substantive both touch the decision lines, so a machine cannot tell them apart; the author labels the class and the review agent checks the label.
* Bad, because an author can label a rule change as clarifying to avoid follow-up work.

### Confirmation

None yet. Intended: the validator rejects an `editorial` revision whose diff touches the Decision Outcome lines; the review agent flags a `clarifying` revision whose rule changed.

## Pros and Cons of the Options

### Two classes: editorial and substantive

* Good, because simpler; the editorial class is machine-checked and everything else is substantive.
* Bad, because a wording clarification opens issues for every citing file.

### No classes; always produce an impact list

* Good, because nothing to label or to game.
* Bad, because every typo fix opens issues, and people learn to close them unread.

## More Information

Decided by the author in the explore session (2026-11-28), choosing three classes over Claude's proposal of two. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

## Revisit when

Review agents or people often relabel clarifying revisions as substantive.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
