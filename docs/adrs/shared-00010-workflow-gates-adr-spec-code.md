---
id: ADR-shared-00010
title: "Gate the workflow: no spec before its ADR is accepted, no behaviour change before its spec"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "docs/adrs/**"]
decision-makers: ["@pigfoot"]
revision: 4
superseded-by: null
---

# ADR-shared-00010: Gate the workflow: no spec before its ADR is accepted, no behaviour change before its spec

## Context and Problem Statement

Steps are explore, decide, specify, build, review. Writing a spec before the decision is settled, or code before the spec, is how undocumented decisions enter the code.

## Decision Drivers

* No spec before its ADR is accepted, and no TDD before a spec (author).
* Several people should be able to work while an ADR is reviewed.
* Superseding a decision must not fail the specs written while it was in force: they were written in the right order
  (author, 2026-12-03).

## Considered Options

* Hard gates checked by the validator, with spec PRs allowed to stack on unmerged ADR PRs
* Soft gates that only warn (OpenSpec's model)
* No gates

## Decision Outcome

Chosen option: "Hard gates checked by the validator, with spec PRs allowed to stack on unmerged ADR PRs", because the author asked that no spec precede its accepted ADR and no TDD precede a spec, and stacking keeps several people working while the ADR is reviewed.

A citation is judged by when it was made. A spec that cites an ADR which was accepted when cited and has since been
superseded lags behind the newer decision; it was not written out of order. Whether an ADR is superseded is read from
the checked files, so a pull request that supersedes an ADR and adds a citation of it is caught. With
`dd-dev validate --base <ref>`, a citation of a superseded ADR that the base already had is not an error: DDV-REF-003
warns about it and names the ADR in force at the end of the supersede chain, until a spec pull request updates the
spec's `decisions` to that ADR. A citation of a superseded ADR that the pull request adds, and any citation of a
proposed or rejected ADR, stays an error, so every citation a pull request makes is still gated; only a citation that
was valid when it was made gets the warning. Without `--base` the validator cannot tell the two superseded cases apart
and reports both as warnings.

### Consequences

* Good, because undocumented decisions have a defined place to be caught.
* Good, because accepting a superseding ADR no longer fails every spec that cites the old one, so the supersede and
  the spec migration stay separate steps.
* Bad, because small changes need a counted `no-spec:trivial` label.
* Bad, because a lagging spec passes with a warning until someone updates it, and warnings get ignored; `--strict`
  turns the warning into a failure for teams that want that.

### Confirmation

Validator rules DDV-SPEC-007 (a spec cites no proposed or rejected ADR) and, with `--base`, DDV-SPEC-008 (a change adds
no superseded ADR to a spec), which replaced DDV-SPEC-002; DDV-REF-003 warns at each mention of a superseded ADR outside
ADRs, and DDV-REF-004 at an ADR's `depends-on` entry that names one, each naming the ADR at the end of the supersede
chain. Not yet: failing a behaviour change that cites no spec and carries no
`no-spec:trivial` label.

## Pros and Cons of the Options

### Soft gates that only warn (OpenSpec's model)

* Good, because never blocks anyone.
* Bad, because warnings get ignored; OpenSpec's soft gates let a later artifact be written before an earlier one.

### No gates

* Good, because no friction.
* Bad, because undocumented decisions enter the code with nothing to catch them.

## More Information

Decided by the author in the explore session (2026-11-28). Stacking spec PRs on unmerged ADR PRs: the author's answer. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

Revision 2 (substantive, 2026-12-03): Claude proposed narrowing the gate after runs on 2026-12-03 in which Claude
Sonnet 5.5, recording a superseding decision, left every spec alone in that step and then failed DDV-SPEC-002 in
all 15 runs ([small-models spike](../spikes/2026-12-02-small-models-long-sessions.md)). @pigfoot decided it in the
[mid-flow decisions explore step](../designs/mid-flow-decisions/brief.md), preferring it to stacking the spec pull
request on the ADR pull request, which merges the decide and spec steps and does not work when the spec step stops to
ask a question.

## Revisit when

Most PRs carry the trivial label, or most superseded ADRs are still cited by a spec a month after they were
superseded.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-03, substantive: a citation of a superseded ADR that the base already had is a warning, not an error; a
  driver, two consequences, the Confirmation and Revisit when updated; the title now states the order the gate keeps. Proposed by Claude; accepted by @pigfoot on
  2026-12-03.
* r3, 2026-12-04, clarifying: the Confirmation names DDV-SPEC-007 and DDV-SPEC-008, now built; the rule is unchanged.
  Proposed by Claude; accepted by @pigfoot on 2026-12-04.
* r4, 2026-12-04, clarifying: names DDV-REF-003 and DDV-REF-004, which replace the retired DDV-REF-002
  (ADR-shared-00055); the rule is unchanged. Proposed by Claude.
