---
id: ADR-shared-00012
title: "Have an AI agent review code and spec PRs; a human approves from the agent's verdict"
status: accepted
scope: shared
applies-to: [".github/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00014, ADR-shared-00024]
---

# ADR-shared-00012: Have an AI agent review code and spec PRs; a human approves from the agent's verdict

## Context and Problem Statement

All code is written by AI agents. Humans reading every diff is slow; no human check at all removes accountability.

## Decision Drivers

* Faster delivery than before (author).
* A human decision on every merge.
* Human attention should go to decisions and flagged findings.

## Considered Options

* An AI agent reviews the code; a human approves from a one-screen verdict
* Humans read the code of every PR
* No human approval on code PRs

## Decision Outcome

Chosen option: "An AI agent reviews the code; a human approves from a one-screen verdict", because it keeps a human decision on every merge while removing the slowest part, reading AI-written code.

The verdict has a deterministic part from the validator and the agent's part, each claim linked to a diff line and the quoted ADR sentence. Who approves is the team's choice (ADR-shared-00014). Auto-merge without a human is a later opt-in.

The agent also reviews spec PRs: it checks the spec's Choices section against ADR-shared-00024 and reports any choice that meets the test without an ADR as an undocumented decision, so decisions do not hide inside specs.

### Consequences

* Good, because human attention goes to decisions and flagged findings.
* Bad, because a human reading a summary cannot see what it leaves out.
* Bad, because same-family models share blind spots.

### Confirmation

None yet. Intended: drill PRs with seeded decision violations, run before the review job is relied on.

## Pros and Cons of the Options

### Humans read the code of every PR

* Good, because highest human scrutiny of the code.
* Bad, because slowest option for AI-written code, against the author's speed goal.

### No human approval on code PRs

* Good, because fastest option.
* Bad, because no human accountability, and one model judges another unchecked (first review round).

## More Information

Decided by the author in the explore session (2026-11-28). Background: [concept brief](../designs/dd-dev/concepts_brief.md).

## Revisit when

Defects that a full read would have caught keep passing the verdict.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
