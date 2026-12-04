---
id: ADR-shared-00022
title: "Organise specs by capability: one living spec per capability, identified by its name"
status: accepted
scope: shared
applies-to: ["docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00010, ADR-shared-00011]
---

# ADR-shared-00022: Organise specs by capability: one living spec per capability, identified by its name

## Context and Problem Statement

Behaviour changes must cite a spec (ADR-shared-00010), so specs need a stable identifier. ADRs and specs are
many-to-many: one spec builds on several ADRs and one ADR constrains several specs, linked through the spec's
`decisions` list (ADR-shared-00021). A spec could be numbered like an ADR, numbered per change, or named after the
capability it describes.

## Decision Drivers

* A behaviour change must be able to cite the spec that governs it, with an identifier that does not change.
* An agent must find the current behaviour of a feature in one file, the same principle as ADRs stating the
  decision in force (ADR-shared-00004).
* Specs must not pile up into old and new versions of the same feature.

## Considered Options

* One living spec per capability at `docs/specs/<capability>/spec.md`, identified as `spec:<capability>`
* Numbered folders per change (`docs/specs/001-<name>/`, as in Spec Kit)
* ADR-style IDs (`SPEC-shared-00001`)

## Decision Outcome

Chosen option: "One living spec per capability at `docs/specs/<capability>/spec.md`, identified as
`spec:<capability>`", because the name says which feature it covers, the file always states that feature's
current behaviour, and a later change edits the same spec instead of adding another.

`<capability>` is lowercase kebab-case. An optional `design.md` sits next to the spec (ADR-shared-00011). History
lives in git. A capability that is renamed keeps its folder name unless every citation is updated in the same PR.

### Consequences

* Good, because one file per feature holds its current behaviour, so agents do not read outdated specs.
* Good, because code PRs cite a readable name (`spec:validator`).
* Bad, because a spec that grows over many changes can get long; a separate `design.md` helps.
* Bad, because two features can claim similar names; reviewers must keep capabilities distinct.

### Confirmation

Validator rule DDV-SPEC-004 (spec location).

## Pros and Cons of the Options

### Numbered folders per change (`docs/specs/001-<name>/`, as in Spec Kit)

* Good, because numbers never collide with each other's names and show order.
* Bad, because each change to a feature adds a folder, so old and new specs of the same feature pile up, the problem this toolkit removes for ADRs.

### ADR-style IDs (`SPEC-shared-00001`)

* Good, because the format matches ADR IDs.
* Bad, because the ID does not say which feature the spec covers.

## More Information

Decided by the author on 2026-11-28 after Claude compared OpenSpec (capability folders) and Spec Kit (numbered
feature folders).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

Capabilities are renamed or split often enough that name-based identifiers keep breaking citations.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
