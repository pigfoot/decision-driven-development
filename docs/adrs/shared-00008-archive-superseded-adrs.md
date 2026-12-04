---
id: ADR-shared-00008
title: "Move superseded and rejected ADRs to archive folders, kept and marked"
status: accepted
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00006]
---

# ADR-shared-00008: Move superseded and rejected ADRs to archive folders, kept and marked

## Context and Problem Statement

ADRs are cited by ID only (ADR-shared-00006). If a superseded file is deleted, its citations point nowhere; if it stays next to the ADRs in force, agents browsing the folder read it.

## Decision Drivers

* Citations by ID must keep resolving.
* Agents browsing `docs/adrs/` should not see superseded decisions.

## Considered Options

* Move the file to `docs/adrs/superseded/` with `status: superseded`, `superseded-by` and a banner
* Keep the file in place, marked, and list it in a separate index section
* Delete superseded files

## Decision Outcome

Chosen option: "Move the file to `docs/adrs/superseded/` with `status: superseded`, `superseded-by` and a banner", because the main folder then holds only decisions in force or proposed, while citations by ID still resolve.

The move happens in the supersede PR. Rejected ADRs follow the same rule in their own folder: a rejected ADR moves
to `docs/adrs/rejected/` with `status: rejected` and `superseded-by: null`. No other subfolder of `docs/adrs/`
holds ADRs.

`superseded-by` names the direct successor, the ADR that replaced this one. When that successor is superseded in
turn, the older archived ADR is not edited: readers and the validator follow the chain of `superseded-by` links,
which must end at an accepted ADR and must not loop.

### Consequences

* Good, because an agent listing `docs/adrs/` sees no superseded or rejected decisions.
* Good, because an archived ADR is never edited again after it is archived.
* Bad, because the validator and the index generator must resolve IDs in three folders.
* Bad, because a reader of an old ADR may follow more than one `superseded-by` link to reach the decision in force.
* Bad, because markdown links that use the old file path break; links between documents should use the ADR ID or be updated in the supersede PR.

### Confirmation

DDV-ADR-010 rejects a superseded ADR outside `docs/adrs/superseded/`, a rejected ADR outside
`docs/adrs/rejected/`, and a `superseded-by` chain that does not end at an accepted ADR or that loops; DDV-REF-003
warns on mentions of a superseded ID outside ADRs, and DDV-REF-004 at an ADR's `depends-on` entry that names one
(ADR-shared-00055).

## Pros and Cons of the Options

### Keep the file in place, marked, and list it in a separate index section

* Good, because paths never change, so file links stay valid.
* Bad, because superseded files sit beside the ADRs in force, where agents listing the folder read them.

### Delete superseded files

* Good, because smallest folder.
* Bad, because iD citations point nowhere and history is only in git.

## More Information

Decided by the author in the explore session (2026-11-28), choosing an archive folder over Claude's proposal to keep files in place. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Two points were settled on 2026-11-29 (proposed by Claude, accepted by @pigfoot) after a review of the validator
spec found the validator deciding them on its own (an EGM review of the validator spec on 2026-11-29, not kept in the
repository; finding R6):

* Rejected ADRs: `docs/adrs/rejected/` was chosen over keeping them in `docs/adrs/`, which would contradict the
  outcome that the main folder holds only decisions in force or proposed, and over sharing `docs/adrs/superseded/`,
  whose name would mislabel them.
* `superseded-by`: the direct successor was chosen over always naming the decision currently in force, which an
  earlier validator draft required without a source in this ADR; that rule forces an edit to every archived ADR in
  a chain each time a decision is superseded, while the chain rule needs no edits to archived files.

## Revisit when

Agents still pick up archived ADRs as rules in force.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, clarifying: names DDV-REF-003 and DDV-REF-004, which replace the retired DDV-REF-002, and
  adds `depends-on` (ADR-shared-00055); the rule is unchanged. Entries from the decision text and premises decided by
  @pigfoot on 2026-12-04.
