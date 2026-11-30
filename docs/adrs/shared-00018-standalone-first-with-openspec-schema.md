---
id: ADR-shared-00018
title: "Build the toolkit standalone and also ship an OpenSpec schema"
status: accepted
scope: shared
applies-to: ["**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00018: Build the toolkit standalone and also ship an OpenSpec schema

## Context and Problem Statement

An OpenSpec schema can express the document workflow (step order, templates, skill installation) but not the decision lifecycle: its ordering gates only warn, an artifact counts as done when its file exists so "accepted" cannot be expressed, artifact paths must stay inside a change folder so long-lived ADRs cannot be graph nodes, and it has no owner or approval concept. The validator, ADR lifecycle and PR review must be built either way.

adrkit, an Apache-2.0 TypeScript toolkit for machine-readable ADRs, already ships ADR linting, a lookup of the
decisions that govern changed paths, a PR comment Action, an MCP server and agent plugins. It has no specs, no
spec-to-ADR gates and no rule for how an accepted ADR changes, and its ADR format differs from dd-dev's (no MADR
Pros and Cons, digits-only IDs in one folder).

## Decision Drivers

* No hard dependency on another tool's release cycle.
* A path in for teams already using OpenSpec.
* The validator, ADR lifecycle and review must be built either way.
* dd-dev is a development method (decisions, specs, gates, review and agent workflow), not an ADR tool only.

## Considered Options

* Standalone toolkit, plus an OpenSpec schema for teams already using OpenSpec
* Standalone only; an OpenSpec adapter later
* Document workflow on OpenSpec; only the validator, ADR lifecycle and review built here
* Build on adrkit: adopt its ADR format and CLI; build only specs, gates and review here

## Decision Outcome

Chosen option: "Standalone toolkit, plus an OpenSpec schema for teams already using OpenSpec", because the toolkit works without another tool, and teams already on OpenSpec can keep its change workflow while using the validator and review.

### Consequences

* Good, because no hard dependency on OpenSpec's release cycle.
* Good, because a path in for existing OpenSpec users.
* Bad, because two sets of templates and instructions to keep in step; generate the schema's templates from the same source to limit drift (openspec-schemas' duplicated text drifted).
* Bad, because openSpec's schema commands are marked experimental.

### Confirmation

None yet. Intended: CI runs `openspec schema validate` on the shipped schema and checks its templates match the standalone templates.

## Pros and Cons of the Options

### Standalone only; an OpenSpec adapter later

* Good, because one set of templates to maintain.
* Bad, because no path for teams already on OpenSpec.

### Document workflow on OpenSpec; only the validator, ADR lifecycle and review built here

* Good, because reuses OpenSpec's skill installation and updates.
* Bad, because adopters must install OpenSpec and its change-folder model; its schema commands are experimental; ADRs cannot be nodes in its artifact graph.

### Build on adrkit: adopt its ADR format and CLI; build only specs, gates and review here

* Good, because ADR linting, the governing-decision lookup, PR comments, MCP and agent plugins already exist.
* Bad, because its format would replace dd-dev's ADR model (MADR full template with Pros and Cons, scoped IDs, generated index, revise in place: ADR-shared-00001, -00003, -00004, -00029, -00030).
* Bad, because dd-dev's core would depend on a single-maintainer project before 1.0, whose PR check runs from the PR head, against ADR-shared-00009.
* Bad, because an ADR tool would shape a method whose subject is the whole flow from decision to code.

## More Information

Decided by the author in the explore session (2026-11-28), after Claude explained what an OpenSpec schema can and cannot cover. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

The adrkit option was rejected by the author on 2026-11-29, after Claude reported the overlap; adrkit's good ideas are adopted as dd-dev's own design, each through its own ADR or spec. Evidence: [prior-art spike](../spikes/2026-11-28-prior-art.md) and [adrkit spike](../spikes/2026-11-29-adrkit.md).

## Revisit when

OpenSpec adds content-aware gates and artifacts outside the change folder, or the schema has no users.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
