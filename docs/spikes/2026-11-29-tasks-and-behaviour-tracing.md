# Spike: tasks, and tracing spec behaviours to tests

- Date: 2026-11-29
- Method: read-only. Spec Kit and OpenSpec read from shallow clones; the tracing and conformance tools read by two
  Claude Code subagents from their repositories and official docs; Kiro from its documentation pages. Nothing was
  installed or run.
- Tags: [V] read in a primary source, [S] secondary source or search summary, [I] inference.
- Question (from the explore step): where adopters track tasks once specs exist, and how a spec's behaviours are
  traced to the tests that prove them, so that a deterministic check, not the implementing model, judges the
  result ("Do not ask the model to judge itself", [prior-art spike, section 11](2026-11-28-prior-art.md#11-working-with-models-felix-rieseberg)).
- Nothing below is decided until an ADR is accepted.

## 1. Task lists in spec-driven tools

- **Spec Kit 1.4.5** (commit 6ba8bee) [V]: `specs/NNN-feature/tasks.md`, lines `- [ ] T001 [P] [US1] description`
  (`[P]` parallel, `[US1]` user story). Spec requirements carry IDs `FR-001` and success criteria `SC-001`
  (`templates/spec-template.md`). `analyze` (a prompt, not a program) maps tasks to requirements and reports
  "Requirements with zero associated tasks" and "Tasks with no mapped requirement/story"
  (`templates/commands/analyze.md`). `converge` only appends tasks. The core `taskstoissues` command was deprecated
  in 1.1.3 and removed in 1.3.0 in favour of the optional `github` extension (`CHANGELOG.md`).
- **OpenSpec 2.2.0** (commit f1cd852) [V]: `changes/<name>/tasks.md`; "Each tracked task MUST be a checkbox:
  `- [ ] X.Y Task description`", parsed by `apply` for progress; "Each task MUST state how to verify completion"
  (`schemas/spec-driven/schema.yaml`). Archiving with open tasks only warns (`src/core/archive.ts`). Specs hold
  `#### Scenario:` blocks in WHEN/THEN form; nothing links them to tests.
- **Kiro** (docs, 2026-11-29) [V]: one `requirements.md` (EARS: "WHEN ... THE SYSTEM SHALL ..."), `design.md` and
  `tasks.md` per feature; tasks are marked in progress or completed, and "Sync Files" marks completed tasks. How a
  task cites a requirement is not stated. Property-based tests keep "a clear, traceable link between your
  requirements and the tests", shown on hover in the IDE; how the link is stored is not stated
  (kiro.dev/docs/specs/, /best-practices/, /correctness/).
- [I] A long-lived shared task file grows with the amount of work done, not with the size of the behaviour, and
  becomes a merge hot spot; a per-change file that is deleted when done, or an issue, does not.

## 2. Requirement-tracing tools

| Tool | Where behaviours live | How tests point at them | Deterministic checks | Text-change handling |
| --- | --- | --- | --- | --- |
| OpenFastTrace 4.12.1 (GPL-3.0, 2026-11-27) | Markdown, ID `type~name~revision`, `Needs: impl, utest`, `Status:` | Text tag in any comment, `[impl->dsn~name~1]`; Gherkin `@id:` tags | Uncovered `Needs`, outdated, orphaned, duplicate, ambiguous links; `oft trace` exits 1 | Revision in the ID; bumping it voids every link (manual bump) |
| Doorstop v3.2 (LGPL-3.0, 2026-07-10) | One YAML or Markdown file per item | The item lists test file paths | Unknown link, inactive parent, item without children, unreviewed changes, cycles | SHA-256 fingerprint of text and links; a changed parent makes links "suspect" until cleared |
| reqstool 1.1.0 (MIT, 2026-11-29) | `requirements.yml` (`id`, `revision`, `state: draft/effective/deprecated/obsolete`), `svcs.yml` verification cases | Language-specific annotations (`@SVCs("SVC_x")`), results from JUnit XML | Requirement without verification case, dangling and duplicate IDs; `status --check-all-reqs-met` exit code | None (`revision` records when it was added) |
| Sphinx-needs v9.3.0 (MIT, 2026-11-19) | RST/MyST directives with `:id:`, `:status:` | pytest decorator writing JUnit properties; comment markers for code | Dead links, duplicate IDs, minimum back-links; fails under `sphinx-build -W` | None |
| StrictDoc 0.32.2 (Apache-2.0, 2026-11-26) | `.sdoc` or Markdown requirement blocks | `@relation(REQ-1, role=Test)` in comments | Unknown UIDs; no built-in coverage gate | None |
| LOBSTER 1.1.1 (AGPL-3.0, 2026-11-25) | External requirement tools | `lobster-trace:` comment tags | Dangling and missing up/down references | Version pins for some sources |

All [V] from each repository's docs or source. Executable-spec tools (Gauge, Concordion) have per-scenario
status but no IDs and no coverage check; Cucumber's docs say tags "can refer to IDs in external systems" with no
built-in checker [V].

[I] No tool forbids the change that implements a behaviour from editing that behaviour's text; that rule would be
dd-dev's own.

## 3. Conformance suites

- **Kubernetes** (HEAD ce9710e) [V]: `test/conformance/testdata/conformance.yaml` is generated from a
  `Release:/Testname:/Description:` comment before `framework.ConformanceIt`; `hack/verify-conformance-yaml.sh`
  regenerates it and fails on a diff. The file has its own OWNERS (`no_parent_owners: true`). The description is
  "meant to be a 'specification'", readable "without having to read the test's code". A promotion PR "contains no
  other modifications to test source code", and the test must have "no flakes ... for at least two weeks".
- **Kubernetes KEP-960** [V]: separate `behaviors/<sig>/<suite>.yaml` files with behaviour IDs, linked from tests,
  were withdrawn because reworking existing tests "was more extensive than expected" and separate reviewer pools
  "have not proven to be the bottleneck"; the files were removed in PR #96014 (2020).
- **test262** (HEAD 4e4505c) [V]: test front matter `esid` points at a spec section; `info` quotes are discouraged
  because they go stale; `negative: {phase, type}` states how a test must fail. The lint checks only the format of
  `esid`.
- **Web Platform Tests** (HEAD 7171919) [V]: `<link rel="help">` or `// META: spec=` links tests to specs (lint
  enforced only under `css/`); CI runs affected tests at head and at the base, reporting only
  (`--no-fail-on-unexpected`), and repeats them ten times for stability.

## 4. "Fails on the base, passes on the head"

- **SWE-bench** (paper, ICLR 2024, section 2.1) [V]: tests are run before and after the PR's non-test changes;
  instances need at least one test that goes from fail to pass. In the code, `test_failed = case not in sm or status
  in {FAILED, ERROR}` (`getters.py`), so a test that was never collected counts as failed; import and attribute
  errors are filtered afterwards by a text match in a notebook. The current harness checks the runner's exit code
  against the parsed log because "a patch can print its own 'PASSED' lines" (#620).
- **SWE-bench Verified** [S]: many tests were "overly specific" or "unrelated to the issue"; 68.3% of samples were
  filtered out.
- **tdd-guard 1.7.0** (MIT) [V]: a Claude Code hook that sends test results to a model with the rule "The test must
  fail for the RIGHT reason (not syntax/import errors)", distinguishing "no tests ran", "errored before its
  assertion" and "Assertion failure"; at the first two stages only stubs or signature fixes are allowed. Not
  deterministic and not run in CI.
- **Stryker 10.1.1** (Apache-2.0) [V]: mutation reports list `coveredBy` and `killedBy` test IDs per mutant; no tool
  found that links mutation results to requirement IDs [S].
- [I] None of these decides deterministically that a test failed on its assertion rather than on loading. A
  definition that would: the test was collected and ran on the base and ended in an assertion failure; a missing
  test, a load or compile error, an error before any assertion, a skip or a time-out does not count. Because a new
  symbol is missing on the base, this needs the PR's interface stubs to exist on the base side (tdd-guard's stub
  step), and whether a runner's report can tell an assertion failure from an error is to be tested per runner.

## 5. What is worth borrowing [I]

1. OpenFastTrace: behaviour IDs inside the Markdown spec, a language-agnostic text tag in tests, a coverage check
   with an exit code.
2. Doorstop: an automatic fingerprint of the behaviour text, so a text change is detected without relying on a
   manual revision bump.
3. reqstool: a lifecycle in which only one state demands coverage, and a reason for retired states.
4. Kubernetes: behaviour text written as a specification readable without the test code; a promotion change that
   touches nothing but the marker. KEP-960's withdrawal (rework of existing tests, reviewer pools not the bottleneck)
   says little about where behaviour text should live.
5. SWE-bench and tdd-guard: the definition of a real red in section 4, and checking exit codes against reports.
