---
id: ADR-shared-00003
title: "Give ADRs IDs of the form ADR-<scope>-NNNNN, numbered per scope"
status: accepted
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00006]
---

# ADR-shared-00003: Give ADRs IDs of the form ADR-<scope>-NNNNN, numbered per scope

## Context and Problem Statement

IDs are the only link from specs and code to a decision (ADR-shared-00006 removes version pins), and superseding a decision always takes a new ID. The author wants shared, repository-wide decisions to stand apart from area decisions at a glance, and area decisions to read as building on shared ones. Two branches can pick the same number.

## Decision Drivers

* IDs are the only link from specs and code to a decision (no version pins).
* Every supersede takes a new ID, so a scope must not run out of numbers.
* Shared and area decisions should be told apart at a glance (author).
* No bot should rewrite files on the protected branch.

## Considered Options

* Scope prefix with a per-scope sequence (`ADR-shared-00001`, `ADR-cache-00001`), allocated when the PR opens, collision checked against the base branch
* Five-digit numeric bands (0xxxx shared, 1xxxx and up per area)
* One global sequence (`ADR-00042`) with the scope only in front matter
* Placeholder IDs replaced at merge

## Decision Outcome

Chosen option: "Scope prefix with a per-scope sequence (`ADR-shared-00001`, `ADR-cache-00001`), allocated when the PR opens, collision checked against the base branch", because the scope stays visible in the ID, each scope has its own 99,999 numbers, any number of areas can be added, and no bot has to rewrite citations.

Format: `ADR-<scope>-<NNNNN>`, where `<scope>` is `shared` or a lowercase kebab-case area name and `<NNNNN>` is five digits, counted per scope. File name: `docs/adrs/<scope>-<NNNNN>-<slug>.md`. The `scope` front-matter field must equal the prefix. The author of the second PR to take a number renumbers before merge.

### Consequences

* Good, because `ADR-shared-…` reads as shared at a glance; area ADRs can declare `extends: ADR-shared-NNNNN` later.
* Good, because each scope has 99,999 numbers, and there is no limit on the number of areas.
* Bad, because IDs are longer.
* Bad, because when an area is renamed, existing IDs keep the old name; new ADRs use the new name. IDs are never changed once issued.

### Confirmation

Validator rules DDV-ADR-003 (ID format, file name, and `scope` equal to the prefix) and DDV-ADR-004 (unique IDs in the
checkout). Not yet: a collision with an ID on the base branch.

## Pros and Cons of the Options

### Five-digit numeric bands (0xxxx shared, 1xxxx and up per area)

* Good, because short numeric IDs; the band shows the scope.
* Bad, because the shared band holds 10,000 IDs and then collides with the next band; at most nine areas; a split or renamed area keeps misleading numbers (author, first review round).

### One global sequence (`ADR-00042`) with the scope only in front matter

* Good, because no ceiling; renaming an area never touches IDs.
* Bad, because the ID no longer shows whether a decision is shared, which the author asked for.

### Placeholder IDs replaced at merge

* Good, because authors never handle collisions.
* Bad, because needs a bot rewriting citations on the protected branch, and stacked PRs citing a placeholder break (second review round).

## More Information

Decided by the author on 2026-11-28, replacing a first design of five-digit numeric bands (0xxxx shared, 1xxxx and up per area) after the author noted that the shared band could fill up and collide with the next band. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now, and to fix typos.

Edited at @pigfoot's request (2026-11-30), before the first release: an example scope replaced with general ones.

## Revisit when

Area names change often enough that old prefixes mislead readers, or collisions become frequent.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
