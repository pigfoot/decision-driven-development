---
id: ADR-shared-00019
title: "Write the toolkit in TypeScript, developed with Bun"
status: accepted
scope: shared
applies-to: ["package.json", "src/**", "test/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00018]
---

# ADR-shared-00019: Write the toolkit in TypeScript, developed with Bun

## Context and Problem Statement

The toolkit needs a CLI (`bunx @decision-driven/dd-dev init`), a validator that runs in CI, and a review job. It must be easy to install for adopters on macOS, Linux and Windows. The author's default for JavaScript and TypeScript work is Bun. OpenSpec, which ADR-shared-00018 ships a schema for, is written in TypeScript.

## Decision Drivers

* The author's default tooling (Bun).
* The `bunx @decision-driven/dd-dev init` entry point.
* Same language as OpenSpec (ADR-shared-00018).
* Works on macOS, Linux and Windows.

## Considered Options

* TypeScript, developed and tested with Bun
* Go or Rust, shipped as a single binary
* Python

## Decision Outcome

Chosen option: "TypeScript, developed and tested with Bun", because it matches the author's default tooling and the `bunx` entry point, keeps the code in the same language as OpenSpec, and needs no compile step per platform.

### Consequences

* Good, because one language covers the CLI, the validator and the review job.
* Good, because the published package also runs under Node (`npx @decision-driven/dd-dev`), as the author decided on 2026-11-28: shipped code uses only Node-compatible APIs (no `Bun.file`, `Bun.$` and similar); Bun is the development, test and build tool.
* Bad, because adopters need a JavaScript runtime (Bun or Node), and CI must test under both.
* Bad, because a single-binary install (Go or Rust) is not available.

### Confirmation

CI builds with Bun and runs the tests, the bundled CLI under both Bun and Node included, on Linux, macOS and Windows
(`.github/workflows/ci.yml`, `test/bundle.test.ts`).

## Pros and Cons of the Options

### Go or Rust, shipped as a single binary

* Good, because single binary with no runtime to install.
* Bad, because differs from the author's tooling and from OpenSpec's language; a build per platform.

### Python

* Good, because widely known.
* Bad, because no `bunx` entry point, packaging friction for adopters, and a different language from OpenSpec.

## More Information

Decided by the author on 2026-11-28. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

Adopters regularly cannot install Bun or Node, or the validator's start-up time in CI becomes a problem.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
