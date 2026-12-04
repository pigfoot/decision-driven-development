---
id: ADR-shared-00055
title: "List the ADRs a decision rests on in a depends-on front matter key checked against its decision text, and in ADRs warn about a superseded ADR only at that key"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "docs/specs/**", "schema/**", "src/**", "test/**", "docs/guide/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-shared-00004, ADR-shared-00006, ADR-shared-00007, ADR-shared-00008, ADR-shared-00021, ADR-shared-00053, ADR-shared-00054]
---

# ADR-shared-00055: List the ADRs a decision rests on in a depends-on front matter key checked against its decision text, and in ADRs warn about a superseded ADR only at that key

## Context and Problem Statement

When an ADR is superseded, DDV-REF-002 warns at each mention of its ID in `AGENTS.md` and in Markdown under `docs/`.
Its exemptions are the superseded ADR's own file, its successor, the index, `docs/tasks/archive/` and archived ADRs;
every other ADR that mentions the old ID gets the warning. The hint says to cite the ADR in force.

The skills do not say what an agent does with the warning in an accepted ADR. An edit without a revision breaks
[ADR-shared-00004](shared-00004-revise-in-place-supersede-on-new-option.md); leaving the mention leaves the warning.
In the [small-models spike](../spikes/2026-12-02-small-models-long-sessions.md), agents rewrote accepted ADRs after
such warnings without a revision. Item 5 of the
[mid-flow decisions brief](../designs/mid-flow-decisions/brief.md#next-steps) left the question open, and so did
[ADR-shared-00053](shared-00053-follows-from-names-the-origin.md) for its `follows-from` entries.

One warning with one hint covers three kinds of mention that need three different actions:

* A mention that records history or a reason needs no action. An accepted follow-up's `follows-from` entry allows no
  action at all: ADR-shared-00053 forbids changing it, so under `--strict` its warning can never be cleared.
* A mention of an ADR that a decision rests on, such as "fetched with a depth of 2 (ADR-validator-00006)", needs a
  person. A supersede means the chosen option or the problem changed, so swapping in the successor's ID can change
  what the dependent decision says.
* A citation in a spec's `decisions` moves to the ADR in force in a spec pull request.

Measured on the 75 ADRs before this one, none of them superseded yet:

* 303 distinct pairs of an ADR and another ADR it mentions outside inline code. 135 of them are in Decision Outcome
  text before its first sub-heading, in 50 ADRs.
* A sample of 32 of those mentions (the first 32 of every fourth, in file order): 25 stated a dependency, 4 pointed to
  the ADR that decides a neighbouring question, and 3 gave a reason.
* The 35 mentions under Consequences and Confirmation were mostly reasons; they add 19 pairs not already in that text.
* A sample of 32 of the 168 pairs never mentioned in that text (the first 32 of every fifth), judged from one-line
  excerpts: an estimated 12 to 16 stated a premise of the decision, mostly in Context, such as ADR-shared-00046's
  "handoff (ADR-shared-00016)"; the rest were history, reasons or pointers.

ADR front matter accepts no key outside its schema (DDV-ADR-002), and
[ADR-shared-00001](shared-00001-madr-full-template.md) lists the allowed keys, so a stored link is a schema change and
a public interface.

## Decision Drivers

* An ADR whose decision rests on a superseded ADR is flagged; a mention that records history or a reason is not.
* Every warning in an ADR has a fix that the rules allow, including under `--strict`.
* The link is checked, not only written: ADR-shared-00053 rejected a `blocks` key with no check for that reason.
* ADRs and specs state what they rest on the same way, so agents learn one pattern.
* An accepted ADR changes only by a revision or a supersede that a person decides, never by an agent's unmarked edit
  (ADR-shared-00004, ADR-shared-00054).
* Before the next release, a schema change and a one-time migration of this repository's ADRs are acceptable.

## Considered Options

* A `depends-on` list checked against the decision text; in ADRs, a superseded ADR warns only at its entry
* A `depends-on` list that is written but not checked
* No key: in ADRs, warn at a superseded ADR mentioned in Decision Outcome text
* Exempt ADRs from the warning; a person reviews the supersede pull request's impact list
* Keep DDV-REF-002; update each mention by a revision

## Decision Outcome

Chosen option: "A `depends-on` list checked against the decision text; in ADRs, a superseded ADR warns only at its
entry", because it records each dependency once, in the ADR that rests on it, gives the validator a declared list to
warn at instead of every mention, and leaves every warning in an ADR a fix the rules allow.

The key and the narrowed warning are one decision: the key exists so that the warning can move to it, and narrowing
the warning without the key would leave dependencies unflagged.

* **The key.** `depends-on` is an optional front matter key: a non-empty list of distinct ADR IDs, the ADRs this
  ADR's decision rests on. It means: when one of these is superseded or substantively revised, a person reviews
  whether this decision still holds. It is the ADR counterpart of a spec's `decisions` list
  ([ADR-shared-00021](shared-00021-spec-front-matter-approval-by-merge.md)). An entry may name an ADR of any status.
  Two ADRs may list each other; no view reads the link more than one step deep.
* **The decision text.** The *decision text* of an ADR is its Decision Outcome section before the section's first
  sub-heading: the chosen option, its reason and the rules stated under it, normally ending at Consequences.
* **The check.** Every ADR mentioned outside code in an ADR's decision text is listed in its `depends-on`, as every
  ADR mentioned in a spec's Choices is listed in its `decisions` (DDV-SPEC-006). The finding is an error and names the
  missing IDs. Two kinds of mention are exempt: the ADR's own ID, and an ADR whose chain of `superseded-by` links
  reaches this ADR (its predecessors). A superseding ADR names the ADR it replaces in Context, as ADR-shared-00054
  says, because the link is set only when the superseding ADR is accepted. An author may also list an ADR that the
  decision rests on but the decision text does not mention, such as a premise stated in Context. The check applies
  to proposed and accepted ADRs. Archived ADRs are never edited again
  ([ADR-shared-00008](shared-00008-archive-superseded-adrs.md)) and are not checked.
* **Entries change by revision.** A `follows-from` entry records history and never changes once its ADR is accepted. A
  `depends-on` entry states a current dependency; once its ADR is accepted, it changes by a revision. The revision is
  classed by what changes, as [ADR-shared-00007](shared-00007-three-revision-classes.md) says: editorial when only front
  matter changes, clarifying when the decision text changes and the rule does not, substantive when the rule changes.
* **Where a superseded ADR warns in an ADR.** In an ADR under `docs/adrs/` outside the archive folders, the validator
  warns about a superseded ADR only in two places. One is a `depends-on` entry, except an entry naming a predecessor.
  The other is a `follows-from` entry of a proposed ADR, because that entry may still be edited to name the successor
  (ADR-shared-00053). Every other mention in an ADR, the entries of an accepted ADR's `follows-from` included, records
  history or a reason and never warns. The finding names the ADR in force at the end of the supersede chain, and its
  hint asks for a person's decision, not a new ID.
* **What a person decides at the warning.** The question is whether the dependent decision still holds with the ADR in
  force that the finding names. If it does, a revision replaces the entry, and any mention in the decision text, with
  that ADR. If it does not, or the decision no longer rests on it, the answer follows the route of
  [ADR-shared-00054](shared-00054-route-late-questions-about-an-accepted-adr.md): a revision that removes or changes the
  dependency, a supersede of the dependent ADR, or a follow-up ADR when the change raises a second decision. When the
  chain ends at no accepted ADR, the finding names none and DDV-ADR-010 reports the chain; the chain is fixed first. An
  agent drafts the revision; a person decides it; no step changes a dependent ADR without that decision.
* **Other steps.** An agent in the spec, build or review step that meets the warning in an ADR does not edit that ADR.
  When the flagged ADR is in the `decisions` of the spec it is writing or building on, it stops and asks the person
  whether to wait for that ADR's revision, as the build step does for a spec that cites a superseded ADR
  ([ADR-shared-00006](shared-00006-no-version-pins-impact-list-instead.md)). Otherwise it goes on, tells the person
  and names the issue that tracks the supersede; if there is none, it drafts the issue text, as ADR-shared-00054 has
  agents do for an issue.
* **Outside ADRs nothing changes.** A spec's `decisions`, the rest of a spec, `AGENTS.md` and other Markdown under
  `docs/` keep today's warning, its exemptions and its hint to cite the ADR in force.
* **The index does not change.** The reverse view, the ADRs that rest on a given ADR, is computed by the impact list,
  never stored in the ADR depended on.

What a supersede pull request may change, beyond what ADR-shared-00008 and ADR-shared-00006 already say, stays open
(the brief's item 5). The rule IDs, the hints and the wording of the findings belong to the validator spec. The text
that tells agents what to do lives in the `ddd-decide`, `ddd-spec`, `ddd-build` and `ddd-review` skills and the
workflow guide; its wording is not part of this decision.

### Consequences

* Good, because a dependent ADR is flagged when the ADR it rests on is superseded, and a mention that records history
  is not; an accepted follow-up's `follows-from` entry no longer holds a warning that cannot be cleared.
* Good, because every warning in an ADR has an allowed fix: a revision or a supersede that a person decides.
* Good, because the check keeps the list complete for the mentions that state the decision, which a list written
  without a check would not.
* Good, because a premise stated outside the decision text can be declared, which a rule that reads only the
  decision text cannot see. The migration declares them for existing ADRs too.
* Good, because ADRs follow the pattern specs already follow (`decisions` checked against Choices), and the impact
  list can read the list from front matter.
* Bad, because it is a schema change: a validator older than the change rejects an ADR that has the key (DDV-ADR-002).
* Bad, because the 50 ADRs of this repository whose decision text mentions another ADR, this one, and any ADR that
  states a premise elsewhere each need a revision that adds the key. The required entries are generated from the ADR's
  text; premises stated elsewhere are drafted by an agent from the ADR's text, and a person decides each one in that
  pull request. Each revision is editorial, since only front matter changes. This repository's CI runs the head's
  validator, so the keys land in the pull request that builds the check; the check fails without them. So the build
  pull request carries ADR revisions, as it carried ADR-shared-00010 r3.
* Bad, because an adopter's CI judges a pull request with the dd-dev version pinned on the base (ADR-shared-00049).
  The upgrade pull request cannot add the key, and after it merges every pull request fails the check until a pull
  request that adds the keys merges. `dd-dev upgrade` never writes ADRs (ADR-init-00007), so that migration is the
  adopter's work.
* Bad, because the check also requires an ADR mentioned in decision text for a reason or as the owner of a
  neighbouring question to be listed: 7 of the 32 sampled. The author lists it or moves the mention out of the
  decision text.
* Bad, because in an ADR written after the migration, a premise stated only in Context is listed only if its author
  adds it; nothing checks that. For the migration, agents drafted 91 of the 180 pairs outside decision text as
  premises; with the required entries, 64 ADRs would get the key. The impact list of a supersede still names every
  ADR that mentions the old one.
* Bad, because a mention outside `depends-on` no longer points the reader of an accepted ADR to the ADR in force; the
  archived ADR's `superseded-by` and banner, and the index, do.
* Bad, because the warning is not limited to changed files, like the warning at a lagging spec citation
  (ADR-shared-00010). A repository that passes `--strict` in CI fails every pull request until each dependent ADR is
  revised and each spec has moved. The CI setups of ADR-shared-00049 do not pass `--strict`.
* Bad, because DDV-REF-002 changes where it applies, so it is retired and its checks get new rule IDs
  (ADR-validator-00002). The documents listed under More Information change, and the copies of dd-dev's process ADRs
  that `init` wrote into adopters' repositories keep naming it (ADR-init-00007).
* Bad, because briefs and spikes under `docs/` also record history, yet they keep the warning; this ADR does not
  decide them.

### Confirmation

DDV-ADR-002 checks the key and the form of its entries, and DDV-REF-001 that each entry names an ADR. DDV-ADR-014
reports an ADR mentioned in decision text and missing from `depends-on`. DDV-REF-003 warns at a superseded ADR outside
ADRs, and DDV-REF-004 at a superseded `depends-on` entry and at a proposed ADR's superseded `follows-from` entry; they
replace the retired DDV-REF-002. Each has behaviours in the validator spec. That a person decided each revision of a
dependent ADR is checked by review.

## Pros and Cons of the Options

### A `depends-on` list that is written but not checked

The warning in ADRs is limited to `depends-on` entries, as in the chosen option.

* Good, because no existing ADR needs a migration; keys are added as ADRs are written or revised.
* Good, because only declared dependencies are listed, so no reason-only entries.
* Bad, because a dependency the author did not list is silent when its ADR is superseded, and nothing notices the
  omission. ADR-shared-00053 rejected `blocks` for the same gap.
* Bad, because the list and the decision text drift apart with nothing to compare them.

### No key: in ADRs, warn at a superseded ADR mentioned in Decision Outcome text

* Good, because no schema change and no migration; it works on existing ADRs.
* Good, because it warns at the same mentions as the chosen option's check.
* Bad, because a premise stated outside the decision text cannot be declared, and the sample found many.
* Bad, because the dependency exists only as a reading of prose: the impact list must parse each ADR's sections to
  find dependents, and specs and ADRs follow different patterns.

### Exempt ADRs from the warning; a person reviews the supersede pull request's impact list

* Good, because no schema change, no migration and no new check; the person judges at the one moment the successor's
  change is known.
* Good, because reasons never cause findings.
* Bad, because a dependency the reviewer misses is never raised again: the repository holds no record that a later
  check reads.
* Bad, because no mention in an ADR warns, dependencies included: an ADR whose decision rests on a superseded one is
  never flagged after the supersede pull request. The brief, where Claude proposed rejecting this option, also noted
  that readers lose the pointer to the ADR in force.

### Keep DDV-REF-002; update each mention by a revision

* Good, because nothing changes in the schema or the validator; a revision is already allowed for this.
* Bad, because an accepted follow-up's `follows-from` entry can never be changed, so its warning fails `--strict` for
  good.
* Bad, because it asks for a revision at every mention, history and reasons included, and its hint, to cite the ADR
  in force, invites the unmarked rewrite the spike found.

## More Information

Direction agreed by @pigfoot on 2026-12-04, before this draft: a `depends-on` key whose completeness is checked
against the ADR's Decision Outcome, chosen over the same key without a check, with the warning about a superseded ADR
in an ADR limited to it. @pigfoot agreed to the schema change because no version after 0.0.1 has been released. The
question was raised the same day by a colleague of @pigfoot's, who asked what an agent does with the DDV-REF-002
warnings that a supersede leaves in accepted ADRs.

How the options were found. Claude first proposed exempting ADR files from the warning (the fourth option), then the
third option. Claude's advisor model in the session asked for the mentions in decision text to be counted, which showed
them to be mostly dependencies, and proposed `depends-on` as the counterpart of `follows-from`: "raised by" is history,
"rests on" is current. Codex (gpt-6.2-astra), asked in a fresh context, recommended the fourth option with `depends-on`
as its fallback, and pointed out that ADR-shared-00006, -00008 and -00010 describe the old warning. In the EGM review of
the first draft (five reviewers), the zoom-out reviewer recommended the third option instead of the key.

After the reviews, @pigfoot chose on 2026-12-04 to keep the key and to have the migration also declare the premises
that existing ADRs state outside their decision text, asking what Claude would choose without legacy constraints.
Claude's answer: in a clean-slate repository every ADR declares from the start what it rests on, premises included,
so only that migration reaches the clean-slate state. Passed over: migrating only the required entries, after which
existing ADRs would warn exactly where the third option would; and the third option, which @pigfoot was asked about
and did not take.

Added by Claude, not asked for:

* The decision text as the region checked, rather than the whole Decision Outcome section, which would add 19 pairs
  from Consequences and Confirmation, mostly reasons.
* The exemption of predecessors, which today's DDV-REF-002 gives the successor's file, and that archived ADRs are not
  checked.
* That a proposed ADR's `follows-from` entries keep warning (found in review).
* That the warning is not limited to changed files, as for spec citations, and its consequence under `--strict`.
* What a person and other steps do at the warning, including the stop when the flagged ADR is in the spec at hand
  (found in review).
* That the missing-entry finding is an error, that entries may name an ADR of any status and may form cycles.
* That DDV-REF-002 is retired and its checks get new rule IDs, as ADR-validator-00002 requires when a rule's applies-to
  changes.
* The revision of ADR-shared-00006, so that its impact list and issue cover dependent ADRs.
* That the migration of existing ADRs is editorial.

Weighed by Claude and the reviewers, not chosen now:

* **The check only on ADRs a change adds or modifies, with `--base`,** as DDV-SPEC-009 runs. Adopters' pull requests
  would not all fail after an upgrade, but every ADR not yet touched would keep the silent omissions that the checked
  list was chosen to avoid.
* **An error, with `--base`, when a change adds a superseded ADR to `depends-on`,** as DDV-SPEC-008 does for specs.
  It adds a gate, which belongs in ADR-shared-00010 (ADR-shared-00005).
* **Requiring an accepted ADR's entries to be accepted or superseded,** as DDV-SPEC-007 does for specs. Also a gate,
  and an ADR whose decision text mentions a rejected ADR could not pass.
* **A warning only with `--base`, at the supersede pull request.** It would not fail later pull requests under
  `--strict`, but a dependent ADR left unrevised would be flagged once and never again, and spec citations would
  behave differently.
* **The `Chosen option:` paragraph alone as the region.** Fewer reason-only entries, but rules stated in bullets under
  it, such as ADR-init-00008's, would be missed.
* **Naming the key `decisions`, as in specs.** One name for one idea, but in an ADR's front matter it reads as a list
  of the ADR's own decisions.
* **An index column of dependencies.** Not needed while the impact list computes the reverse view;
  ADR-shared-00053 kept the index unchanged for the same reason.

ADR-shared-00005 rejected an `amends` link in front matter because the amended ADR's body stays stale. `depends-on`
changes nothing in the ADR it names; it says which decisions to review when that ADR changes.

Some ADRs shorten a second ID after a full one ("ADR-shared-00016, -00017", "ADR-shared-00037 to -00039"). Today's
DDV-REF-001 and DDV-REF-002 do not read such short forms; whether the new check reads them belongs to the validator
spec.

ADR-shared-00007's planned check of editorial revisions looks at "the Decision Outcome lines". The decision text
defined here is a candidate for that region, which this ADR does not decide.

Prior art: Python's PEP 1 lets a PEP state "the PEP numbers that this PEP depends on" in a `Requires` header, on the
dependent document ([PEP 1](https://peps.python.org/pep-0001/)). RFCs carry `Updates` and `Obsoletes` headers on the
newer RFC ([RFC 7841](https://www.rfc-editor.org/rfc/rfc7841.html)). Kubernetes KEPs have `see-also` and `replaces`
lists in their metadata ([kep.yaml](https://github.com/kubernetes/enhancements/blob/master/keps/NNNN-kep-template/kep.yaml)).
MADR keeps links between ADRs as free text in More Information; it rejected a links table because CommonMark does not
support tables and a link's state was unclear
([MADR 0009](https://github.com/adr/madr/blob/4.0.0/docs/decisions/0009-support-links-between-adrs-inside-an-adrs.md)).

This ADR needs substantive revisions, in the pull request that accepts it, of ADR-shared-00001 (the front matter
keys), ADR-shared-00053 (which `follows-from` entries warn) and ADR-shared-00006 (the impact list and the issue cover
dependent ADRs). The text naming DDV-REF-002 stays true until the build pull request, which updates it:

* ADR-shared-00010's decision text and Confirmation (a clarifying revision);
* the Confirmation of ADR-shared-00006 and ADR-shared-00008 (clarifying revisions);
* the `ddd-build` and `ddd-spec` skills, `docs/guide/validator.md`, and the process ADRs under `src/init/process-adrs/`
  (ADR-shared-00006's copy names the rule, and ADR-shared-00001's copy lists the keys).

## Revisit when

* Authors list many reason-only entries, or move reasons out of decision text only to avoid listing them.
* A dependent ADR is found after a supersede whose dependency was stated only outside its decision text and not
  listed.
* Adopters report that the migration after an upgrade blocks their pull requests for more than a day.
* A team using `--strict` reports that a supersede blocks its pull requests for more than a week.

## Revisions

* r1, 2026-12-04, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-04.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
* r3, 2026-12-04, clarifying: the Confirmation names the rules now built; the rule is unchanged. Proposed by
  Claude; accepted by @pigfoot on 2026-12-04.
