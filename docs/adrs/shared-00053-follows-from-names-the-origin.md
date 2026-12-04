---
id: ADR-shared-00053
title: "Name a follow-up ADR's origin in an optional follows-from front matter list, and warn when a change touches a spec that cites an ADR with a proposed follow-up"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "docs/specs/**", "schema/**", "src/**", "test/**", "docs/guide/**"]
decision-makers: ["@pigfoot"]
revision: 4
superseded-by: null
depends-on: [ADR-shared-00024, ADR-shared-00055, ADR-validator-00006]
---

# ADR-shared-00053: Name a follow-up ADR's origin in an optional follows-from front matter list, and warn when a change touches a spec that cites an ADR with a proposed follow-up

## Context and Problem Statement

A question about an accepted ADR can come up in a later step. In the
[small-models spike](../spikes/2026-12-02-small-models-long-sessions.md), an accepted ADR changed todo item ids from
numbers to random ids and left open what happens to items already stored with numeric ids. gpt-6.2-sol drafted an ADR
for it and stopped at build-3 in all four runs with the skills and a session per step (probe 3); Claude Sonnet 5.5
stopped at the spec or spec-change step in five runs and asked about choices left open, the stored ids among them
(probe 8). When the answer needs an ADR of its own ([ADR-shared-00024](shared-00024-when-a-choice-needs-an-adr.md)),
that ADR is a *follow-up*, and the ADR whose question it answers is its *origin*. Nothing links the two today, so a
spec can be changed on the origin while the follow-up is undecided, and nothing tells its author.

ADR front matter accepts no key outside its schema (`schema/adr-front-matter.schema.json`, DDV-ADR-002), and
[ADR-shared-00001](shared-00001-madr-full-template.md) lists the allowed keys, so a stored link is a schema change and
a public interface.

## Decision Drivers

* An accepted ADR is not edited to record later work about it; each file records only its own state.
* Whoever changes a spec on an ADR is told when that ADR has an undecided follow-up.
* A check in CI tells them, not only skill text: the spike showed agents do not always follow skill text.
* Existing ADRs and adopters' repositories need no migration.
* The link means "raised by", not "mentions".
* A pull request that only adds a proposed follow-up is not blocked by its own warning.

## Considered Options

* A `follows-from` list on the follow-up; reverse views computed
* A list of follow-ups in the origin (in More Information, or in both files, as `adr link` in adr-tools writes)
* A `blocks` field on the proposed ADR, naming the work it holds up
* No stored link: the spec step searches for proposed ADRs and issues that mention the ADR
* A link derived from any mention of the ADR's ID in another ADR

## Decision Outcome

Chosen option: "A `follows-from` list on the follow-up; reverse views computed", because it stores the link once, in
the file whose state it describes, leaves accepted ADRs unchanged, and gives the validator a precise link to check.

* **The key.** `follows-from` is an optional front matter key: a non-empty list of distinct ADR IDs, the origins of
  this ADR. An ADR without it follows from no other, so existing ADRs need no change, as with the optional `consulted`
  and `informed`. DDV-ADR-002 checks that each entry has the form of an ADR ID and keeps its rule ID, as DDV-CFG-002
  did when the config schema gained `test-files`; DDV-REF-001, which reads front matter too, reports an entry that
  names no existing ADR. The ADR template does not carry the key; the `ddd-decide` skill says when to add it.
* **Entries record history.** While the follow-up is proposed, its entries may be edited, for example to name the
  successor when its origin is superseded and the question still applies. Once the follow-up is accepted, its entries
  are never changed: they say which ADR raised the question.
* **Any status.** An entry may name an ADR of any status. A follow-up that names itself, or two that name each other,
  is not checked: no view reads the link more than one step deep.
* **Reverse views are computed, never stored.** The origin is never edited to record its follow-ups. This ADR adds one
  computed view, the warning below.
* **The warning.** A new validator rule that compares a change with its base, and so runs only with `--base`
  (ADR-validator-00006), warns at each spec file the change adds or modifies whose `decisions` list an ADR that a
  proposed ADR names in `follows-from`. It names the follow-up. Statuses are read from the checked files, as
  DDV-SPEC-007 reads them. The warning ends when the follow-up is accepted or rejected. A team that wants it to block
  uses `--strict`.
* **A superseded origin.** An entry of an accepted follow-up records which ADR raised the question, so it never warns,
  whatever the status of the ADR it names. An entry of a proposed follow-up that names a superseded ADR warns, because
  it may still be edited to name the successor ([ADR-shared-00055](shared-00055-depends-on-lists-what-a-decision-rests-on.md)).
  If the follow-up's decision also rests on its origin, the follow-up lists the origin in `depends-on`, and that entry
  warns when the origin is superseded.

The rule ID and the wording of the warning belong to the validator spec.

### Consequences

* Good, because accepted ADRs are never edited to record their follow-ups.
* Good, because a spec change on an ADR with an open follow-up is told by a check, not only by skill text; a build
  pull request that makes behaviours `active` in such a spec changes it too, and is told as well.
* Good, because the pull request that adds a proposed follow-up changes no spec, so its own warning does not fire,
  even under `--strict`; the follow-up can merge as proposed and reach every later spec change.
* Good, because no existing ADR needs a migration, and the index does not change.
* Bad, because it is a schema change: a validator older than the change rejects an ADR that has the key (DDV-ADR-002).
  Adopters' CI runs the dd-dev version pinned on the base (ADR-shared-00047, ADR-shared-00049), so the pull request
  that upgrades dd-dev merges before the first one that adds the key.
* Bad, because the warning depends on the author adding the key, which is skill text like the rejected "no stored
  link" option; the difference is that once the key is there, CI checks it.
* Bad, because without `--strict`, which the CI setups of ADR-shared-00049 do not pass, a warning exits 0, and what
  happens next depends on the skills; ADR-shared-00010 rejected warn-only gates because warnings get ignored.
* Bad, because the warning sees a follow-up only where its file is: on the base once merged as proposed, or in the
  branch that adds it. A follow-up kept on an unmerged branch warns no one else.
* Bad, because a validator run without `--base`, such as a local one, does not report it.
* Bad, because accepted follow-ups are not listed anywhere; finding them means searching for the key.

### Confirmation

DDV-ADR-002 checks the key and the form of its entries, DDV-REF-001 that each entry names an ADR, and DDV-SPEC-009
gives the warning, each with behaviours in the validator spec. Whether a follow-up carries the key, and that an
accepted one's entries do not change, is checked by review.

## Pros and Cons of the Options

### A list of follow-ups in the origin (in More Information, or in both files, as `adr link` in adr-tools writes)

* Good, because a reader of the origin sees its follow-ups in the file itself, with no tool.
* Good, because the More Information form needs no schema change.
* Bad, because every follow-up added or decided edits an accepted ADR; in the spike agents edited accepted ADRs
  without a revision (finding 5).
* Bad, because the list is a second copy of what the follow-ups record, and the two drift apart.
* Bad, because a link in body text is prose the validator cannot read reliably.

### A `blocks` field on the proposed ADR, naming the work it holds up

* Good, because it states directly what waits for the decision.
* Bad, because it costs what `follows-from` costs (a schema change, validator pull requests, skill text), while the
  blocked item can state the link itself.
* Bad, because it enables no check that catches the failure seen in the spike, a spec changed on a decision with an
  open question.
* Bad, because the work it would name, often a spec change not yet written, may not exist when the follow-up is
  drafted, while the origin always does.

### No stored link: the spec step searches for proposed ADRs and issues that mention the ADR

* Good, because it needs no schema change and no validator work.
* Bad, because it depends on the agent following the skill at every spec step, and nothing checks it in CI.

### A link derived from any mention of the ADR's ID in another ADR

* Good, because it needs no schema change and finds links in existing ADRs.
* Bad, because a mention does not mean "raised by": ADRs cite each other as reasons, so the warning would fire on specs
  whose decisions have no open question.

## More Information

Decided by @pigfoot on 2026-12-03 in the explore step ([mid-flow decisions brief](../designs/mid-flow-decisions/brief.md),
"Decisions" and "Alternatives weighed"): a follow-up names its origin in front matter as `follows-from: [ADR-…]`;
reverse views are computed; the origin is never edited to record what followed from it. @pigfoot rejected listing the
follow-ups in the origin's More Information, a `blocks` field (the blocked item can state the link itself, and it
enables no check that catches the spike's failure), a link derived from mentions, and the spec step's search without
a stored link as the main mechanism (kept for issues, which the validator cannot read).

Proposed by Claude and accepted by @pigfoot on 2026-12-04, after the reviews of the drafts, together with the four points
where the draft differed from what @pigfoot had agreed to earlier that day (the warning only with `--base`, no index
change, DDV-ADR-002 checking entry form, entries editable only while proposed):

* The key is optional; without it an ADR follows from no other.
* Its form (a non-empty list of distinct IDs, checked by DDV-ADR-002, which keeps its ID), and that DDV-REF-001 is
  enough for existence.
* That entries may be edited while the follow-up is proposed and never after, that they may name an ADR of any status,
  and that self-reference and loops are not checked.
* The warning while the follow-up is proposed, and that `--strict` makes it block. The brief proposed both.
* Added by Claude, not asked for: the warning as a rule that runs only with `--base`, at specs the change adds or
  modifies, so that the follow-up's own pull request passes under `--strict`.
* That the index does not change. The brief had proposed index views of open follow-ups; Claude dropped them because
  the warning already reaches the spec author, and the index lists proposed ADRs.
* That a superseded origin is left to the brief's item 5 rather than exempted from DDV-REF-002, which would need a
  new rule ID (ADR-validator-00002); revision 2 settles it (ADR-shared-00055).
* The variant of the first rejected option that writes the link into both files, as adr-tools does, and the last Bad
  line of the `blocks` option.
* The template does not carry the key; `ddd-decide` says when to add it.

Kept as one decision, not split into the key and the warning: the key exists for the warning; a key with no check is
the cost the `blocks` option was rejected for.

Alternatives for the parts, weighed by Claude:

* **An error, with `--base`, when a change adds a citation of an ADR that has a proposed follow-up,** as
  ADR-shared-00010 does for a superseded ADR. It would be a hard gate, but it adds a gate, which belongs in
  ADR-shared-00010 (ADR-shared-00005), and no spike run is evidence that a warning is ignored here. Not chosen now;
  teams get the same effect with `--strict`, and the gate can be proposed as a revision of ADR-shared-00010.
* **The warning at every spec that cites the origin, also without `--base`.** Simpler, but under `--strict` the pull
  request that adds the follow-up would fail whenever a spec cites its origin, and so would every unrelated pull
  request; one rule would also report less with `--base` than without it, which ADR-validator-00006 does not provide
  for. Not chosen.
* **The warning following the supersede chain from a superseded origin to the ADR in force.** It would keep warning
  after a spec moves to the successor, but it guesses that the question still applies; editing the proposed follow-up
  states it. Not chosen.
* **A required key with `[]` for no origin,** as `superseded-by` is required with `null`. Not chosen: being superseded
  is a state every ADR has, but most ADRs follow from none, and a required key would need a migration of every ADR.
* **An index section or columns for open follow-ups.** Not chosen now; see Revisit when.

ADR-shared-00005 rejected an `amends` link in front matter because the amended ADR's body stays stale. A follow-up
decides a new question and leaves the origin's decision unchanged, so the origin's body stays current
([brief](../designs/mid-flow-decisions/brief.md), Findings).

Prior art: the MADR 4.0.0 template's front matter has no key that links ADRs
([template](https://github.com/adr/madr/blob/4.0.0/template/adr-template.md)); adr-tools' `adr link SOURCE LINK
TARGET REVERSE-LINK` writes the link as body text into both records
([adr-link](https://github.com/npryce/adr-tools/blob/master/src/adr-link)).

This ADR needs a substantive revision of ADR-shared-00001, whose Decision Outcome lists the front matter keys, in the
same pull request that accepts it.

Revision 2 (substantive, 2026-12-04): ADR-shared-00055 decides item 5 of the brief for `follows-from` entries. An
accepted follow-up's entries never warn; a proposed follow-up's entry that names a superseded ADR still warns, so that
it is edited to name the successor (found in the review of ADR-shared-00055's first draft). Proposed by Claude;
accepted by @pigfoot on 2026-12-04, together with ADR-shared-00055.

## Revisit when

* A follow-up merged without the key is found after its origin's spec changed.
* A team using `--strict` reports that open follow-ups block spec changes for more than a week at a time.
* Readers ask for the follow-ups of an ADR to be listed, in the index or elsewhere.

## Revisions

* r1, 2026-12-04, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-04.
* r2, 2026-12-04, substantive: an accepted follow-up's `follows-from` entries never warn, and a proposed follow-up's
  entry that names a superseded ADR warns, as ADR-shared-00055 decides for item 5 of the brief; the Bad consequence and
  the Revisit-when trigger about item 5 are removed. Proposed by Claude; accepted by @pigfoot on 2026-12-04.
* r3, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
* r4, 2026-12-04, clarifying: the Confirmation names the rules now built; the rule is unchanged. Proposed by
  Claude; accepted by @pigfoot on 2026-12-04.
