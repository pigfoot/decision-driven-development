---
id: ADR-shared-00006
title: "Cite ADRs by ID without version pins; handle drift with an impact list, guard tests and one issue per change of decision"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 4
superseded-by: null
depends-on: [ADR-shared-00005, ADR-shared-00010, ADR-shared-00033, ADR-shared-00035, ADR-shared-00055]
---

# ADR-shared-00006: Cite ADRs by ID without version pins; handle drift with an impact list, guard tests and one issue per change of decision

## Context and Problem Statement

When a decision is revised or superseded, specs, tests and code built on the old text can drift. Pinning specs to ADR revisions (`ADR-x@r2`) blocks unrelated work and slows development.

## Decision Drivers

* Unrelated PRs must not be slowed (author's speed goal).
* Drift must be caught where code that breaks the new rule exists.
* A spec changes only in its own step, so a spec that lags behind a newer decision needs a defined way to catch up
  (ADR-shared-00010, ADR-shared-00035; the goal of the
  [mid-flow decisions brief](../designs/mid-flow-decisions/brief.md)).

## Considered Options

* No pins; impact list and guard tests in the revision PR, one tracked issue per revision after merge
* Whole-ADR version pins in specs
* Clause-level pins
* Content-hash pins

## Decision Outcome

Chosen option: "No pins; impact list and guard tests in the revision PR, one tracked issue per revision after merge", because only the revision PR carries extra work and no other PR is blocked, which serves the goal of faster delivery.

The impact list is generated from direct citations, including the ADRs that list the ADR in `depends-on` (ADR-shared-00055), specs that cite the ADR, `applies-to` globs and earlier commits that cite the ADR. After merge it is recomputed and one GitHub issue is opened, owned by the revision author. The chosen option keeps its r1 wording; since r2 the issue also covers supersedes, as below.

A supersede gets the impact list and the issue, not guard-test changes. The pull request that accepts the superseding
ADR carries the impact list of the superseded one (every change to a decision produces an impact list,
ADR-shared-00005); after merge, one issue tracks moving the specs that still cite it and revising the ADRs that still
list it in `depends-on`, owned by the person who authored that pull request (an agent drafts the issue, a person opens
it).

When an ADR and a spec conflict, the ADR in force wins: it sets the direction of the migration, which a spec pull
request makes. While a spec cites a superseded ADR, the build step follows the spec's active behaviours until that
pull request merges, because tests cite behaviours (ADR-shared-00033) and building from the ADR would skip the spec
(ADR-shared-00010). When the build step meets the warning that a spec in the area it changes cites a superseded ADR,
it stops and asks a person whether to move the spec first.

### Consequences

* Good, because ordinary PRs are not slowed.
* Good, because old code that breaks a testable decision fails CI inside the revision PR.
* Good, because the specs that cite a superseded ADR, and the ADRs that list it in `depends-on`, are tracked by one
  issue.
* Good, because nothing is built from a decision that its spec has not caught up with.
* Bad, because code that cites nothing and is not covered by a guard test can drift unnoticed.
* Bad, because issues opened per revision or supersede can be left open.
* Bad, because work in an area whose spec lags waits for a person's answer.

### Confirmation

None yet. Intended: a substantive revision PR, and a PR that accepts a superseding ADR, must include the generated impact list; a substantive revision PR also changes the guard tests named in the ADR's Confirmation section, or marks the decision not testable. A spec that still cites a superseded ADR is visible through DDV-REF-003 (ADR-shared-00010), and an ADR that lists one in `depends-on` through DDV-REF-004 (ADR-shared-00055); the `ddd-build` skill says to stop on it, which is not checked.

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

Revision 2 (substantive, 2026-12-04): @pigfoot decided in the [mid-flow decisions explore
step](../designs/mid-flow-decisions/brief.md) (2026-12-03), on Claude's recommendation, that the issue also covers
supersedes and is opened by the supersede pull request's author, and that the build step follows a lagging spec's
active behaviours and asks before going on; "the ADR in force wins" is reworded to say it sets the direction of the
migration. Added by Claude, not asked for: the impact list on a supersede pull request (from ADR-shared-00005), the new
driver, the new Consequences, the Confirmation text and the new Revisit-when trigger. What else a supersede pull
request may change is still open (the brief's next steps).

Revision 3 (substantive, 2026-12-04): added by Claude, not asked for, with ADR-shared-00055, which gives ADRs a
`depends-on` list. Direct citations include those entries, and the issue after a supersede also tracks the ADRs that
still list the superseded ADR. Accepted by @pigfoot on 2026-12-04, together with ADR-shared-00055. What else a
supersede pull request may change is still open.

## Revisit when

Drift found after release traces back to revisions or supersedes whose issues stayed open, or the build step often
stops on specs that lag.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, substantive: a supersede pull request carries the impact list and the issue after merge also covers
  supersedes; "the ADR in force wins" sets the direction of the migration; while a spec cites a superseded ADR, the
  build step follows the spec's active behaviours and asks; title, Context, a driver, consequences, Confirmation and
  Revisit when updated. Proposed by Claude; accepted by @pigfoot on 2026-12-04.
* r3, 2026-12-04, substantive: direct citations in the impact list include the ADRs that list the ADR in `depends-on`
  (ADR-shared-00055), and the issue after a supersede also tracks those ADRs; a consequence updated. Proposed by
  Claude; accepted by @pigfoot on 2026-12-04.
* r4, 2026-12-04, clarifying: names DDV-REF-003 and DDV-REF-004, which replace the retired DDV-REF-002, and
  adds `depends-on` (ADR-shared-00055); the rule is unchanged. Entries from the decision text and premises decided by
  @pigfoot on 2026-12-04.
