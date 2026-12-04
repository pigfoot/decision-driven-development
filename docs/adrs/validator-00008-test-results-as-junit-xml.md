---
id: ADR-validator-00008
title: "Read test results as JUnit XML from a --results folder with head, base-side and mutation reports"
status: accepted
scope: validator
applies-to: ["src/**", "test/**", "docs/specs/validator/**", "package.json"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00028, ADR-shared-00037, ADR-shared-00038, ADR-shared-00039, ADR-validator-00001]
---

# ADR-validator-00008: Read test results as JUnit XML from a --results folder with head, base-side and mutation reports

## Context and Problem Statement

ADR-shared-00037 checks that a newly active behaviour's tests did not pass on the base side and pass on the head,
ADR-shared-00038 finds those tests in the reports, and ADR-shared-00039 adds a run with a mutation patch. The project's CI runs those tests; dd-dev runs no project code (validator spec,
Constraints). dd-dev therefore needs the results in a form every runner can produce, and it needs to know which run
each result belongs to.

The [fails-on-base spike](../spikes/2026-11-30-fails-on-base.md) found that every runner it tried writes JUnit XML,
directly or through a common companion: Bun, Node, Vitest, pytest and the JUnit console directly; Jest through
`jest-junit`; Rust through cargo-nextest; Go through tools such as gotestsum. There is no official JUnit XML
specification and the flavours differ, but all of them write `testcase` elements whose child is `failure`, `error`,
`skipped` or nothing. The check needs only that, a test's name, and the file it belongs to. The spike also found
how each report leads to the file: a `file` attribute (Bun, Node), the `classname` (Vitest's path, pytest's dotted
module, Java's class), a package folder (Go with gotestsum), a `<crate>::<binary>` suite for a file in `tests/`
(nextest); Jest's `jest-junit` writes none by default.

## Decision Drivers

* Works with the reports that CI setups already produce, in JavaScript, Python, Go, Rust and Java.
* dd-dev runs no project code and reads the reports as untrusted data.
* One flag, so a workflow passes all runs at once.
* No per-runner knowledge beyond attributing a test to its file.

## Considered Options

* JUnit XML files in a `--results` folder, with one subfolder per run
* A dd-dev JSON result format, written by an adapter per runner
* dd-dev runs a configured test command itself

## Decision Outcome

Chosen option: "JUnit XML files in a `--results` folder, with one subfolder per run", because nearly every runner
already writes it, the check needs only the part all flavours share, and dd-dev still runs no project code.

* **Flag.** `dd-dev validate --base <ref> --results <dir> [path]`. `--results` needs `--base`; without it, the checks
  of ADR-shared-00037 do not run. Adding the flag is not breaking (ADR-shared-00028).
* **Layout.** `<dir>/head/` holds the head's reports, `<dir>/base/` the base side's, and
  `<dir>/mutation/<behaviour ID>/` the reports of the run with that behaviour's mutation patch. Every `*.xml` file in
  these folders is read; a missing `head/` or `base/` folder, or a report that cannot be parsed, is a tool failure.
* **What is read.** Each `testcase` element: its `name`, its `file` attribute, its `classname`, and whether it has a
  `failure` or `error` child (did not pass), a `skipped` child (skipped) or neither (passed). A test that appears in
  no report did not run. Exception types and messages are not read.
* **Attributing a test to a file.** The `file` attribute when present, made relative to the repository root;
  otherwise a rule per report family, fixed and tested in the validator spec: a path in `classname` (Vitest), a
  dotted module to its `.py` file (pytest), a class to its source file under a test folder (Java), a package to its
  folder's `_test.go` files (Go), `<crate>::<binary>` to `tests/<binary>.rs` (nextest). A test that cannot be
  attributed counts only through its name (ADR-shared-00038).
* **Untrusted input.** The reports are written by the PR's code. The parser processes no DTD and no external entity,
  and dd-dev limits the size and number of the files it reads. The XML parser is a new dependency, chosen and
  approved in its own ADR when it is built, as the YAML parser was (ADR-validator-00001).

### Consequences

* Good, because adopters reuse the JUnit reports their CI already writes, in every language the spike tried.
* Good, because dd-dev stays a reader: it runs no test and no project code.
* Good, because the whole input of the check is one folder, which a workflow can pass as an artifact from an
  untrusted job to a trusted one.
* Bad, because dd-dev gains an XML parser dependency and parses untrusted XML.
* Bad, because attributing tests to files needs a rule per report family where reports carry no `file` attribute, and
  those rules can break when a runner changes its output.
* Bad, because Jest, Rust and Go need a companion tool (`jest-junit`, cargo-nextest, gotestsum or similar) to write
  JUnit XML.
* Bad, because the folder layout is a new public interface that workflows depend on.

### Confirmation

None yet. Intended: tests that read report fixtures written by each runner the spike tried, including a report with a
DTD that must not be expanded and an oversized report; and the validator spec's Commands table updated with the flag.

## Pros and Cons of the Options

### A dd-dev JSON result format, written by an adapter per runner

* Good, because dd-dev's core needs no XML parser, and the format can carry exactly the fields the check needs.
* Bad, because every project needs an adapter for its runner, or dd-dev must ship adapters, which parse the runners'
  XML anyway.
* Bad, because it adds a format to maintain beside the one runners already write.

### dd-dev runs a configured test command itself

* Good, because dd-dev could build the base side, apply mutation patches and run the tests in one step.
* Bad, because dd-dev would run the PR's code, which the validator spec's Constraints exclude, and which turns a
  reader into an executor that a trusted workflow must not call on untrusted code.
* Bad, because it needs a test command per project in the config file, which is not decided yet.

## More Information

Session of 2026-11-30. Claude proposed reading JUnit XML over a dd-dev format with adapters; @pigfoot chose JUnit XML.
The folder layout, the reading rules and the safety limits were added by Claude when drafting, for review with the
ADR.

## Revisit when

* A runner that adopters use cannot write JUnit XML.
* Attribution rules per report family keep breaking.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
