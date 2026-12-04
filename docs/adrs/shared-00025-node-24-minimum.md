---
id: ADR-shared-00025
title: "Support Node 24 and later"
status: accepted
scope: shared
applies-to: ["package.json", "src/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00019]
---

# ADR-shared-00025: Support Node 24 and later

## Context and Problem Statement

The published package runs under Node as well as Bun (ADR-shared-00019), so it must state the oldest Node version
it supports (`engines`). Adopters rely on this, so it is a public interface (ADR-shared-00024). On 2026-11-28 the
Node release schedule lists Node 26 as Active LTS (until 2029-04-30), Node 24 in maintenance until 2028-04-30,
Node 22 in maintenance until 2027-04-30, and Node 20 out of support.

## Decision Drivers

* Cover the Node versions adopters are likely to run.
* Do not commit to a version that leaves support before the toolkit is widely used.
* Keep the CI test matrix small.
* Type checking should catch APIs newer than the minimum.

## Considered Options

* Node 24 and later
* Node 22 and later
* Node 26 and later

## Decision Outcome

Chosen option: "Node 24 and later", because it covers both supported LTS lines that will outlive the toolkit's
first releases, while dropping Node 22, which leaves support on 2027-04-30.

`package.json` declares `"engines": { "node": ">=24" }`, and `@types/node` is pinned to the 24 line so the type
check rejects APIs that Node 24 lacks.

### Consequences

* Good, because CI tests two Node lines (24 and 26) plus Bun.
* Bad, because adopters still on Node 22 must upgrade or run the toolkit with Bun.

### Confirmation

CI runs the tests, the bundled CLI included, under Node 24 and Node 26 (`.github/workflows/ci.yml`).

## Pros and Cons of the Options

### Node 22 and later

* Good, because it covers every supported LTS line today.
* Bad, because Node 22 leaves support on 2027-04-30, adds a CI line, and is not installed locally to verify.

### Node 26 and later

* Good, because only the Active LTS has to be supported.
* Bad, because adopters on Node 24, still supported until 2028-04-30, could not use the toolkit.

## More Information

Decided by the author on 2026-11-28 from the Node release schedule (nodejs/Release `schedule.json`).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

Node 24 leaves support (2028-04-30), or adopters ask for an older version.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
