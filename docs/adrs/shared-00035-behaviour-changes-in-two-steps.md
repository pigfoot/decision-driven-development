---
id: ADR-shared-00035
title: "Change a behaviour's text and prove it in separate PRs, checked by base/head rules first and a review agent later"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "src/**", "test/**", ".github/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00009, ADR-shared-00012, ADR-shared-00033, ADR-shared-00034, ADR-shared-00037, ADR-shared-00038, ADR-shared-00039]
---

# ADR-shared-00035: Change a behaviour's text and prove it in separate PRs, checked by base/head rules first and a review agent later

## Context and Problem Statement

ADR-shared-00033 states each behaviour in the spec with Given/When/Then and a status, and requires an `active`
behaviour to be cited by a test. That makes a behaviour an outside judge of the code only if its text is fixed before
the code is written and the agent that writes the code cannot change it. If one PR could rewrite a behaviour, its
test and its code together, the model would again judge its own work ("Do not ask the model to judge itself",
[prior-art spike, section 11](../spikes/2026-11-28-prior-art.md#11-working-with-models-felix-rieseberg)).

Behaviours also change after they are built. When the text changes, the tests that proved the old text still cite the
ID (ADR-shared-00034 has no revision in the ID), so they must not keep counting as proof of the new text.

None of the tracing tools in the research forbids the change that implements a requirement from editing it.
OpenFastTrace voids links through a manual revision bump, Doorstop marks links suspect through a text fingerprint,
and Kubernetes requires a conformance promotion PR to contain "no other modifications to test source code"
([spike, sections 2 and 3](../spikes/2026-11-29-tasks-and-behaviour-tracing.md#2-requirement-tracing-tools)).
Checking that a test really exercises a behaviour, rather than only citing it, is harder: SWE-bench and tdd-guard
show that a test failing on the base commit can fail for the wrong reason, such as an import error
([spike, section 4](../spikes/2026-11-29-tasks-and-behaviour-tracing.md#4-fails-on-the-base-passes-on-the-head)).

## Decision Drivers

* A behaviour's text is fixed, and approved, before the code that proves it.
* A behaviour whose text changed does not count as proven by tests written for the old text.
* New and changed behaviours follow the same path.
* The first checks are deterministic, need no model and run from the base branch, so a PR cannot edit the check that
  judges it (ADR-shared-00009).
* Stronger checks can be added later without changing the flow.
* PRs that do not touch behaviours are not slowed.

## Considered Options

* Two steps, a spec PR for the text and a later PR for the proof, enforced by base/head rules now and by a review
  agent later
* One PR that changes the text, the tests and the code together
* Two steps, enforced only by the review agent
* Two steps, with the "fails on the base, passes on the head" check required before anything ships

## Decision Outcome

Chosen option: "Two steps, a spec PR for the text and a later PR for the proof, enforced by base/head rules now and
by a review agent later", because it keeps the text fixed before the code for new and changed behaviours alike, its
first checks are plain comparisons of two commits, and the stronger checks slot into the same flow when they exist.

* **Step 1, the text.** A PR adds a behaviour as `planned`, or changes the Given, When or Then of an existing one and
  sets it to `planned`. Only Given, When and Then count as the text; they are compared after joining continuation
  lines and collapsing runs of white space. The title and the prose after the bullets may change freely.
* **Step 2, the proof.** A later PR sets the behaviour to `active`. It must not change the behaviour's text, and it
  must add or modify at least one test file that cites the behaviour.
* **Retiring.** A `planned` or `active` behaviour may be set to `retired: <reason>`. A retired behaviour never changes
  again, and no behaviour block is deleted.
* **Downgrades are spec changes.** A PR that sets an `active` behaviour to `planned` or `retired` changes only Markdown
  files under `docs/`, so the code's author cannot drop the coverage requirement of a behaviour the code breaks.
* **Checks, in stages.** All are validator rules that compare the PR's base and head, run from the base branch.
  * Stage 1, now: a behaviour that is new on the head is `planned`; a behaviour whose text changed is `planned` or
    `retired` on the head; a behaviour that became `active` has the same text as on the base and a citing test file
    changed in the PR; a PR that takes a behaviour out of `active` changes only Markdown under `docs/`; no block is
    deleted; a retired block is unchanged.
  * Stage 1, next: the tests of a newly `active` behaviour did not pass without the change and pass with it, across
    test runners (ADR-shared-00037). How those tests are found in the runners' reports (ADR-shared-00038), and
    behaviours whose tests pass on the base, such as those written for code that already exists (ADR-shared-00039),
    are decided there.
  * Stage 2: the review agent (ADR-shared-00012) reads each test that cites a newly `active` behaviour and judges
    whether it tests the Given, When and Then.
  * A harness that runs behaviours on its own, without the implementing agent's tests, is not part of this decision.

### Consequences

* Good, because the code's author can neither rewrite the behaviour that judges the code nor take it out of `active`
  in the same PR.
* Good, because a changed behaviour stops counting as proven until a test is changed for it.
* Good, because stage 1 needs only git and the validator, so it can ship before the review job exists.
* Good, because PRs that touch no behaviour block are not affected.
* Bad, because a change to a behaviour takes at least two PRs, and between them the spec states the new text while
  the code on the default branch still does the old one; the `planned` status is the only marker of that gap.
* Bad, because until the later stages exist, a PR passes stage 1 by touching any citing test file, even trivially.
* Bad, because a typo fix in Given, When or Then sends an `active` behaviour back to `planned`.

### Confirmation

Stage 1 now: validator rules DDV-BHV-008 to -012 with `--base`, each tested on fixtures. Not yet: stage 1 next
(ADR-shared-00037 to -00039) and stage 2 (the review agent).

## Pros and Cons of the Options

### One PR that changes the text, the tests and the code together

* Good, because a change is done in one PR, with no gap between text and code.
* Bad, because the same author, often one agent, writes the behaviour and the code that satisfies it, so the
  behaviour no longer judges the code from outside.
* Bad, because a reviewer must check the new text and the code at once, which is what separating spec and code
  review was meant to avoid (ADR-shared-00010).

### Two steps, enforced only by the review agent

* Good, because no new validator rules.
* Bad, because a model then decides whether the rules were kept, which is not deterministic and cannot gate a merge
  on its own.
* Bad, because it cannot start before the review job exists.

### Two steps, with the "fails on the base, passes on the head" check required before anything ships

* Good, because from the start a test must fail without the change, so a citing test that tests nothing does not
  pass.
* Bad, because it needs answers that are not known yet: whether test runner reports can tell an assertion failure
  from a load error, how stubs reach the base, and how to run PR code in CI safely.
* Bad, because it delays the deterministic checks that are ready now.

## More Information

Explore session of 2026-11-29. Claude proposed the two-step flow and the three stages of outside judge; @pigfoot chose
the two-step flow and said "J2, but J1 first", that is, the review agent is the target and the deterministic checks
come first. Comparing only Given, When and Then, the rule that the activating PR changes a citing test, and retiring
as the only way to end a behaviour were proposed by Claude and accepted by @pigfoot. Added by Claude when drafting and
accepted by @pigfoot with the ADR: comparing the text after collapsing white space, a new behaviour must start `planned`,
a retired block never changes, and no block is deleted. After review, Claude found that a code PR could still take a
broken behaviour out of `active`; @pigfoot chose to allow that only in PRs that change nothing but Markdown under
`docs/`, over leaving it free for the review agent to catch.
Edited after acceptance at @pigfoot's approval (2026-11-30), before the first release: the "stage 1, next" bullet
defined failing as an assertion failure and promised its own ADR; after the
[fails-on-base spike](../spikes/2026-11-30-fails-on-base.md) it points to ADR-shared-00037 to -00039, which count any
failure of a test that ran.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

* Behaviours often stay `planned` long after their spec PR merged.
* The "fails on the base" check cannot be made reliable for the test runners adopters use.

## Revisions

* r1, 2026-11-29, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-29, in the explore session, before
  the files were committed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
