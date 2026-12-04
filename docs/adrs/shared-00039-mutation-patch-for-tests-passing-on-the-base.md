---
id: ADR-shared-00039
title: "Warn when a newly active behaviour's tests pass on the base side, unless a mutation patch makes them fail"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "src/**", "test/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00037]
---

# ADR-shared-00039: Warn when a newly active behaviour's tests pass on the base side, unless a mutation patch makes them fail

## Context and Problem Statement

ADR-shared-00037 counts a behaviour as seen failing when one of its tests ran on the base side and did not pass. Some
behaviours can never meet that: a behaviour written for code that already exists, as for the 178 validator
behaviours converted on 2026-11-30, and a behaviour that says something is *not* reported, which passes on any base
that does not report it. On commit `6909518` of this repository, both "accept" tests of the new rule passed on the
base side ([fails-on-base spike](../spikes/2026-11-30-fails-on-base.md), section 2).

Such a test can still be shown able to fail by breaking the code on purpose. That was done by hand for
BHV-validator-003 on 2026-11-30: two small changes to the code each made its test fail.

## Decision Drivers

* A test that passes on the base side is not necessarily wrong; existing code and "accept" behaviours are legitimate.
* "Counted as tested only after it was seen failing" is the goal where it can be shown cheaply.
* Converting many existing behaviours at once must stay practical.
* Whatever shows the test can fail must be readable by a reviewer.

## Considered Options

* A warning, unless the PR carries a mutation patch for the behaviour and its tests fail with it
* An error unless the PR carries such a mutation patch
* A warning only, with no mutation patch
* Mutation testing with a tool (Stryker, mutmut and the like), counting a mutant killed by the behaviour's tests

## Decision Outcome

Chosen option: "A warning, unless the PR carries a mutation patch for the behaviour and its tests fail with it",
because it keeps existing code and "accept" behaviours possible, lets an author prove the test can fail where it
matters, and leaves the rest visible to the reviewer.

* **Warning.** A newly active behaviour whose tests all pass on the base side, and that has no mutation patch, gets
  the same "not seen failing" warning as ADR-shared-00037's, naming the reason, so the reviewer sees it.
* **Mutation patch.** A patch file named after the behaviour ID, kept with the tests (its folder is fixed in the
  validator spec), that breaks the code for that behaviour. The CI applies it to the head and runs the behaviour's
  tests; if at least one does not pass, the behaviour is seen failing. The patch is reviewed like code: the reviewer
  judges whether the mutation is meaningful.
* **Contradiction.** A mutation patch whose run leaves every test of the behaviour passing is an error.
* No other declaration or exemption syntax.

### Consequences

* Good, because an author can turn the warning into evidence with a small, readable patch.
* Good, because large conversions of existing behaviours are not blocked; they produce warnings the reviewer can read
  in bulk.
* Good, because the patch is runner-independent: it is applied to the source, and only the test results are read.
* Bad, because a trivial patch (for example one that deletes a whole function) passes the check; only review catches
  it.
* Bad, because every patch is one more test run in CI.
* Bad, because a patch can stop applying when the code it changes moves, and needs updating.

### Confirmation

None yet. Intended: tests of the check with report fixtures for a behaviour without a patch, one whose patch makes a
test fail, and one whose patch leaves every test passing.

## Pros and Cons of the Options

### An error unless the PR carries such a mutation patch

* Good, because every newly active behaviour is then seen failing, one way or the other.
* Bad, because every existing-code or "accept" behaviour needs a patch; the 2026-11-30 conversion would have needed
  one per behaviour.

### A warning only, with no mutation patch

* Good, because nothing to write or run.
* Bad, because an author who wants to show the test can fail has no way to, so the warning never goes away for those
  behaviours.

### Mutation testing with a tool (Stryker, mutmut and the like), counting a mutant killed by the behaviour's tests

* Good, because mutants are generated, not hand-written.
* Bad, because each language needs its own tool, runs are slow, and the result is a score, not a fact about one
  behaviour.
* Bad, because a killed mutant may lie in code unrelated to the behaviour.

## More Information

Session of 2026-11-30. Claude proposed the options; @pigfoot chose a warning with an optional mutation patch. The
contradiction error and keeping the patch with the tests were added by Claude when drafting, for review with the ADR.

## Revisit when

* Mutation patches are often trivial in review.
* Most warnings come from "accept" behaviours, which suggests stating those differently.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
