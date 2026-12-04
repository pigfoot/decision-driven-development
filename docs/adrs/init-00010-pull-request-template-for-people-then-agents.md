---
id: ADR-init-00010
title: "Structure the pull request template as a top for the approver and the details for reviewers and agents in a details block"
status: accepted
scope: init
applies-to: ["src/init/**", "test/**", "docs/specs/init/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00009, ADR-shared-00010, ADR-shared-00035, ADR-shared-00044]
---

# ADR-init-00010: Structure the pull request template as a top for the approver and the details for reviewers and agents in a details block

## Context and Problem Statement

`init` writes a pull request template (ADR-init-00009). In Decision-Driven Development the person who approves a pull
request decides something: an ADR's acceptance, the behaviours a spec adds, a change to a gate path. Agents write most
pull request descriptions and tend to write long ones, so what the approver must decide gets buried. The workflow has
kinds of change (decision, spec and build pull requests, ADR-shared-00010 and ADR-shared-00035), and choices an agent
made stay proposals until a person decides them (ADR-shared-00044). The concept brief asks for "a top for people (two
or three plain sentences, the change class, what the approver must decide) and an agent section in `<details>`". The
validator never reads a pull request's description (ADR-init-00009).

## Decision Drivers

* The approver sees, without scrolling, what changes, why, and what they decide.
* Reviewers and agents still find the decisions, behaviours, checks and gate paths.
* The template states only what the workflow asks for, so it fits every adopting repository.
* Nothing in the description is trusted by a tool.

## Considered Options

* A top for the approver, then the details in a `<details>` block
* The usual Summary and Test plan sections
* The structure above plus a machine-readable block that the review job reads

## Decision Outcome

Chosen option: "A top for the approver, then the details in a `<details>` block", because it puts the decision first
for the person who makes it and keeps the agent-written detail one click away.

* **The top.** "What and why": two or three plain sentences. "Kind of change": explore, decision, spec, build or
  other.
  "What you decide": what the approver must decide or check, such as the ADRs to accept, the behaviours the spec
  adds or a gate path the change touches, or "nothing beyond the usual review".
* **The details,** in a `<details>` block with a summary line: the decisions the change adds, revises or cites and who
  decided each; the spec and the behaviours added, changed, made active or retired; choices an agent made that still
  need a person; the checks run, `dd-dev validate --base` among them; the gate paths touched.
* **Guidance in comments.** Each section's guidance is an HTML comment, which GitHub does not show in the description;
  the visible text holds only the headings and the `<details>` block, so an unfilled section shows as empty rather
  than as a placeholder GitHub may strip. The guidance never matches an ADR or behaviour ID pattern. The `<summary>`
  line is followed by a blank line, without which GitHub does not render the Markdown inside the block.
* The exact wording is the init spec's.

### Consequences

* Good, because the approver's decision is the first thing after the summary.
* Good, because the details stay complete for reviewers and the next agent without lengthening the visible part.
* Good, because the kinds of change and the proposals match the workflow's own terms.
* Bad, because authors have one more section to fill than in the usual template.
* Bad, because a team with other needs, such as screenshots or a rollback plan, adds its own sections.

### Confirmation

The init spec states the sections; a test checks that the written template holds each heading and the `<details>`
block, and that it holds nothing that matches an ADR or behaviour ID.

## Pros and Cons of the Options

### The usual Summary and Test plan sections

* Good, because authors and agents know it; several agents write it by default.
* Bad, because it has no place for what the approver decides, which is what Decision-Driven Development reviews.
* Bad, because agents fill it with detail that the approver must read through.

### The structure above plus a machine-readable block that the review job reads

* Good, because a review job could read the kind of change and the cited ADRs without parsing prose.
* Bad, because anyone who can edit the pull request can change the block, so the change would describe itself to the
  tools that judge it, which the brief rules out ("the PR template cannot override" the validator).
* Bad, because the block is one more format that every release must keep.

## More Information

Session of 2026-12-02. Claude listed the three structures with a draft of the first and recommended it; @pigfoot chose
it. The section names and guidance in HTML comments were proposed by Claude when drafting; a fresh-context review
pointed out that GitHub may strip angle-bracket placeholders from a rendered description, and that explore pull
requests need a kind of change too.

## Revisit when

* Approvers report that the top does not tell them what to decide.
* The review job needs a field from the author that the change itself does not show.

## Revisions

* r1, 2026-12-02, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-02.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
