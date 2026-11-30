---
id: ADR-shared-00011
title: "Write spec and design as one document by default, with a separate design file when it grows too long"
status: accepted
scope: shared
applies-to: ["docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00011: Write spec and design as one document by default, with a separate design file when it grows too long

## Context and Problem Statement

The terms "spec" and "design" were used both as one step and as two. Two documents double what an agent must read before building, but some features need long design detail.

## Decision Drivers

* Agents should read as few documents as possible before building.
* The spec/design vocabulary split caused confusion.
* Large features need room for long design detail.

## Considered Options

* One spec by default; a separate `design.md` linked from the spec when the design is too long
* Always one spec document
* Always separate spec and design documents (OpenSpec's model)

## Decision Outcome

Chosen option: "One spec by default; a separate `design.md` linked from the spec when the design is too long", because small features stay at one document while large ones are not forced into one long file.

### Consequences

* Good, because one file to read for most features.
* Bad, because two layouts to support; the spec must link its design file when one exists.

### Confirmation

Validator rule DDV-SPEC-003 (a spec links its `design.md`). Not yet: a Design section in the spec template.

## Pros and Cons of the Options

### Always one spec document

* Good, because one layout for every feature.
* Bad, because large designs produce one very long file.

### Always separate spec and design documents (OpenSpec's model)

* Good, because clear separation of behaviour and design.
* Bad, because two documents per feature for agents to read, and one more step.

## More Information

Decided by the author in the explore session (2026-11-28), adding the option to split to Claude's proposal of one document. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

Most specs end up with a separate design file.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
