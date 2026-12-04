---
id: ADR-shared-00038
title: "Find a behaviour's tests in a report by the ID in the test's name, or else by the test file that cites it"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "src/**", "test/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00033, ADR-shared-00034, ADR-shared-00037, ADR-validator-00008]
---

# ADR-shared-00038: Find a behaviour's tests in a report by the ID in the test's name, or else by the test file that cites it

## Context and Problem Statement

ADR-shared-00033 counts a behaviour as cited when its ID appears anywhere in a test file, a comment included, and
ADR-shared-00034 sends the ID to a comment or a string where a test's name cannot hold it. ADR-shared-00037 needs more:
which test cases in a runner's report belong to a behaviour, so that their results can be compared between runs. A
report carries test names and, in most runners, something that leads to the file; it never carries comments.

The [fails-on-base spike](../spikes/2026-11-30-fails-on-base.md) found that a behaviour ID in a test's name reaches
the report in Bun, Node, Vitest and Jest, in pytest parametrize IDs and in Go `t.Run` names (with spaces turned into
`_`, which still matches the ID pattern), but not in Rust test functions, plain Python or Go test functions, or a
JUnit `@DisplayName` in the legacy XML. A test case can be attributed to its file in most reports: from a `file`
attribute (Bun, Node), from `classname` (Vitest, pytest, Java), to a package folder (Go with gotestsum) or to a file
in `tests/` (Rust with nextest); Jest's `jest-junit` needs an option for it.

## Decision Drivers

* Works in every language the spike tried, including Rust and Java.
* Precise where the language allows it, without a second way to write an ID.
* One pattern finds every citation (ADR-shared-00034).
* No new syntax for test authors.

## Considered Options

* By the ID in the test's reported name; when no name holds it, every test of a test file that cites it
* Only by the ID in the test's reported name
* Only by the test file that cites it
* Only comments as citations, matched by file
* A second, identifier form of the ID (such as `bhv_validator_001`) so that every language can put it in a test's
  name

## Decision Outcome

Chosen option: "By the ID in the test's reported name; when no name holds it, every test of a test file that cites
it", because it is exact wherever a test's name can carry the ID and still works where it cannot, with one way to
write an ID.

* **Citation is unchanged.** The ID's text anywhere in a test file cites the behaviour (ADR-shared-00033). Where the
  language allows, write it in the test's name (`test("BHV-validator-001: ...")`, a pytest parametrize ID, a Go
  `t.Run` name); otherwise in a comment directly above the test.
* **By name.** In the head's reports, the test cases whose name contains the ID are the behaviour's tests.
* **By file.** When no test case name contains the ID, the behaviour's tests are all test cases attributed to a test
  file that cites the ID (ADR-validator-00008 says how a test case is attributed to a file).
* **From the head.** The set is taken from the head's reports and looked up by name and file in the other runs, so a
  test case that exists only in another run, such as a file that failed to load, never joins it.

### Consequences

* Good, because JavaScript, pytest and Go tests that carry the ID in their names are matched exactly, and can be run
  alone with the runner's name filter.
* Good, because Rust and Java behaviours can use the check through their test files.
* Good, because test authors keep the citation rule they have, and one pattern still finds every citation.
* Bad, because matching by file is coarse: any test of a citing file that fails on the base side counts for the
  behaviour.
* Bad, because a test whose report cannot be attributed to a file and whose name cannot hold the ID (Rust tests inside
  `src/`, Jest without the `jest-junit` file option) cannot serve the check; Rust behaviours need tests in `tests/` to
  serve it. A Rust unit test in its own module file, `src/<module>/tests.rs`, can cite a behaviour (ADR-shared-00041),
  but its report entry is not attributed to the file yet.
* Bad, because the same test can count for a behaviour by name in one run and by file in another if the name changes
  between runs.

### Confirmation

None yet. Intended: tests of the check with report fixtures where the ID is in a name, where it is only in a comment,
and where a file fails to load on the base side.

## Pros and Cons of the Options

### Only by the ID in the test's reported name

* Good, because each test is matched exactly.
* Bad, because Rust test functions and Java's legacy XML cannot carry the ID in the reported name, so those languages
  could not use the check.

### Only by the test file that cites it

* Good, because it matches the citation rule exactly and works in every language.
* Bad, because it is coarse even where the name already carries the ID, as in every JavaScript runner.

### Only comments as citations, matched by file

* Good, because one way of writing a citation in every language.
* Bad, because comments never reach a report, so every match is by file, and the runner's name filter cannot select a
  behaviour's tests.
* Bad, because this repository's tests, which carry the IDs in their names, would have to change for no gain.

### A second, identifier form of the ID (such as `bhv_validator_001`) so that every language can put it in a test's name

* Good, because every language could match by name.
* Bad, because the form cannot be read unambiguously: in `bhv_http_404_001_greets` the separator before the following
  words is the same `_` as inside the capability, so `http` number `404` and `http_404` number `001` are both readings.
* Bad, because one ID would have two spellings, and finding every citation would need two patterns, against
  ADR-shared-00034.

## More Information

Session of 2026-11-30. Claude proposed the options; @pigfoot asked whether comments would be better than IDs in test
names, then asked for Claude's recommendation without regard to what was already built. Claude kept the name-first,
file-fallback option after finding that the identifier form is ambiguous and that comments never reach a report;
@pigfoot chose it. Taking the set from the head's reports was added by Claude after an advisor review showed that Node
reports a file that fails to load as a failed test case of that file.

Edited at @pigfoot's request (2026-11-30), before the first release: the Rust consequence now says that module-file unit
tests cite behaviours (ADR-shared-00041) but cannot serve this check yet.

## Revisit when

* Matching by file often counts unrelated failures.
* A widely used runner writes neither a usable name nor a file for its tests.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
