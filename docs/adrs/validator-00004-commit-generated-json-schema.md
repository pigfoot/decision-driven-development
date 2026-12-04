---
id: ADR-validator-00004
title: "Commit the generated JSON Schema files and fail the build when they differ from the Zod schemas"
status: accepted
scope: validator
applies-to: ["schema/**", "src/schema/**", "package.json"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00020]
---

# ADR-validator-00004: Commit the generated JSON Schema files and fail the build when they differ from the Zod schemas

## Context and Problem Statement

The Zod schemas (ADR-shared-00020) define ADR front matter, spec front matter and the validator's JSON output.
Editors, other-language tools and adopters' agents can reuse them as JSON Schema. The JSON output's schema is part
of a public interface (ADR-validator-00003). The generated JSON Schema files can either live in the repository or be
produced only when the package is published. The files are `schema/*.schema.json`, one per schema.

## Decision Drivers

* Editors and tools should be able to read the schemas from the repository without installing the package.
* The JSON Schema must never drift from the Zod source.
* Changes to a public schema should be visible in review.

## Considered Options

* Commit the generated files and fail the build when they differ from what the Zod schemas generate
* Generate them only when publishing the package

## Decision Outcome

Chosen option: "Commit the generated files and fail the build when they differ from what the Zod schemas
generate", because tools can read the schemas straight from the repository, a schema change shows up as a diff
in the PR, and the build check stops drift.

### Consequences

* Good, because a change to a public schema is reviewed as a visible diff.
* Bad, because a contributor who changes a Zod schema must regenerate and commit the files in the same PR.

### Confirmation

`bun run schema:check`, run in CI and by `bun run build`, fails when a generated schema differs from the committed file.

## Pros and Cons of the Options

### Generate them only when publishing the package

* Good, because the repository holds no generated files.
* Bad, because people without the package cannot read the schemas, and schema changes are not visible in PR diffs.

## More Information

Decided by the author on 2026-11-28; first listed as pending in the validator spec's Choices section.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

The generated files cause frequent merge conflicts.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
