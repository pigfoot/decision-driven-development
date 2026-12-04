---
id: ADR-shared-00021
title: "Give specs front matter with title, owner and cited decisions; a spec is approved when it merges"
status: accepted
scope: shared
applies-to: ["docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-shared-00004, ADR-shared-00006, ADR-shared-00010, ADR-shared-00024]
---

# ADR-shared-00021: Give specs front matter with title, owner and cited decisions; a spec is approved when it merges

## Context and Problem Statement

The workflow gate (ADR-shared-00010) says a spec cites an ADR only once it is accepted, and behaviour changes must
cite a spec. The validator therefore needs to read which ADRs a spec builds on, and needs a rule for when a spec counts
as approved. The first spec (`docs/specs/validator/spec.md`) introduced a front-matter format; this records it.

## Decision Drivers

* The validator must find a spec's cited ADRs without parsing prose.
* Approval should work the same way as for ADRs: what is on the base branch counts (ADR-shared-00004).
* As few fields to maintain as possible.

## Considered Options

* Front matter with `title`, `owner` and `decisions`; no status field; a spec is approved when its PR merges
* Front matter with a `status` field (draft, approved)
* No front matter; cited ADRs found in the text

## Decision Outcome

Chosen option: "Front matter with `title`, `owner` and `decisions`; no status field; a spec is approved when its
PR merges", because the validator reads the cited ADRs from one list, and approval follows the same rule as ADRs
(the base branch is the record), with no status to keep in step.

`decisions` lists ADR IDs only, without versions (ADR-shared-00006). Every ADR mentioned outside code in the spec's
`## Choices` section (ADR-shared-00024) is listed in `decisions`, so the gate "cites an ADR only once it is
accepted" also covers the choices the spec rests on. Other ADR mentions in the text, outside Choices, are allowed and
are checked only for existence (validator rule DDV-REF-001).

### Consequences

* Good, because a spec on the base branch is approved by definition, and an open PR is a draft.
* Good, because the gate "cites an ADR only once it is accepted" is a simple list check.
* Bad, because a spec cannot be merged for discussion without counting as approved; discussion happens in the PR.
* Bad, because the Choices section cannot mention a proposed or rejected ADR in passing; such remarks move out
  of Choices.

### Confirmation

Validator rules DDV-SPEC-001, DDV-SPEC-007, DDV-SPEC-008 and DDV-SPEC-006, which reports an ADR cited in Choices but
missing from `decisions` (`docs/specs/validator/spec.md`).

## Pros and Cons of the Options

### Front matter with a `status` field (draft, approved)

* Good, because an unapproved spec could be merged and discussed on the main branch.
* Bad, because one more field to maintain, and approval would no longer follow the base-branch rule used for ADRs (author's choice).

### No front matter; cited ADRs found in the text

* Good, because nothing extra to write.
* Bad, because the validator cannot tell a decision the spec builds on from one it only mentions.

## More Information

Decided by the author on 2026-11-28 while reviewing the first spec (no status field; approval by merge). The front-matter fields were proposed by Claude.

The rule that every ADR cited in Choices is listed in `decisions` was added on 2026-11-29 (proposed by Claude,
accepted by @pigfoot). It closes a gap a review of the validator spec found: a Choices bullet could cite a proposed,
rejected or superseded ADR and pass, because only `decisions` was
checked for status (an EGM review of the validator spec on 2026-11-29, not kept in the repository; item A4).

## Revisit when

Teams regularly need to merge specs before they are approved.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, clarifying: the gate is worded as in ADR-shared-00010 revision 2, and the Confirmation names
  DDV-SPEC-007 and DDV-SPEC-008, which replaced DDV-SPEC-002; the rule is unchanged. Proposed by Claude; accepted by
  @pigfoot on 2026-12-04.
* r3, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
