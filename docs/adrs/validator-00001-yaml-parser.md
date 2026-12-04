---
id: ADR-validator-00001
title: "Parse front matter with the yaml package, keeping line and column positions"
status: accepted
scope: validator
applies-to: ["package.json", "src/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00009, ADR-shared-00020]
---

# ADR-validator-00001: Parse front matter with the yaml package, keeping line and column positions

## Context and Problem Statement

The validator reports each violation as `file:line` (ADR-shared-00009). The schema library (ADR-shared-00020)
gives a field path, so the YAML parser must map that path back to a line and column in the front matter. Dates
such as `2026-11-28` must stay strings so they can be described in JSON Schema.

## Decision Drivers

* Map a field path to the line and column of its key or value.
* Detect duplicate keys.
* Keep unquoted dates as strings.
* Maintained, and runs under Node and Bun.

## Considered Options

* `yaml` (eemeli/yaml) with `parseDocument` and a `LineCounter`
* gray-matter (with js-yaml)

## Decision Outcome

Chosen option: "`yaml` (eemeli/yaml) with `parseDocument` and a `LineCounter`", because `doc.getIn(path, true)`
returns the node for a field path, `node.range` plus `lineCounter.linePos()` give its line and column,
`uniqueKeys` rejects duplicate keys, and the default YAML 1.2 core schema keeps unquoted dates as strings
(`docs/spikes/2026-11-28-schema-library.md`).

### Consequences

* Good, because every validator error can name the exact line.
* Bad, because the front-matter block's offset must be added to each line (for example +1 for the opening `---`).
* Bad, because it is a new runtime dependency (about 36 KB gzip bundled).

### Confirmation

`test/rules.test.ts` asserts the reported line and column for a wrong value, an unknown key and a missing key
(BHV-validator-007, -009 and others).

## Pros and Cons of the Options

### gray-matter (with js-yaml)

* Good, because it is a common front-matter loader.
* Bad, because it was last modified in 2023-07 and pins `js-yaml ^3`, and it returns plain objects without
  positions.

## More Information

Decided by the author on 2026-11-28 together with ADR-shared-00020.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

The `yaml` package stops being maintained or a faster parser with positions becomes available.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
