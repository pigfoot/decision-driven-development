---
id: ADR-shared-00013
title: "Bind each review verdict to the git blob IDs of the ADRs and specs it read"
status: accepted
scope: shared
applies-to: [".github/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00006]
---

# ADR-shared-00013: Bind each review verdict to the git blob IDs of the ADRs and specs it read

## Context and Problem Statement

A code PR reviewed against one version of an ADR can merge after the ADR is revised. Without pins (ADR-shared-00006), nothing triggers a new review.

## Decision Drivers

* A verdict judged on old decision text must not merge unnoticed.
* PRs whose decisions did not change should pay nothing.
* There are no version pins to trigger a new review.

## Considered Options

* Record blob IDs in the verdict; a deterministic check compares them at merge
* Re-run review on every push
* No binding

## Decision Outcome

Chosen option: "Record blob IDs in the verdict; a deterministic check compares them at merge", because PRs whose decisions did not change pay nothing, and a stale verdict is caught without a model call.

### Consequences

* Good, because every merged PR records which decision text it was judged against, in a PR comment that lists the ADR and spec blob IDs. The record is not tamper-proof; longer-lived or tamper-evident storage is deferred (see `docs/spikes/2026-11-28-verdict-storage.md`).
* Bad, because needs a merge queue or an up-to-date branch rule; merge queue is available only to organization repositories, so "branch up to date" is the baseline (`docs/spikes/2026-11-28-github-review-and-merge.md`).

### Confirmation

None yet. Intended: revise an ADR while a PR that cites it is open; the merge-time check marks the verdict stale.

## Pros and Cons of the Options

### Re-run review on every push

* Good, because simple.
* Bad, because costs tokens on every push and still misses an ADR change while the PR is idle.

### No binding

* Good, because nothing to build.
* Bad, because stale verdicts merge silently.

## More Information

Proposed by Claude and confirmed by the author (2026-11-28). Background: [concept brief](../designs/dd-dev/concepts_brief.md).

## Revisit when

The spike shows GitHub cannot host the merge-time check.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
