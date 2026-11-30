---
id: ADR-shared-00009
title: "State each behaviour in its spec as a block with an ID, a status and Given, When and Then, and prove an active behaviour by a test that cites its ID"
status: proposed
scope: shared
applies-to: ["**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00009: State each behaviour in its spec as a block with an ID, a status and Given, When and Then, and prove an active behaviour by a test that cites its ID

## Context and Problem Statement

A spec says how a capability behaves, but nothing links a statement in the spec to the test that proves it. When the
same agent writes the spec, the tests and the code, its tests confirm what it built rather than what was asked. A
link that a tool can see, in any language and test framework, would show which behaviours are proven.

## Decision Drivers

* Each behaviour has a proof a deterministic check can see, written before the code.
* A behaviour is stated in one place; a second copy drifts.
* Tests in any language and framework can cite a behaviour.
* The check needs no test run.

## Considered Options

* Behaviour blocks in the spec's Behaviour section, with an ID, a status and Given, When and Then, cited by the ID's
  text in test files
* A separate scenarios file next to each spec
* Gherkin `.feature` files next to each spec
* No machine link; reviewers judge whether the tests cover the spec

## Decision Outcome

Chosen option: "Behaviour blocks in the spec's Behaviour section, with an ID, a status and Given, When and Then, cited
by the ID's text in test files", because each behaviour is stated once, next to the rest of the spec, and a tool can
find its tests by searching text in any language.

* A block is a heading in `## Behaviour` whose text is `<behaviour ID>: <title>`, followed by the bullets `Status`,
  `Given`, `When` and `Then`. The ID has the form `BHV-<capability>-NNN`, as in the spec template.
* Status is `planned` (stated, not yet proven), `active` (built and proven) or `retired: <reason>`; a retired block
  stays, so its ID is not reused.
* Given, When and Then use only what can be set up, done and observed at the capability's interface.
* Every `active` behaviour is cited by at least one test that checks its Given, When and Then. A test cites a behaviour
  by containing its ID as text, in its name or a comment.
* Test files are found by folder and name: a `test`, `tests` or `__tests__` folder, a test target such as
  `AppTests/`, a source set such as `src/test/` or `src/androidTest/`, or a name such as `*.test.*`, `*_test.*`,
  `*.spec.*`, `test_*.py`, `tests.py` or `tests.rs`. A Rust unit test cites from its own module file,
  `src/<module>/tests.rs`.

### Consequences

* Good, because the spec states what each behaviour is and whether it is proven, in one file.
* Good, because a tool can tell, without running anything, which `active` behaviours no test cites.
* Bad, because a test that cites an ID passes the check even if it does not test the behaviour.
* Bad, because an ID mentioned in an unrelated test file counts as a citation.

### Confirmation

`dd-dev validate` checks the block syntax and IDs (DDV-BHV-001, -002, -003, -004), that every `active` behaviour is
cited by a test file (DDV-BHV-005), that every ID cited in a test file or in Markdown exists (DDV-BHV-006, -007), and
warns about a citation of a retired behaviour (DDV-BHV-013). Whether a citing test checks its behaviour is not checked.
A spec with no behaviour blocks is valid. These checks run whether or not this ADR is accepted; rejecting the ADR does
not turn them off.

## Pros and Cons of the Options

### A separate scenarios file next to each spec

* Good, because a schema can check it and a harness can read it directly.
* Bad, because the spec's prose and the scenarios state the same behaviour twice, and the two drift.
* Bad, because `dd-dev validate` does not read a scenarios file.

### Gherkin `.feature` files next to each spec

* Good, because Gherkin is a known format with tools that run it.
* Bad, because the behaviour leaves the spec, and running it ties tests to a Gherkin runner.
* Bad, because `dd-dev validate` does not read `.feature` files.

### No machine link; reviewers judge whether the tests cover the spec

* Good, because there is no syntax to learn.
* Bad, because nothing deterministic shows which behaviours are proven.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* Citing tests often turn out not to test their behaviour.

## Revisions

* r1, initial. Proposed by dd-dev.
