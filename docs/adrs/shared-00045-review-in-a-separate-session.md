---
id: ADR-shared-00045
title: "Review a change in a session that did not write it, and report the findings to the user until the review job exists"
status: accepted
scope: shared
applies-to: ["src/**", "docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00012, ADR-shared-00044]
---

# ADR-shared-00045: Review a change in a session that did not write it, and report the findings to the user until the review job exists

## Context and Problem Statement

The workflow ends with a review step (`ddd-review`, ADR-shared-00017). The concept brief plans an AI review job in CI
that reads the decisions from the base branch and writes a verdict record bound to the ADR text it read
(ADR-shared-00012, -00013); that job is not built. Until it is, the review step needs a form an adopter can use with
`init` alone. When the agent that wrote a change also reviews it, it confirms its own choices: "Do not ask the model to
judge itself" ([prior-art spike, section 11](../spikes/2026-11-28-prior-art.md#11-working-with-models-felix-rieseberg)),
the reason behind ADR-shared-00044.

## Decision Drivers

* The reviewer is not the session that wrote the change.
* Usable now, without the CI review job.
* The review checks the change against the decisions and the spec, not only the code's quality.
* Posting to a pull request is an outward action the user decides (ADR-shared-00044).
* Can be replaced by the review job later without changing the workflow.

## Considered Options

* `ddd-review` runs in a new session or a subagent, reads the change and its decisions, and reports its findings to
  the user
* No review skill until the review job exists
* The authoring session checks its own change at the end of the build step

## Decision Outcome

Chosen option: "`ddd-review` runs in a new session or a subagent, reads the change and its decisions, and reports its
findings to the user", because it keeps the reviewer apart from the author and works today with nothing but the
repository.

* **Separate.** The skill starts by asking itself whether this session wrote or edited the change, from its own
  conversation; if it did, or cannot tell, it asks the user to start a new session or runs as a subagent that gets
  only the branch name. The user decides when it is unclear. No tool checks this; it rests on the skill's text.
* **What it reads.** The diff against the base branch; the ADRs whose `applies-to` matches a changed path, the ADRs and
  specs the change cites, and the spec it builds; the validator's findings, with `--base`.
* **What it checks.** Choices that need an ADR but have none; behaviours whose tests do not test their Given, When
  and Then; behaviour changes that cite no spec; code that contradicts an accepted ADR; anything the validator
  reports.
* **What it writes.** A list of findings, each with `file:line` and the sentence of the ADR or spec it rests on, given
  to the user. It posts to the pull request only when the user asks. It records no verdict and no blob IDs; the
  review job adds those.

### Consequences

* Good, because the reviewer does not judge its own work.
* Good, because adopters get a review step from the first release.
* Good, because the checklist is the one the review job will use, so the later job changes where the review runs, not
  what it checks.
* Bad, because the review is not recorded or bound to the ADR text it read, so a merge can follow a stale review.
* Bad, because the user must start a separate session, which takes a step more.
* Bad, because a model still judges the change; only the validator's findings are deterministic.

### Confirmation

The skill's text states the four parts above; a reviewer checks it. No validator rule checks a review.

## Pros and Cons of the Options

### No review skill until the review job exists

* Good, because nothing is shipped that the review job later replaces.
* Bad, because the workflow's last step has no support, and a change is merged on the author's word.

### The authoring session checks its own change at the end of the build step

* Good, because it is one step less.
* Bad, because the author judges its own work, which ADR-shared-00044 and the prior art warn against.

## More Information

Session of 2026-11-30. Claude proposed the three options and recommended the separate session; @pigfoot chose it.

Edited at @pigfoot's request (2026-11-30), before the first release, after the Goldfish review: the separation check was
stated as the skill's own judgement, with the user deciding when unclear, as the ddd-review skill does.

## Revisit when

* The CI review job is built; then this skill hands its checklist to the job.
* Separate-session reviews often miss what the validator or a person later finds.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
