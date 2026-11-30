---
id: ADR-shared-00006
title: "Cite ADRs by ID without version pins; handle drift with an impact list, guard tests and one issue per revision"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00006: Cite ADRs by ID without version pins; handle drift with an impact list, guard tests and one issue per revision

## Context and Problem Statement

When a decision is revised, specs, tests and code built on the old text can drift. Pinning specs to ADR revisions (`ADR-x@r2`) blocks unrelated work and slows development.

## Decision Drivers

* Unrelated PRs must not be slowed (author's speed goal).
* Drift must be caught where code that breaks the new rule exists.

## Considered Options

* No pins; impact list and guard tests in the revision PR, one tracked issue per revision after merge
* Whole-ADR version pins in specs
* Clause-level pins
* Content-hash pins

## Decision Outcome

Chosen option: "No pins; impact list and guard tests in the revision PR, one tracked issue per revision after merge", because only the revision PR carries extra work and no other PR is blocked, which serves the goal of faster delivery.

The impact list is generated from direct citations, specs that cite the ADR, `applies-to` globs and earlier commits that cite the ADR. After merge it is recomputed and one GitHub issue is opened, owned by the revision author. When an ADR and a spec conflict, the ADR in force wins.

### Consequences

* Good, because ordinary PRs are not slowed.
* Good, because old code that breaks a testable decision fails CI inside the revision PR.
* Bad, because code that cites nothing and is not covered by a guard test can drift unnoticed.
* Bad, because issues opened per revision can be left open.

### Confirmation

None yet. Intended: a substantive revision PR must include the generated impact list and change the guard tests named in the ADR's Confirmation section, or mark the decision not testable.

## Pros and Cons of the Options

### Whole-ADR version pins in specs

* Good, because records exactly which text a spec followed.
* Bad, because one revision of a shared ADR blocks or marks stale every citing spec, re-pins become rubber stamps (first review round), and development slows (author).

### Clause-level pins

* Good, because smaller blast radius than whole-ADR pins.
* Bad, because clause IDs to maintain and still blocks affected work.

### Content-hash pins

* Good, because no revision-number races.
* Bad, because cI needs full history and normalisation rules; blind re-locks and lock-file conflicts.

## More Information

Decided by the author in the explore session (2026-11-28). Background: [concept brief](../designs/dd-dev/concepts_brief.md).

## Revisit when

Drift found after release traces back to revisions whose issues stayed open.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
