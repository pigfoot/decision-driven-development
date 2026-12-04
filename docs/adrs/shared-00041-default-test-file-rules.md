---
id: ADR-shared-00041
title: "Count a file as a test file by the test folders and names each supported ecosystem uses, never Markdown under docs/"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "src/**", "test/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00033, ADR-shared-00037, ADR-shared-00040]
---

# ADR-shared-00041: Count a file as a test file by the test folders and names each supported ecosystem uses, never Markdown under docs/

## Context and Problem Statement

Test files are where a behaviour is cited (ADR-shared-00033) and what the base side of the fails-on-base check keeps
as on the head (ADR-shared-00037). Their default rules today: a folder named exactly `test`, `tests` or `__tests__`,
or a file named `*.test.*`, `*_test.*`, `*.spec.*` or `test_*.py`, except under `fixtures/` or `testdata/`.
ADR-shared-00040 requires the defaults to find the tests of Rust, Go, Java, Python, Kotlin, Swift and
JavaScript/TypeScript in their usual layouts.

The [default test-file rules spike](../spikes/2026-11-30-default-test-file-rules.md) ran the current rule and
candidates over the file lists of 23 public repositories and 2 local scaffolds. The current rule misses Swift's
`Tests/` and `<Product>Tests/`, Kotlin's `androidTest`, `test<Variant>`, `commonTest` and `<target>Test`, Django's
`tests.py` and Rust's `tests.rs`. Tests sit under a top-level test folder in JavaScript, pytest and Swift projects,
but next to the code or in each module's `src/` in Go, Java, Kotlin, Django and Rust, so the rules must match at any
depth. A rule that looks for the word "test" in any folder name finds the missed tests but also counts production
folders (`playwright-test`, `ArgumentParserTestHelpers`, `TraceUpdatesTest`). The spike also found that a spec of a
capability named `test` or `tests` is a test file today, so its own behaviour headings cite themselves and DDV-BHV-005
stays silent.

## Decision Drivers

* Finds the usual test layouts of every language of ADR-shared-00040 (spike, section 1).
* Counts few production files as test files, because a test file is kept as on the head on the base side.
* Decided from paths alone: no file contents and no build tool, so the rule is cheap, the same on every platform, the
  same for a file's base and head versions, and runs no code from the repository.
* Never counts dd-dev's own documents as test files.

## Considered Options

* The test folders and names each supported ecosystem uses, at their place in the path
* A test word in any folder's camel-case name
* A test word in any folder's name, split at separators and at camel case
* The current rule
* The current rule with folder names compared without case
* Ask each language's build tool for its test sources
* The chosen rule with Rust citations only in `tests/`
* A Rust file that contains `#[cfg(test)]` is a test file
* A Rust file that contains `#[cfg(test)]` may cite behaviours but is not a test file for the base side

## Decision Outcome

Chosen option: "The test folders and names each supported ecosystem uses, at their place in the path", because in the
spike it finds every test of the supported languages in their usual layouts and counts none of the non-test folders
that broader rules count, from paths alone.

A file is a test file when it is not a Markdown file under `docs/` at the repository root, has no folder named
`fixtures` or `testdata` (compared without case), and one of these holds:

* **A test folder:** a folder of its path is named `test`, `tests` or `__tests__`, compared without case (generic;
  SwiftPM's `Tests/`).
* **A test target:** a folder of its path has a name that ends in `Tests`, with that case, after at least one
  character (Xcode and SwiftPM test targets: `CodeEditTests`, `CodeEditUITests`).
* **A test source set:** a folder directly inside a folder named `src` has a name that matches
  `^(test|[a-z][A-Za-z0-9]*Test)([A-Z][A-Za-z0-9]*)?$` and is not `testFixtures` (Gradle, Android and Kotlin
  Multiplatform: `test`, `testDemo`, `androidTest`, `androidTestDemoDebug`, `commonTest`, `iosArm64Test`,
  `androidHostTest`).
* **A test file name:** `*.test.*`, `*_test.*`, `*.spec.*`, `test_*.py`, `tests.py` (Django) or `tests.rs` (Rust).

For Rust, a unit test cites a behaviour from its own module file, `src/<module>/tests.rs` or
`src/<module>/tests/mod.rs`, not from a `tests` module written inside the code's file (ADR-shared-00040).

### Consequences

* Good, because Swift, Android, Kotlin Multiplatform, Django and Rust module-file tests are found with no
  configuration.
* Good, because in the spike's 23 repositories and 2 scaffolds every file counted before still counts, except Markdown
  under `docs/`, which this rule takes out on purpose.
* Good, because the non-test folders the broader rules count in the spike (`ArgumentParserTestHelpers`,
  `TraceUpdatesTest`, `playwright-test`, `react-test-renderer`) and Gradle's `testFixtures` are not counted.
* Good, because a spec, ADR or task file is never a test file, which ends the self-citation of a capability named
  `test`, while code under a top-level `docs/` folder (a Django app named `docs`, in the spike) still counts.
* Good, because the base side of ADR-shared-00037 works for a Rust module file: the code's file is restored, the test
  file kept, and the new test runs against the base code (tried in the spike).
* Bad, because a Rust module-file test cites a behaviour but cannot serve the fails-on-base check yet: its report entry
  is not attributed to the file (ADR-shared-00038).
* Bad, because the rule has four clauses, three tied to an ecosystem's convention, and grows when another ecosystem is
  supported.
* Bad, because a production folder whose name ends in `Tests`, such as a feature folder `ABTests`, is counted.
* Bad, because a Gradle source set outside `src/` (a custom `srcDir`) is found only if its folder is named `test` or
  `tests`.
* Bad, because a test folder named with a separator, such as `e2e-tests`, is not counted; its files count only when
  they are named `*.test.*` or `*.spec.*`.
* Bad, because a Rust unit test written inline, the layout the Rust Book shows first, cannot cite a behaviour.
* Bad, because a Rust test file whose `mod tests;` line the change adds is not compiled on the base side, so it is
  absent there (tried in the spike).

### Confirmation

The validator spec states this rule, with a behaviour per layout of the spike's section 1 and for the cases it must
not count (a test-helper target, a folder below `src/` that is not a source set, `testFixtures`, a spec of a
capability named `tests`); the tests cite them.

## Pros and Cons of the Options

### A test word in any folder's camel-case name

* Good, because one clause covers Swift, Xcode and Gradle folders alike.
* Good, because it finds the same tests as the chosen option in the spike's lists.
* Bad, because non-test folders count: observed in the spike, `ArgumentParserTestHelpers` (a library target of test
  helpers) and `TraceUpdatesTest` (a demo page); constructed, `TestFlight`, `XCTestSupport` and `testFixtures`.

### A test word in any folder's name, split at separators and at camel case

* Good, because folders such as `e2e-tests` and `integration-tests` count too.
* Bad, because production packages of testing tools count: `playwright-test`, `react-test-renderer`,
  `jest-test-result`, `cargo-test-support` (spike, section 3).

### The current rule

* Good, because nothing changes.
* Bad, because no Swift test and no Android instrumented test is found (spike, section 2).
* Bad, because a spec of a capability named `test` or `tests` cites its own behaviours.

### The current rule with folder names compared without case

* Good, because it finds Swift packages' `Tests/` with the smallest change.
* Bad, because Xcode test targets and Kotlin source sets are still missed.

### Ask each language's build tool for its test sources

* Good, because it is exact, custom layouts included (`swift package describe`, Gradle source sets, `go list`).
* Bad, because every toolchain must be installed where dd-dev runs, and the validator becomes slow.
* Bad, because the build files are code (`Package.swift`, `build.gradle.kts`): asking the tool runs the pull
  request's code, which the trusted gate must not do.

### The chosen rule with Rust citations only in `tests/`

* Good, because no Rust-specific name is added, and integration tests use only the crate's public interface, which
  fits the black-box wording ADR-shared-00033 asks of behaviours.
* Bad, because no Rust unit test can cite a behaviour, though unit tests are the layout the Rust Book shows first.

### A Rust file that contains `#[cfg(test)]` is a test file

* Good, because the inline layout of the Rust Book can cite.
* Bad, because the base side keeps such a file as on the head, with the new code in it, so its tests can never be
  seen failing.
* Bad, because the rule must read file contents, for the base and the head.

### A Rust file that contains `#[cfg(test)]` may cite behaviours but is not a test file for the base side

* Good, because the inline layout can cite, and the base side still restores the code.
* Bad, because the restored file has no new test, so the fails-on-base check always warns for such a behaviour.
* Bad, because an ID anywhere in the file, the production code included, counts as a citation.
* Bad, because "test file" would split into two notions with different rules.

## More Information

Session of 2026-11-30. Claude ran the rules in the spike and first proposed the camel-case word rule, with `tests.py`
and with `docs/` excluded; @pigfoot accepted it. Claude then found 7 test files under a top-level `docs/` folder of a
Django project in the spike's lists and narrowed the exclusion to Markdown files under `docs/`; @pigfoot accepted
that. For Rust inside `src/`, Claude proposed four options (only `tests/`; also `tests.rs`; two content-based ones);
@pigfoot chose `tests.rs`. Splitting at separators was dropped after an advisor review asked for repositories chosen
to break the rule. When asked to approve, @pigfoot asked whether there was something better; Claude proposed the
ecosystem rule, which in the spike finds the same tests and drops the observed non-test folders, and @pigfoot chose
it over the camel-case word rule.

ADR-shared-00033 stated the default rules before this ADR and now points here. ADR-shared-00038 says which Rust tests
can serve the fails-on-base check.

Edited at @pigfoot's request (2026-11-30), before the first release, after the Goldfish review: the claim about files
that stop counting and the Rust consequence were corrected.

## Revisit when

* A production folder is often counted as a test folder.
* A supported language changes its usual layout, such as a new Kotlin Multiplatform source-set convention.
* The config file is decided and can replace these defaults.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
