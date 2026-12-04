---
id: ADR-shared-00020
title: "Validate front matter, verdict records and config with Zod 4"
status: accepted
scope: shared
applies-to: ["package.json", "src/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00019]
---

# ADR-shared-00020: Validate front matter, verdict records and config with Zod 4

## Context and Problem Statement

The validator checks ADR front matter (ADR-shared-00001), the review job writes verdict records
(ADR-shared-00013), and the CLI reads a config file. One schema library should define all three, give TypeScript
types, report every violation with a field path so the validator can map it to a line, and export JSON Schema so
editors and other tools can reuse the same definitions. The package runs under Bun and Node (ADR-shared-00019).

## Decision Drivers

* Report all violations in one run, each with a precise field path and a stable code that maps to a rule ID.
* TypeScript types inferred from the schema.
* JSON Schema export for a published `schema.json`.
* Runs under Node and Bun; small start-up cost for `bunx` / `npx`.
* Maturity: maintenance, adoption, few breaking major releases.

## Considered Options

* Zod 4 (full API)
* Valibot with its official JSON Schema converter
* ArkType 2
* TypeBox 1
* Ajv with JSON Schema and json-schema-to-ts
* Effect Schema

## Decision Outcome

Chosen option: "Zod 4 (full API)", because it ties with Valibot on types, error paths, JSON Schema export and
Standard Schema support, has far wider adoption and no major release since 2025-07, and builds JSON Schema export
in rather than through a second package (`docs/spikes/2026-11-28-schema-library.md`).

`schema.json` is generated at build time, and dependencies are bundled into the published file, so `npx` does not
download Zod's tarball and the CLI never loads the export code at run time.

### Consequences

* Good, because one definition yields types, validation and JSON Schema.
* Good, because its error paths are key arrays that map directly to YAML nodes.
* Bad, because its validate-only bundle is about 25 KB gzip against Valibot's 2.3 KB; start-up cost was not
  measurable once bundled.
* Bad, because it is a new runtime dependency.

### Confirmation

The front-matter schemas are Zod schemas; `bun run schema:check`, in CI and in `bun run build`, fails when a generated
JSON Schema file differs from the committed one, and `test/bundle.test.ts` checks that the package has no runtime
dependencies.

## Pros and Cons of the Options

### Valibot with its official JSON Schema converter

* Good, because it has the smallest bundle (2.3 KB gzip) and the fastest start.
* Bad, because JSON Schema export needs a second package whose default target (draft-07) must be overridden.
* Bad, because adoption is about one thirteenth of Zod's.

### ArkType 2

* Good, because JSON Schema export is built in.
* Bad, because version 3 is in release candidate, so adopting 2.x means an early migration.
* Bad, because it added about 59 ms of start-up time in the local test.

### TypeBox 1

* Good, because the schema is JSON Schema already.
* Bad, because it is ESM only, needs TypeScript 6 or 7, and supports Standard Schema only through an example.

### Ajv with JSON Schema and json-schema-to-ts

* Good, because it is the most widely used JSON Schema validator.
* Bad, because type inference needs json-schema-to-ts, last published in 2024-08, and all errors are reported
  only with `allErrors`.

### Effect Schema

* Good, because it is a complete, typed schema system.
* Bad, because its package is very large (12 MB tarball) for a CLI.

## More Information

Decided by the author on 2026-11-28 after the schema library spike.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

Bundle size or start-up time becomes a problem for adopters, or Zod releases a breaking major version.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
