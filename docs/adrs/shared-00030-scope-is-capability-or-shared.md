---
id: ADR-shared-00030
title: "Scope an ADR to the capability it applies to, or to shared when it applies across capabilities"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00003, ADR-shared-00010, ADR-shared-00022, ADR-shared-00023]
---

# ADR-shared-00030: Scope an ADR to the capability it applies to, or to shared when it applies across capabilities

## Context and Problem Statement

ADR-shared-00003 gives every ADR an ID of the form `ADR-<scope>-<NNNNN>`, where `<scope>` is `shared` or an area
name, and ADR-shared-00023 puts feature-level decisions in an area scope. No decision says when a decision is
shared and when it belongs to an area, or where area names come from. As a result every ADR in this repository is
`shared`, including decisions that concern only the validator, and an agent working on one capability cannot find
its decisions by prefix. Specs are already organised by capability, one folder per capability under
`docs/specs/<capability>/` (ADR-shared-00022).

## Decision Drivers

* An agent or person working on one capability finds the decisions that apply only to it by their ID prefix.
* The scope can be checked by the validator, without a separate list of areas to maintain.
* `shared` stays limited to decisions that really apply across capabilities, so it remains readable.
* The first ADR of a new capability is written before its spec (ADR-shared-00010), so the rule must not block it.

## Considered Options

* The scope is the name of the capability the decision applies to (the folder name under `docs/specs/`), or `shared` when it applies to more than one capability or to the repository as a whole
* Free area names chosen by the author, with no check
* Area names listed in the toolkit's config file and checked against that list
* Only `shared`; which files a decision governs is expressed by `applies-to` alone

## Decision Outcome

Chosen option: "The scope is the name of the capability the decision applies to (the folder name under
`docs/specs/`), or `shared` when it applies to more than one capability or to the repository as a whole", because
the capability name already exists, is already lowercase kebab-case (ADR-shared-00022, ADR-shared-00003), and
connects a decision to the spec that builds on it without a second list.

* A decision is `shared` when it constrains more than one capability, the workflow, the document formats, or the
  repository as a whole (language, runtime, licence, CI). Otherwise its scope is its capability.
* The validator warns when a scope other than `shared` names no folder under `docs/specs/`. It is a warning, not an
  error, because a capability's first ADR is accepted before its spec exists.
* A capability-scoped decision that later applies to more capabilities is superseded by a `shared` ADR; IDs never
  change (ADR-shared-00003). A renamed capability keeps its old scope in existing IDs.

### Consequences

* Good, because the prefix tells a reader whether a decision is local to one capability or applies everywhere.
* Good, because the validator can check the scope against the specs folder.
* Bad, because deciding between `shared` and a capability needs judgement, and a decision that grows beyond its
  capability costs a supersede.
* Bad, because a typo in a new capability's scope produces only a warning until its spec exists.

### Confirmation

Validator rule DDV-ADR-012 warns on an ADR whose scope is neither `shared` nor a folder under `docs/specs/`.

## Pros and Cons of the Options

### Free area names chosen by the author, with no check

* Good, because authors can name areas that are not capabilities, such as a team or a component.
* Bad, because nothing catches a typo or two names for one area, and nothing tells an author when to use `shared`.

### Area names listed in the toolkit's config file and checked against that list

* Good, because the check is an error from the first ADR, with no warning period.
* Bad, because the list duplicates the capability folders and must be kept in step with them.

### Only `shared`; which files a decision governs is expressed by `applies-to` alone

* Good, because there is nothing to decide and no supersede when a decision grows.
* Bad, because the scope in the ID carries no information, and ADR-shared-00023's area scopes for feature-level
  decisions are never used.

## More Information

Proposed by Claude on 2026-11-29 after @pigfoot asked whether this repository would only ever use `shared`. Once
accepted, this repository's own ADRs are reclassified and renumbered before the history is squashed (agreed with
@pigfoot on 2026-11-29: nothing has been published yet, so IDs can still change).

## Revisit when

Adopters need scopes that are not capabilities, for example teams or components that span several specs.

## Revisions

* r1, 2026-11-29, initial (proposed by Claude). Accepted by @pigfoot on 2026-11-29.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
