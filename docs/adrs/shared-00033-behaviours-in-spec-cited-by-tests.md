---
id: ADR-shared-00033
title: "State a capability's behaviours in its spec as Given/When/Then blocks with an ID and status, cited by tests"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "src/**", "test/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-shared-00009, ADR-shared-00010, ADR-shared-00014, ADR-shared-00022, ADR-shared-00034, ADR-shared-00035, ADR-shared-00041, ADR-shared-00051]
---

# ADR-shared-00033: State a capability's behaviours in its spec as Given/When/Then blocks with an ID and status, cited by tests

## Context and Problem Statement

A spec states how a capability behaves (ADR-shared-00022), and code PRs cite the spec (ADR-shared-00010), but nothing
links a statement in the spec to the test that proves it. Whether the code does what the spec says is left to the
agent that wrote both, or to a later review. In this repository's own reviews of the validator spec (EGM reviews of
2026-11-29, not kept in the repository), many findings were spec sentences that did not match the code, and the
must-fix findings of the second round were rule defects and rule rows that misstated the code. When the
same agent writes the spec, the tests and the code, its tests confirm what it built, not what was asked: "Do not ask
the model to judge itself" ([prior-art spike, section 11](../spikes/2026-11-28-prior-art.md#11-working-with-models-felix-rieseberg)).

The author also wants an automated end-to-end harness to be able to find, per capability, what must be tested,
without reading the code, as in black-box testing.

Requirement-tracing tools already link requirements to tests, under other names
([spike, sections 2 to 4](../spikes/2026-11-29-tasks-and-behaviour-tracing.md#2-requirement-tracing-tools)):
OpenFastTrace keeps IDs in Markdown specs and scans any file for tags; reqstool keeps requirements in YAML with a
lifecycle; Doorstop fingerprints the text. Kubernetes writes each conformance test's description as a specification,
and withdrew KEP-960, which kept behaviours in separate YAML files linked from tests, because reworking the existing
tests to follow it "was more extensive than expected" and the separate reviewer pools it aimed at "have not proven
to be the bottleneck".

## Decision Drivers

* Each behaviour of a capability has a proof that a deterministic check can see, written before the code.
* A behaviour is stated in one place; a second copy drifts (the reason ADRs are revised in their own file,
  ADR-shared-00005).
* An end-to-end harness can learn what to test from the spec, without reading the code.
* Adopters write tests in any language; citing a behaviour must not depend on a test framework.
* The first checks need no test run (the "fails on the base" check comes later, with its own ADR).
* Teams adopt it per spec (ADR-shared-00014).

## Considered Options

* Behaviour blocks inside the spec's Behaviour section, with an ID, a status and Given/When/Then, cited by the ID's
  text in test files
* A separate `scenarios.yml` next to each spec
* Gherkin `.feature` files next to each spec, with IDs and status as tags
* An existing tracing tool (OpenFastTrace, reqstool) as a dependency
* Tests that cite spec sections, as test262 and Web Platform Tests do, without behaviour IDs or status
* No machine link; a review agent judges whether the tests cover the spec

## Decision Outcome

Chosen option: "Behaviour blocks inside the spec's Behaviour section, with an ID, a status and Given/When/Then,
cited by the ID's text in test files", because each behaviour is stated once, next to the rest of the spec, a check
can find its tests by searching text in any language, and the validator already reads specs.

* **Block.** Inside the `## Behaviour` section of `docs/specs/<capability>/spec.md`, a behaviour is a heading, at any
  level, whose text is `<behaviour ID>: <title>`; the ID format is ADR-shared-00034. The heading is
  followed directly by four bullets, in this order, each required:

  ```markdown
  ### <behaviour ID>: Report an ADR without Decision Drivers

  - Status: active
  - Given: an ADR whose body has no `## Decision Drivers` section
  - When: `dd-dev validate` runs on the repository
  - Then: it exits 1 and reports DDV-ADR-005 at the ADR's file and line
  ```

  A value may continue on the next lines, indented. Prose after the bullets is commentary, not part of the
  behaviour.
* **Status.** `planned` (stated, not yet proven), `active` (built and proven), or `retired: <reason>` (no longer
  true). A retired block stays in the spec so that its ID is not reused.
* **Black-box wording.** Given, When and Then use only what can be set up, done and observed at the capability's
  interface (commands, files, API calls, screens), not its internals. Any kind of test may prove a behaviour (a unit
  test is fine); the spec does not say which.
* **Citation.** A test cites a behaviour by containing its ID as text, in a test name or a comment. Test files are the
  files of ADR-shared-00041's default rule, which leaves out `fixtures/` and `testdata/` folders, where test inputs
  (such as fixture specs with their own behaviour IDs) live, plus the files the test globs in the config file include,
  minus those they exclude (ADR-shared-00051); the config is read from the base branch like the rest of the
  configuration (ADR-shared-00009).
* **Rules.** Every `active` behaviour is cited by at least one test file. A test file that cites an ID no spec
  defines is an error. A test file that cites a retired behaviour gets a warning until the citation or the test is
  removed, so that a spec PR can retire an `active` behaviour without touching tests (ADR-shared-00035 allows only
  Markdown under `docs/` in such a PR). IDs are unique within a capability.
* **Optional.** A spec with no behaviour blocks is valid. The Acceptance section stays for acceptance of the spec as a
  whole and may cite behaviour IDs.

### Consequences

* Good, because a spec states what each behaviour is and whether it is proven, in the same file.
* Good, because the validator can tell, without running anything, which `active` behaviours no test cites.
* Good, because a harness or a reviewer reads one block per behaviour, in black-box terms, to know what to test.
* Good, because citation works for any language and test framework.
* Bad, because a test that cites an ID passes the check even if it does not test the behaviour; that needs the
  "fails on the base" check or the review agent (ADR-shared-00035).
* Bad, because the validator's Markdown subset grows by the block syntax, and the syntax becomes a public interface.
* Bad, because an ID mentioned in an unrelated test file (a fixture, a list of IDs) counts as a citation.
* Bad, because a capability with many behaviours makes its spec long; a separate `design.md` (ADR-shared-00011)
  takes the design out, not the behaviours.

### Confirmation

Validator rules DDV-BHV-001, -002, -005, -006 and -013; this repository's validator and init specs use the blocks, and
their tests cite them.

## Pros and Cons of the Options

### A separate `scenarios.yml` next to each spec

* Good, because YAML is parsed with a schema, and a harness can read it directly.
* Good, because it can hold fields per scenario (level, environment, gate).
* Bad, because the spec's prose and the scenario state the same behaviour twice, and the two drift.
* Neutral, because Kubernetes withdrew separate behaviour files (KEP-960), but for the cost of reworking existing
  tests and a reviewer problem that did not materialise, not for drift between the two files; it is weak evidence
  either way.

### Gherkin `.feature` files next to each spec, with IDs and status as tags

* Good, because Gherkin is a known format for black-box acceptance tests, and runners such as Cucumber execute it.
* Bad, because it needs a Gherkin parser as a dependency, and status and IDs as tags are a convention on top of it.
* Bad, because unit-level behaviours read awkwardly in Gherkin, and step definitions are still code the implementing
  agent writes.
* Bad, because the behaviour moves out of the spec, as with a separate YAML file.

### An existing tracing tool (OpenFastTrace, reqstool) as a dependency

* Good, because the mechanism exists and is maintained; OpenFastTrace already scans any file for tags and checks
  coverage.
* Bad, because OpenFastTrace is GPL-3.0 and runs on Java, and reqstool runs on Python and cites requirements through
  language-specific annotations; either adds a runtime that dd-dev does not otherwise need (ADR-shared-00019).
* Bad, because neither knows dd-dev's gates (accepted ADRs, base-branch checks, the revision flow).

### Tests that cite spec sections, as test262 and Web Platform Tests do, without behaviour IDs or status

* Good, because no new syntax: a test names the section it covers.
* Bad, because a section holds several behaviours, so coverage cannot be checked per behaviour.
* Bad, because there is no status, so "stated but not built" cannot be told from "built".

### No machine link; a review agent judges whether the tests cover the spec

* Good, because it needs no syntax and no rule.
* Bad, because a model then judges work that a model wrote, which is what the outside judge is meant to avoid.
* Bad, because the result is not deterministic and cannot gate a merge on its own.

## More Information

Explore session of 2026-11-29. Claude first recommended a separate `scenarios.yml` (the second option); after the
research found KEP-960 and OpenFastTrace, Claude recommended behaviour blocks in the spec, and @pigfoot chose them.
Claude's argument overstated KEP-960 (its withdrawal was not about drift; corrected after review); the choice rests on
stating each behaviour once and on the validator already reading specs, and @pigfoot was told of the correction. On
scope, Claude proposed listing only black-box behaviours; @pigfoot said a behaviour is "how it is proven" and a unit
test may prove it, which settled on black-box wording with any kind of test. The block syntax, the status values,
the test globs and optional adoption were proposed by Claude and accepted by @pigfoot; the fixture exclusion and
reading the globs from the base branch were added by Claude after that review and accepted by @pigfoot with the ADR.
Edited after acceptance, before the file was committed, at @pigfoot's request (2026-11-29): a citation of a retired
behaviour became a warning instead of an error, because Claude found that with an error an `active` behaviour could
not be retired in one PR under ADR-shared-00035.
Edited after acceptance at @pigfoot's approval (2026-11-30), before the first release, without a revision: the default
test globs (everything under `test/`, `tests/` and `__tests__/`, and the names `*.test.*`, `*_test.*`, `*.spec.*`,
`test_*.py`) moved to ADR-shared-00041, which extends them for the languages of ADR-shared-00040.
Research: [spike on tasks and behaviour tracing](../spikes/2026-11-29-tasks-and-behaviour-tracing.md).

A later command will print the behaviours as JSON for harnesses; that changes the CLI (ADR-shared-00028) and is
decided when it is built.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

* Most `active` behaviours are proven only by tests that cite the ID without testing it.
* Specs become too long to read because of their behaviour blocks.

## Revisions

* r1, 2026-11-29, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-29, in the explore session, before
  the files were committed.
* r2, 2026-12-01, clarifying: the config's test globs add to and remove from the defaults, as ADR-shared-00051
  decides. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r3, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
