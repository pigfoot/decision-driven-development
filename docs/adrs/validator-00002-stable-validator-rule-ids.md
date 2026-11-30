---
id: ADR-validator-00002
title: "Keep validator rule IDs stable: a rule's meaning never changes under its ID"
status: accepted
scope: validator
applies-to: ["src/**", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-validator-00002: Keep validator rule IDs stable: a rule's meaning never changes under its ID

## Context and Problem Statement

Every validator finding carries a rule ID such as `DDV-ADR-007`. Adopters will refer to these IDs in their CI,
in documentation and in agent instructions, and may later turn individual rules off. The validator spec is a
living document (ADR-shared-00022), so rules will change over time.

## Decision Drivers

* An adopter's reference to a rule ID must keep meaning the same check.
* Rules must be able to change and be retired.
* Agents fix findings by rule ID, so an ID must map to one fix.

## Considered Options

* Stable IDs: a changed rule gets a new ID; a retired ID is never reused
* Versioned IDs (`DDV-ADR-007@2`)
* No IDs; findings identified by message text

## Decision Outcome

Chosen option: "Stable IDs: a changed rule gets a new ID; a retired ID is never reused", because references in
adopters' CI and instructions keep their meaning without carrying a version, and the validator spec lists retired
IDs so readers know what replaced them.

Format: `DDV-<AREA>-<NNN>`, where `<AREA>` is an upper-case word for the kind of file or check (ADR, SPEC, REF,
IDX) and `<NNN>` is three digits counted per area.

### Consequences

* Good, because a rule ID in an adopter's config never silently changes meaning.
* Bad, because tightening a rule means a new ID and a retired one, which adopters must update in their config.

### Confirmation

`test/spec-sync.test.ts` fails when a rule the code reports is missing from the validator spec's Rules table, when a
rule in the table is not reported by the code, or when a retired ID is still in use.

## Pros and Cons of the Options

### Versioned IDs (`DDV-ADR-007@2`)

* Good, because the base ID stays familiar across changes.
* Bad, because every reference must carry a version, and an unversioned reference becomes ambiguous.

### No IDs; findings identified by message text

* Good, because nothing to manage.
* Bad, because message text changes, so adopters and agents cannot refer to a rule reliably.

## More Information

Decided by the author on 2026-11-28; the rule was first written in the validator spec's Design section and moved
here under ADR-shared-00024 (public interface).

## Revisit when

Adopters find retired-and-replaced IDs too disruptive.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
