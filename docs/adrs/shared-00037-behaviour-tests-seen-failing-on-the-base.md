---
id: ADR-shared-00037
title: "Check that a newly active behaviour's tests did not pass without the change and pass with it, across runners, as warnings first"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "src/**", "test/**", ".github/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00009, ADR-shared-00033, ADR-shared-00035, ADR-shared-00038, ADR-shared-00039, ADR-validator-00008]
---

# ADR-shared-00037: Check that a newly active behaviour's tests did not pass without the change and pass with it, across runners, as warnings first

## Context and Problem Statement

ADR-shared-00035 makes a behaviour `active` only in a PR that adds or modifies a test file citing it, and leaves a
stronger check for later: the citing tests fail on the base and pass on the head. Until then a PR passes by touching
any citing test file, even with a test that cannot fail. A model that writes the code and its tests can produce
exactly that test.

The [fails-on-base spike](../spikes/2026-11-30-fails-on-base.md) ran Bun, Node, Vitest, Jest, pytest, Go, Rust and
Java on the same cases and tried the base side on a real change of this repository. It found:

* Every runner reports, per test, whether it passed, failed, was skipped or did not run, but whether a failure was an
  assertion or another error is reported differently by each one; only Java follows the JUnit convention.
* A test that names a symbol the PR adds does not load or compile on the base side, which hides it (Bun, Node) or
  stops a package or the whole run (Go, Rust, Java, pytest). Tests that go through the capability's interface fail on
  an assertion with no stub.
* Behaviours for code that already exists, and behaviours that say something is *not* reported, pass on the base by
  nature.
* Both sides run the PR's own code, which can write any report, so the check catches mistakes, not deception.

## Decision Drivers

* Adopters write tests in any language; the check must work for JavaScript, Python, Go, Rust and Java without a rule
  per runner.
* Deterministic, no model, and dd-dev itself runs no project code (validator spec, Constraints).
* A citing test that cannot fail is caught; an author who forges a report is left to human review.
* Little friction until the noise of the check is known.

## Considered Options

* A cross-runner check: a test of the behaviour ran without the change and did not pass, and passes with it
* A strict check: a test of the behaviour failed on an assertion without the change, decided by a rule per runner
* No such check now; the review agent of stage 2 judges the tests (ADR-shared-00035)

## Decision Outcome

Chosen option: "A cross-runner check: a test of the behaviour ran without the change and did not pass, and passes with
it", because it needs only what every runner reports (passed, failed, skipped, absent) and catches the test that
cannot fail.

* **Which behaviours.** Those that become `active` in the change: `active` on the head and not on the base, as in
  ADR-shared-00035.
* **Which tests.** The tests of a behaviour are found in the head's reports as ADR-shared-00038 says, and the same
  tests are looked up in the other runs; a test absent from a run did not run in it.
* **The runs.** The project's CI runs the tests and keeps their reports; dd-dev only reads them (ADR-validator-00008):
  * the head: the change as it is;
  * the base side: the head with every file of the change that is not a test file (ADR-shared-00033) and not under a
    `fixtures/` or `testdata/` folder restored from the merge base, the non-test files the change added removed, and
    the non-test files it deleted restored. Test files and fixtures stay as on the head.
* **Seen failing.** A behaviour is seen failing when at least one of its tests ran on the base side and did not pass,
  a failure or an error alike; a skipped or absent test does not count. Behaviours whose tests pass on the base side
  are handled by ADR-shared-00039.
* **Severities, phase 1.** Not seen failing is a warning, so adopters see it without being blocked; `--strict` makes it
  fail the run. A newly active behaviour with no test in the head's reports, or with a test that does not pass on the
  head, is an error.
* **Trust.** The runs execute the PR's code and belong in a job without secrets (for example `pull_request`); dd-dev
  reads their reports as data in a trusted job that runs the base branch's workflow, like the other base/head rules
  (ADR-shared-00009). A report can be forged by the PR's code, so the check is evidence against mistakes and does not
  replace review.

The rules, their IDs and the exact file list of the base side are fixed in the validator spec.

### Consequences

* Good, because a citing test that passes without the change is reported, in every language whose runner writes a
  report.
* Good, because no per-runner knowledge of exception types is needed.
* Good, because tests written through the capability's interface need no stubs, which is the black-box wording
  ADR-shared-00033 already asks for.
* Bad, because a failure for the wrong reason (a `TypeError` from a missing name, in Vitest or Jest) counts as seen
  failing.
* Bad, because a test that names a new symbol does not run on the base side in Bun, Node, Go, Rust, Java or pytest,
  so its behaviour gets a warning unless the PR adds a stub first or the test goes through the interface.
* Bad, because the CI runs the citing tests at least once more per PR that activates behaviours.
* Bad, because ADR-shared-00035 defined failing as an assertion failure; this decision counts any failure of a test
  that ran.

### Confirmation

None yet. Intended: validator rules for the warning and the errors, each with a test that feeds it head and base-side
reports from fixtures. Running the base-side job in CI, for this repository and for adopters, belongs to the CI-wiring
decision that is still to be made.

## Pros and Cons of the Options

### A strict check: a test of the behaviour failed on an assertion without the change, decided by a rule per runner

* Good, because it is ADR-shared-00035's definition: a failure for the wrong reason does not count.
* Bad, because each runner needs its own rule (an exception class, a structured event, the first word of a message,
  the captured output, or the absence of `panic:`), and some of them read free text that can change between versions.
* Bad, because a test that reads a property before asserting fails with an error on the base side even when the
  behaviour really is missing, so correct tests are not counted.

### No such check now; the review agent of stage 2 judges the tests (ADR-shared-00035)

* Good, because nothing new to build or maintain, and a model can judge whether a test tests the Given, When and Then.
* Bad, because until the review job exists a PR passes by touching any citing test file.
* Bad, because a model's judgement is not deterministic and cannot gate a merge on its own.

## More Information

Session of 2026-11-30 (handoff action 2). Claude ran the spike and proposed the options; @pigfoot chose the
cross-runner check over the strict one and over waiting for the review agent, and warnings in phase 1 over errors.
Added by Claude when drafting and revised after an advisor review, for review with the ADR: the base side defined by
the test-file definition plus `fixtures/` and `testdata/` (not "test folders", which misses Go's `_test.go` files),
tested on commit `6909518`; the tests looked up from the head's reports, so that a file that fails to load on the base
side does not count; the errors; and the trust statement.

## Revisit when

* The warning is rarely noise, so it can become an error.
* Most warnings come from tests that name new symbols, which suggests a stub step or a generated base side.
* The review agent of stage 2 exists and judges the same tests.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
