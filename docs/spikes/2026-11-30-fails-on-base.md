# Spike: "fails on the base, passes on the head"

- Date: 2026-11-30
- Question: ADR-shared-00035 stage 1 "next" wants the tests that cite a newly `active` behaviour to fail on the base and
  pass on the head, where failing means an assertion failure, not a load or compile error. Can a tool tell these
  apart from what test runners report? What runs on the base side, how does a missing symbol behave there, how is it
  run safely in CI, and what happens to behaviours written for code that already exists?
- Method: each runner (JavaScript, Python, Go, Rust, Java) was run locally (macOS, 2026-11-30) on the same cases: a
  passing test, an assertion failure, an error thrown before any assertion, a skipped test, a time-out, a test file
  that imports a missing module, and one that imports a missing name from an existing module. Reports were read as
  the runner wrote them. Scripts are not kept; the cases are listed here so they can be rerun.
- Tags: [T] tested locally, [V] official documentation or source, [S] secondary source, [I] inference.
- Related: ADR-shared-00033, -00034, -00035; [tasks and behaviour tracing spike, section 4](2026-11-29-tasks-and-behaviour-tracing.md#4-fails-on-the-base-passes-on-the-head)
  (SWE-bench, tdd-guard, Stryker; not repeated here); [GitHub review and merge spike](2026-11-28-github-review-and-merge.md)
  (`pull_request`, `workflow_run`; not repeated here).

## 1. What runners report

There is no official JUnit XML specification; tools write different flavours of it
([testmoapp/junitxml](https://github.com/testmoapp/junitxml)) [S]. By convention `<failure>` is an assertion that did
not hold and `<error>` an unexpected problem ([cocotb JUnit reference](https://docs.cocotb.org/en/development/junit_reference.html)) [S],
but the runners below do not follow that convention the same way.

| Runner (version) | Report used | Assertion failure vs. error thrown before an assertion | Missing module / missing name | Skip | Time-out |
| --- | --- | --- | --- | --- | --- |
| Bun 1.4.5 | `--reporter=junit` | `<failure type="AssertionError">` vs. `type="TypeError"`; each test case also has an `assertions` count (0 when it threw first) | Both: the file is **absent** from the report; the console shows "Unhandled error between tests". A missing name is a `SyntaxError` at link time | `<skipped/>` | `type="TimeoutError"` |
| Node 26.13.1 `node --test` | `--test-reporter=junit` | Both `type="testCodeFailure"`; `ERR_ASSERTION` only in the text | Both: one failed test case **named after the file**, message "test failed" | `<skipped>` | `type="testTimeoutFailure"` |
| Node, same | a custom reporter (a module reading `test:fail` events) | `details.error.cause.name` is `AssertionError` (`code: ERR_ASSERTION`) vs. `TypeError` | as above | `skip: true` | `failureType: testTimeoutFailure` |
| Vitest 5.1.2 | `--reporter=junit` | `type="AssertionError"` vs. `type="TypeError"` | Missing module: a file-level failure `type="Error"`. Missing name: the test **runs** and fails with `TypeError: bonjour is not a function` | `<skipped/>` | `type="TestTimeoutError"` |
| Jest 30.5.2 | `jest-junit` 17.0.0 | No `type`; both are text (`Error: expect(received)...` vs. `TypeError: ...`) | Missing module: the suite is **absent** from the JUnit file. Missing name: runs, `TypeError` | `<skipped/>` | text "Exceeded timeout" |
| Jest, same | `--json` | `failureDetails[].matcherResult` exists only for a failed matcher | Missing module: file `status: failed`, "Test suite failed to run", no test results | `pending` | text |
| pytest 9.2.0 | `--junitxml` | `<failure>` without `type`; the message starts `AssertionError:` vs. `TypeError:` | Both: `<error message="collection failure">`, and **the whole run stops** unless `--continue-on-collection-errors` is given | `<skipped type="pytest.skip">` | with pytest-timeout: message `Failed: Timeout` |
| Go 1.27.4 | `go test -json` | No assertion concept: `t.Errorf` and a panic are both `Action: fail`; a panic shows `panic:` in the output **and ends the package's test binary**, so later tests in the package never run | `build-fail` and a `FailedBuild` field on the package; no test of it runs | `Action: skip` | `-timeout` is per binary: the package fails with `panic: test timed out` in the output and the test gets no `fail` event of its own |
| Rust 1.100.0, cargo-nextest 0.9.146 | nextest JUnit (`[profile.default.junit]`) | An `assert_eq!` failure is a panic like any other: both `type="test failure with exit code 101"`, message `panicked at <file:line>`; only the captured output holds ``assertion `left == right` failed`` | A missing name in one test target is a compile error that **stops the whole run**: no test runs and no report is written | an `#[ignore]` test is **absent** (`skipped="0"`) | `type="test timeout"` (nextest `slow-timeout` with `terminate-after`) |
| Rust, same | `cargo test` | text only; machine-readable output (`--format json`) needs the nightly compiler | as above | `ignored` in text | no per-test time-out |
| Java 27, JUnit 6.1.3 console | legacy XML (`--reports-dir`) | **Follows the convention**: `<failure type="org.opentest4j.AssertionFailedError">` vs. `<error type="java.lang.NullPointerException">` | A missing name is a `javac` error; nothing compiles, so nothing runs | `<skipped/>` | `<error type="java.util.concurrent.TimeoutException">` |

Findings:

1. Every runner reports enough to tell, per test, "ran and failed on an assertion" from "did not run" and from "ran
   and threw something else", but **the signal differs per runner** [T]: an exception class in an attribute (Bun,
   Vitest, Java), a structured event (Node with a custom reporter, Jest `--json`), the first word of a message
   (pytest), the captured output (Rust), or the absence of `panic:` in the output (Go). Only Java follows the
   `<failure>`/`<error>` convention. A generic JUnit reader can tell "failed" from "skipped" and "absent", but not an
   assertion failure from an error, because Node, Jest, pytest and Rust put both under `<failure>` [T].
2. A test that did not load is **absent** (Bun, Jest JUnit) or reported as a failed test case **named after the
   file** (Node, Vitest, pytest) [T]. That test case carries no behaviour ID in its name, but it does belong to the
   file (Node gives it the file's `file` attribute), so a check that counts every failed test of a citing file would
   mistake a load error for a failing test. Taking a behaviour's tests from the head's report and looking up the same
   tests on the base side avoids this, because the file-named test case does not exist on the head [T/I].
3. The time-out and skip outcomes are always distinguishable, except that Go reports a time-out only on the package
   and nextest leaves ignored tests out [T].
4. In compiled languages (Go, Rust, Java) a missing name is a compile error that stops a package, a crate's test
   target or the whole build, and pytest stops the whole run on a collection error unless told otherwise; one
   missing name can hide the results of unrelated tests [T].
5. **Where a behaviour ID can go so that the report carries it** [T]: Bun, Node, Vitest and Jest test names hold it
   as written; a pytest parametrize ID keeps it (`test_greeting[BHV-sample-001: greets a named user]`); a Go `t.Run`
   name keeps it with spaces turned into `_` (`TestGreeting/BHV-sample-001:_greets_a_named_user`), which still
   matches the ADR-shared-00034 pattern; a JUnit `@DisplayName` is **not** the test case name in the legacy XML
   (`assertion()`) and appears only as a `display-name:` line in its output. A Rust test or a plain Python or Go test
   function cannot hold the ID in its name, which ADR-shared-00034 already sends to a comment or a string; a comment
   never reaches a report.

6. **How a test is attributed to a file** [T]:

   | Report | `file` attribute | `classname` | Attributable to a file? |
   | --- | --- | --- | --- |
   | Bun | the test file | empty | yes |
   | Node `--test-reporter=junit` | absolute path of the test file | `test` | yes |
   | Vitest | none | the test file's path | yes, from `classname` |
   | Jest with `jest-junit` (defaults) | none | `<describe> <title>` | no; `jest-junit` has options to add the file |
   | pytest | none | dotted module (`tests.test_cases`) | yes, module to path |
   | Go with gotestsum 1.13.0 | none | package import path | to the package's folder only |
   | Rust, nextest | none | `<crate>::<binary>` for a file in `tests/`; `<crate>` alone for tests inside `src/` | integration tests yes; tests inside `src/` no |
   | Java, JUnit console | none | fully qualified class (`greet.CasesTest`) | yes, by the class-to-path convention |

   Rust tests inside `src/` are also not test files under ADR-shared-00033, so an ID cited there is not a citation at
   all; Rust behaviours need integration tests in `tests/` [I].

## 2. The base side, tried on a real change

The base side is the head's test files run against the base's code, as SWE-bench runs the PR's tests "before and
after" its non-test changes (previous spike, section 4) [V]. It was tried on this repository's commit `6909518`
(DDV-ADR-013, `applies-to` entries), twice, with `bun test --reporter=junit` [T]: first with only `src/` taken from
its parent `3d60de3`; then with every file of the change that is not a test file under ADR-shared-00033 (and not under
`fixtures/` or `testdata/`) restored from the parent, and the non-test files the change added removed (`src/glob.ts`,
two ADRs, a spike). The test results were the same, except that the spec-sync test passed in the second run, because
the spec was restored too:

- `test/glob.test.ts` imports the new `src/glob.ts`; the file is **absent** from the report (load error).
- The DDV-ADR-013 tests in `test/rules.test.ts` go through `validate`, the capability's interface, and need no new
  name: two fail with `AssertionError`, **without any stub**.
- Two others fail with `TypeError`, because they read a property of a finding that does not exist yet
  (`repo.findings().find(...)!.message`). The behaviour is missing on the base, but the test's style turns the
  failure into an error.
- Two "accepting" tests (an entry that is not a string is left to DDV-ADR-002; valid entries give no finding)
  **pass on the base**, because a rule that does not exist yet reports nothing. A behaviour that says something is
  *not* reported can only fail on the base if the base reports it wrongly.
- The spec-sync test fails on an assertion: the spec's table lists DDV-ADR-013 and the base's code does not.

What this shows [I]:

1. Stubs are needed only when a test names a symbol the PR adds. Tests that go through the capability's interface,
   as ADR-shared-00033's black-box wording already asks, fail on an assertion with no stub, provided they assert
   before they dereference (`expect(found).toHaveLength(1)` before `found[0].message`).
2. "Accept" behaviours (an allowance, or something that must not be reported) pass on the base by nature, like
   behaviours for existing code (section 4).
3. The base side must keep every test file **and the fixtures** at the head. ADR-shared-00033 does not count
   `fixtures/` and `testdata/` as test files; reverting them to the base would make a test fail on an assertion
   for the wrong reason. "Outside test folders" is not the rule, because Go keeps `_test.go` files and `testdata/`
   beside the code; the rule that worked is ADR-shared-00033's test-file definition plus `fixtures/` and
   `testdata/`.
4. Elsewhere a missing name is worse (section 1): it hides the file (Bun, Node), turns the failure into a
   `TypeError` (Vitest, Jest), or stops a package, a target or the whole run (Go, Rust, Java, pytest). tdd-guard asks
   for a "stub" step before the implementation for this reason (previous spike) [V]. Where stubs come from, if
   needed, is open: an earlier PR that adds them, or a base side built from the head with the bodies of changed
   functions removed, which is language-specific.

## 3. Running it in CI

- Both sides run the PR's test code, so the job runs untrusted code: it belongs in a `pull_request` job (no secrets,
  read-only token), and a trusted `workflow_run` job may read its report only as data (GitHub spike) [V/I].
- The report is written by a process that loads the PR's code, which can print or write any result; SWE-bench's
  harness checks the exit code against the parsed log because "a patch can print its own 'PASSED' lines" (previous
  spike) [V]. The check therefore catches mistakes, such as a citing test that cannot fail, and not an author who wants
  to deceive it; human review stays the guard against that [I].
- Running the suite twice doubles CI time for PRs that activate behaviours; only the citing tests need to run, which
  every runner above can select by name (`bun test -t`, `node --test --test-name-pattern`, `vitest -t`, `jest -t`,
  `pytest -k`, `go test -run`; each flag confirmed in the runner's `--help`) [T].

## 4. Behaviours written for code that already exists

When a behaviour is written for code that already works, as for the 178 validator behaviours converted on
2026-11-30, its tests pass on the base by construction, so "fails on the base" can never hold [T: PRs #2 and #4
changed no code under `src/`, so every citing test passes on their base too]. "Accept" behaviours pass on the base
for the same reason (section 2). Ways to still show that such a test can fail:

- **A mutation the PR supplies.** The PR carries a small patch to the code (kept outside `src/`, for example next to
  the task file); the check applies it to the head and requires the citing test to fail on an assertion. This is what
  was done by hand for BHV-validator-003 (two mutations, both caught). Runner-independent apart from the classifier;
  the reviewer judges whether the mutation is meaningful [I].
- **A mutation-testing tool** (Stryker for JS, mutmut for Python, and so on): a mutant killed by the citing test is
  evidence. Per language, slow, and not a pass/fail fact about one behaviour [I].
- **An explicit exemption**: the activating PR says the behaviour describes existing code, and the check lists it for
  the reviewer instead of failing. Cheap, but the claim is the author's [I].

## 5. What the ADR has to decide [I]

1. **How a report's test case maps to a behaviour ID.** Today a citation is the ID anywhere in a test file, a
   comment included; a report only carries test names. Either the ID must be in the test's reported name (fine for
   JS runners, pytest parametrize IDs and Go `t.Run`; not for Rust test functions or a JUnit `@DisplayName` in the
   legacy XML), or the check maps a test case to the file and line that cite the ID, which needs line numbers that
   not every report has.
2. What counts as failing on the base: any failure of a test that ran and was not skipped, or only an assertion
   failure (which needs a per-runner rule, section 1).
3. What a behaviour for existing code, and an "accept" behaviour, needs instead (sections 2 and 4).
4. How the result reaches dd-dev: dd-dev reads JUnit XML with per-runner rules (an XML parser is a new dependency,
   and the XML comes from untrusted code); the project runs an adapter that writes a small result file in a dd-dev
   format (test name and one of passed, assertion-failed, errored, skipped, timed-out, not-run); or dd-dev runs a
   configured test command itself, which the spec's Constraints exclude today. Each needs the undecided config file.
5. Whether the check gates the merge or only reports, given that its report comes from the PR's own code (section 3).
6. Whether to build the base-side run at all now, or keep stage 1 as it is and rely on the review agent (stage 2),
   as ADR-shared-00035's "Revisit when" anticipates if the check cannot be made reliable.
