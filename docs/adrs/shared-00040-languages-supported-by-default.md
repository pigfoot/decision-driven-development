---
id: ADR-shared-00040
title: "Find the tests of Rust, Go, Java, Python, Kotlin, Swift and JavaScript/TypeScript with no configuration, for the citation checks"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "src/**", "test/**", "README.md"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00033, ADR-shared-00037, ADR-shared-00041, ADR-validator-00008]
---

# ADR-shared-00040: Find the tests of Rust, Go, Java, Python, Kotlin, Swift and JavaScript/TypeScript with no configuration, for the citation checks

## Context and Problem Statement

dd-dev is meant for repositories in any language: a behaviour is cited by its ID's text in a test file
(ADR-shared-00033), and the fails-on-base check reads JUnit XML (ADR-validator-00008). Which files are test files is
set by default rules; no config key for them is decided yet (ADR-shared-00042). Nothing says which languages those defaults must serve.
The [default test-file rules spike](../spikes/2026-11-30-default-test-file-rules.md) found that the current defaults
find no Swift test at all, no instrumented, variant or multiplatform Kotlin test, no Django `tests.py` and no Rust
unit test written inline in a code file or in a `tests.rs` module file, while Go, Java, pytest and
JavaScript/TypeScript tests are found.

An adopter whose language is missed must write configuration before the first `dd-dev validate` passes, and until the
config file exists (not yet decided) cannot at all. The question is which languages work with no configuration, and
what "work" means.

## Decision Drivers

* An adopter in a common language runs `dd-dev validate` with no configuration, after `init`.
* The promise is testable: each supported language has layouts the validator's tests cover.
* The fails-on-base check stays optional (ADR-shared-00037 to -00039); support must not depend on a test report.
* The languages @pigfoot named for adopters, including Rust, Kotlin for Android and Swift.

## Considered Options

* Rust, Go, Java, Python, Kotlin, Swift and JavaScript/TypeScript, at the static check
* The same languages, at the static check and the fails-on-base check
* No language list; adopters set the test-file rules in the config file
* Keep the current defaults and document which layouts they miss

## Decision Outcome

Chosen option: "Rust, Go, Java, Python, Kotlin, Swift and JavaScript/TypeScript, at the static check", because it
covers the languages @pigfoot named, with JavaScript/TypeScript, which dd-dev is written in, and asks for nothing the
static check cannot deliver alone.

* **Supported** means: in the usual test layouts of the language, as recorded in the spike (section 1), the default
  test-file rules (ADR-shared-00041) find the tests, so citing a behaviour needs no configuration. For Rust, a
  citing unit test lives in its own module file (`tests.rs` or a `tests/` folder), not inline in the code's file.
* **Not part of it:** producing the JUnit XML reports of the fails-on-base check. Which runners and companion tools
  serve that check stays with ADR-validator-00008 and the CI-wiring ADR.
* Other languages are not excluded; their tests are found when they match the default rules, or later through the
  config file.

### Consequences

* Good, because Swift and Android projects work without configuration, which they do not today.
* Good, because the list is short enough that each language has fixture paths in the validator's tests.
* Good, because it is independent of test runners, so it holds for any runner that keeps tests in the usual layout.
* Bad, because the default rules must grow beyond plain folder and file names, and every addition can count a
  production file as a test file (spike, section 3).
* Bad, because a project with its own layout (Bazel, Buck, custom source sets) still needs the config file.
* Bad, because "supported" can be read as covering the fails-on-base check too; the docs must say it does not.

### Confirmation

The validator spec states the default test-file rules with a behaviour per language layout; the tests cite them. The
README lists the supported languages and what support covers.

## Pros and Cons of the Options

### The same languages, at the static check and the fails-on-base check

* Good, because an adopter gets every check of dd-dev with no extra work per language.
* Bad, because each language then needs a known way to write JUnit XML and to attribute a test case to a file; Swift
  (Xcode result bundles) and Kotlin were not tested in the fails-on-base spike.
* Bad, because the fails-on-base check is not built yet, so the promise could not be tested now.

### No language list; adopters set the test-file rules in the config file

* Good, because the validator holds no knowledge of languages.
* Bad, because every adopter whose layout the defaults miss writes configuration before the first run, against
  "thin `init`" in the concept brief.
* Bad, because the config file is not decided yet.

### Keep the current defaults and document which layouts they miss

* Good, because nothing changes.
* Bad, because Swift would not work at all and Android instrumented tests could not cite behaviours.

## More Information

Session of 2026-11-30. @pigfoot asked what an adopter writing Rust, or Kotlin for Android, must do to validate, then
named Rust, Go, Java, Python, Kotlin and Swift as languages to support by default; Claude added JavaScript/TypeScript,
already supported, to be settled with this ADR. Claude proposed the two levels (static check only, or also the
fails-on-base check); @pigfoot chose the static check only.

Edited at @pigfoot's request (2026-11-30), before the first release, after the Goldfish review: the title names what
"supported" means, and the config statement was brought up to date.

## Revisit when

* Adopters ask for a language whose usual layout the default rules miss.
* The fails-on-base check is built and its reports are known for each supported language.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30, JavaScript/TypeScript included.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
