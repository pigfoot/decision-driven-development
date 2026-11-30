---
id: ADR-shared-00010
title: "Gate the workflow: specs cite only accepted ADRs, behaviour changes cite a spec"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "docs/adrs/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00010: Gate the workflow: specs cite only accepted ADRs, behaviour changes cite a spec

## Context and Problem Statement

Steps are explore, decide, specify, build, review. Writing a spec before the decision is settled, or code before the spec, is how undocumented decisions enter the code.

## Decision Drivers

* No spec before its ADR is accepted, and no TDD before a spec (author).
* Several people should be able to work while an ADR is reviewed.

## Considered Options

* Hard gates checked by the validator, with spec PRs allowed to stack on unmerged ADR PRs
* Soft gates that only warn (OpenSpec's model)
* No gates

## Decision Outcome

Chosen option: "Hard gates checked by the validator, with spec PRs allowed to stack on unmerged ADR PRs", because the author asked that no spec precede its accepted ADR and no TDD precede a spec, and stacking keeps several people working while the ADR is reviewed.

### Consequences

* Good, because undocumented decisions have a defined place to be caught.
* Bad, because small changes need a counted `no-spec:trivial` label.

### Confirmation

Validator rule DDV-SPEC-002 (a spec cites only accepted ADRs). Not yet: failing a behaviour change that cites no spec
and carries no `no-spec:trivial` label.

## Pros and Cons of the Options

### Soft gates that only warn (OpenSpec's model)

* Good, because never blocks anyone.
* Bad, because warnings get ignored; OpenSpec's soft gates let a later artifact be written before an earlier one.

### No gates

* Good, because no friction.
* Bad, because undocumented decisions enter the code with nothing to catch them.

## More Information

Decided by the author in the explore session (2026-11-28). Stacking spec PRs on unmerged ADR PRs: the author's answer. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

Most PRs carry the trivial label.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
