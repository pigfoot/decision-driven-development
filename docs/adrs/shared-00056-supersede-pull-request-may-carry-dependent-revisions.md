---
id: ADR-shared-00056
title: "List a supersede's dependents in its pull request before the successor is accepted, let it carry the revisions in which a dependent's decision still holds, and send every other change to its own pull request or the tracking issue"
status: accepted
scope: shared
applies-to: ["docs/adrs/**", "src/init/skills/**", "docs/guide/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
follows-from: [ADR-shared-00006, ADR-shared-00055]
depends-on: [ADR-shared-00004, ADR-shared-00006, ADR-shared-00007, ADR-shared-00008, ADR-shared-00010, ADR-shared-00044, ADR-shared-00053, ADR-shared-00054, ADR-shared-00055]
---

# ADR-shared-00056: List a supersede's dependents in its pull request before the successor is accepted, let it carry the revisions in which a dependent's decision still holds, and send every other change to its own pull request or the tracking issue

## Context and Problem Statement

A supersede pull request adds the superseding ADR, the *successor*, and archives the old one
([ADR-shared-00008](shared-00008-archive-superseded-adrs.md)). It carries the old ADR's impact list, and after merge one
issue tracks what still cites the old ADR ([ADR-shared-00006](shared-00006-no-version-pins-impact-list-instead.md)).
Since [ADR-shared-00055](shared-00055-depends-on-lists-what-a-decision-rests-on.md), an ADR lists in `depends-on` the
ADRs its decision rests on. Here a *dependent* is an accepted ADR whose `depends-on` names the old ADR. Once the old ADR
is superseded, the entry warns (DDV-REF-004) and a person decides whether the dependent's decision still holds.

ADR-shared-00055 left open where that verdict is given, and ADR-shared-00006 left open what else a supersede pull
request may change. The `ddd-decide` skill already lists the dependents and asks about each one, but no ADR says
whether the answers may land in the supersede pull request. The
[mid-flow decisions brief](../designs/mid-flow-decisions/brief.md) found that a supersede pull request "does not change
spec prose or the decisions of other ADRs".

Measured on 2026-12-04, with 76 ADRs: 67 ADRs are named in another ADR's `depends-on`; the most named is named by 11,
and the median of those 67 counts is 3. No ADR has been superseded yet. A supersede of ADR-shared-00016, for example,
would have two dependents; the init spec cites it twice, the workflow guide once, and one brief and four spikes eleven
times.

## Decision Drivers

* No rule makes a supersede wait for its dependents: a dependent that needs its own supersede, or whose
  decision-makers cannot give a verdict yet, does not hold up the successor.
* The person who accepts the successor sees, before accepting it, which decisions rest on the old ADR.
* A verdict that can be given now is not delayed to another pull request and another review.
* Every dependent left without a verdict stays visible and tracked.
* Who gave each verdict stays on record ([ADR-shared-00044](shared-00044-agent-proposals-need-a-person-to-decide.md)).
* Specs move in their own step ([ADR-shared-00010](shared-00010-workflow-gates-adr-spec-code.md)).

## Considered Options

* List the dependents before acceptance and carry the revisions in which a dependent's decision still holds
* List the dependents before acceptance and carry no dependent revision
* Carry any dependent revision a person decides, substantive ones included
* Merge the supersede only once every dependent has a revision

## Decision Outcome

Chosen option: "List the dependents before acceptance and carry the revisions in which a dependent's decision still
holds", because it shows the person accepting the successor what rests on the old decision, lets a verdict that keeps a
decision land at once, and keeps every change of decision in its own pull request with its own obligations.

* **Listed first.** The impact list of ADR-shared-00006 is in the pull request before the person accepts the
  successor. It also names each proposed ADR whose `follows-from` or `depends-on` names the old ADR; with the person's
  agreement, the supersede pull request edits those entries to name the successor, without a revision, since revisions
  apply to accepted ADRs (ADR-shared-00004, [ADR-shared-00053](shared-00053-follows-from-names-the-origin.md)).
* **The order.** The person accepts or rejects the successor first. If they accept it, each dependent gets a verdict
  from someone the team allows to decide that dependent's ADR (ADR-shared-00044). If the successor is rejected, the
  pull request carries no dependent revision.
* **What may be carried.** A revision of a dependent whose decision still holds: it replaces the `depends-on` entry, and
  any mention in the decision text, with the successor, or removes the entry and the mention when the decision holds
  without it. Its class is editorial when only front matter changes and clarifying when the decision text changes
  ([ADR-shared-00007](shared-00007-three-revision-classes.md)); a clarifying revision shows its impact list in the same
  pull request. Its Revisions line names who gave the verdict, who is added to the dependent's `decision-makers`. An
  accepted ADR's `follows-from` entries never change.
* **What is not carried.** A dependent whose rule changes gets a substantive revision in its own pull request, with
  its impact list, guard tests and issue (ADR-shared-00006, ADR-shared-00007); a supersede pull request carries no
  guard-test changes. A dependent whose chosen option changes, or that raises a second decision, gets a supersede or a
  follow-up in its own decide pull request
  ([ADR-shared-00054](shared-00054-route-late-questions-about-an-accepted-adr.md)). A dependent without a verdict
  keeps its entry and its warning. All of these, and the specs, are listed in the issue opened after merge.
* **Specs and links.** The pull request changes no spec prose or `decisions`; specs move in a spec pull request after
  the successor is accepted on the base. Fixing a link that uses the old file path, which ADR-shared-00008 asks of the
  supersede pull request, is allowed outside the archive folders: in an accepted ADR it is an editorial revision, and in
  a spec it changes only the link target.

The text that tells agents this lives in the `ddd-decide` and `ddd-review` skills and the workflow guide; its wording
is not part of this decision.

### Consequences

* Good, because a verdict that keeps a decision costs no second pull request.
* Good, because no rule lets a dependent hold up the supersede, so a cascade of supersedes proceeds one decision at a
  time.
* Good, because every change of decision keeps its own pull request, impact list and issue, so one pull request never
  bundles several changes of rule.
* Good, because every dependent without a verdict keeps a warning and an entry in the tracking issue.
* Bad, because a supersede pull request can hold several ADR revisions, so a reviewer checks that each names who gave
  the verdict.
* Bad, because a repository that passes `--strict` in CI fails the supersede pull request, and later ones, while any
  file outside ADRs mentions the old ADR, any ADR's `depends-on` names it, or a proposed ADR's `follows-from` names it.
  Briefs and spikes that record history never clear (ADR-shared-00055). The CI setups of ADR-shared-00049 do not pass
  `--strict`.
* Bad, because it departs from the brief's finding that a supersede pull request does not change other ADRs: a
  carried revision replaces an entry and its mention, though it changes no rule.

### Confirmation

None yet. Intended: the `ddd-decide` skill lists the dependents and the proposed ADRs that name the old ADR before
asking the person to accept the successor, and drafts only the revisions this ADR lets the pull request carry; the
`ddd-review` skill checks that the list is there and that each carried revision names who gave the verdict. DDV-REF-004
and DDV-REF-003 show what is left.

## Pros and Cons of the Options

### List the dependents before acceptance and carry no dependent revision

* Good, because the supersede pull request holds one decision, and a merge approves only that one.
* Good, because it keeps the brief's finding that a supersede pull request changes no other ADR.
* Bad, because a dependent whose decision plainly still holds waits for another pull request and another review,
  with a warning meanwhile.
* Bad, because the verdict on each dependent is given apart from the review of the successor that prompted it.

### Carry any dependent revision a person decides, substantive ones included

* Good, because every verdict a person can give lands at once.
* Bad, because each substantive revision brings its own impact list, guard tests and issue, so the pull request
  bundles several changes of rule and opens several issues.
* Bad, because the dependents of a substantively revised dependent would have to be listed in the same pull request,
  so it no longer stays one step deep.

### Merge the supersede only once every dependent has a revision

* Good, because the accepted ADRs agree with each other as soon as it merges.
* Bad, because a dependent that needs its own supersede, or whose decision-makers cannot give a verdict yet, holds up
  the supersede, and a cascade would have to land in one pull request.
* Bad, because it is a gate in effect, which ADR-shared-00055 chose not to add.

## More Information

On 2026-12-04 @pigfoot chose that a supersede pull request may carry the dependents' revisions a person decides in
it, after Claude, Claude's advisor model in the session and Codex (gpt-6.2-astra, asked in a fresh context) each
recommended it, and chose a new follow-up ADR over a revision of ADR-shared-00008. The advisor and Claude read
the question as a second decision with options of its own (ADR-shared-00054); Codex and the reviewers of
ADR-shared-00055's first draft had proposed a revision of ADR-shared-00008. ADR-shared-00006, which also leaves the
question open, was the closer owner; this ADR names both ADRs that left it open in `follows-from` and edits neither.

That choice, as first drafted, is the option "Carry any dependent revision a person decides, substantive ones
included". The EGM review of the first draft (five reviewers) and Claude then proposed the narrower chosen option
above, which carries only revisions in which the decision still holds. @pigfoot chose the narrower option on
2026-12-04.

Added by Claude, not asked for:

* Listing the dependents, and the proposed ADRs that name the old ADR, before the successor is accepted (the first
  proposed by the advisor).
* The order of verdicts after acceptance, and that a rejected successor carries no revision.
* That path-only link fixes are allowed outside the archive folders, and that proposed ADRs naming the old ADR are
  edited in the supersede pull request.

Weighed and not offered as an option: never revising dependents and letting the successor take precedence where they
conflict, which @pigfoot raised by asking how other projects handle supersedes. ADR-shared-00055 already rules it out:
a dependent's body would keep stating a premise that no longer holds, which ADR-shared-00004 and ADR-shared-00005
reject, and its warning would never clear.

Claude had told @pigfoot that carrying revisions lets a team that passes `--strict` clear every warning in one pull
request; the advisor and Codex pointed out that mentions outside ADRs still warn, which the `--strict` consequence
records.

## Revisit when

* Reviews find carried revisions whose Revisions line names no person, or verdicts given by someone the team does not
  allow to decide that ADR.
* Dependents without a verdict stay open in tracking issues for more than a release.
* A team using `--strict` reports that supersedes block its pull requests for more than a week.

## Revisions

* r1, 2026-12-04, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-04.
