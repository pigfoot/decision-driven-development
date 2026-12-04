# The validator

`dd-dev validate` checks the files the workflow writes: ADRs, specs, behaviours and the tests that cite them, task
files and the ADR index. It reads files only, with no network and no test run. The full definitions, with edge cases,
are in the [validator spec](../specs/validator/spec.md).

## With or without the validator

The workflow can be followed with `AGENTS.md` and a frontier model alone. The validator adds checks that do not depend
on the model; it costs a runtime and, for the CI checks, a CI job. A gate path is a file that changes the checks
themselves, such as the CI workflow, `AGENTS.md`, the skills or `CODEOWNERS`
([ADR-shared-00009](../adrs/shared-00009-enforce-rules-with-ci-validator.md)).

| | `AGENTS.md` and a model only | Validator run locally | Validator in CI ([setups](ci.md)) |
| --- | --- | --- | --- |
| Install | Nothing | Node 24 or later, or Bun; git 2.41.0 or later when the repository has `.git` | A GitHub Actions workflow from [the CI guide](ci.md); it sets up Node 24 and fetches the merge commit with a depth of 2 |
| Rules followed | As far as the model follows its instructions; smaller models drop instructions ([ADR-shared-00009](../adrs/shared-00009-enforce-rules-with-ci-validator.md)) | Checked when someone runs it | Checked on every pull request, by the version pinned on the base branch; with a ruleset that requires the check, a failing check blocks the merge |
| What is checked | Nothing deterministic | ADR format and IDs, specs citing ADRs only once they are accepted, behaviours and their test citations, task files, the index; with `--base`, also the base/head rules (a new behaviour starts `planned`, changed text goes back to `planned`, ...) | The same, on every pull request |
| Can be skipped | Yes | Yes, by not running it | Setup A: not by editing or deleting its workflows in the pull request. Setup B: by editing the workflow in the pull request. Both: by anyone with write access who forges the check, in the pull request or from another branch, or by changing the ruleset ([what neither stops](ci.md#what-neither-setup-stops)) |
| Needs your tests to run | No | No: it reads files only, with no network and no test run | No |
| Findings | None | One line per finding, `file:line`, with the fix | The same, in the `dd-dev` check's summary (setup A) or the job log (setup B) |

[Running dd-dev in CI](ci.md) has the two GitHub Actions setups to copy, and what each does not stop.

## Running it

Requirements: Node 24 or later, or Bun ([ADR-shared-00025](../adrs/shared-00025-node-24-minimum.md)); `AGENTS.md`
and the skills that `init` writes run it with `npx`, which needs npm. Run by hand, `bunx @decision-driven/dd-dev`
works too.

```bash
npx @decision-driven/dd-dev validate                # in the repository root
npx @decision-driven/dd-dev validate --base main    # also the base/head rules, against main
```

A repository set up with `dd-dev init` pins its version in `.dd-dev/version`, and its `AGENTS.md` tells agents to run
`npx @decision-driven/dd-dev@<that version>`.

| Command | Effect |
| --- | --- |
| `dd-dev validate [path]` | Check ADRs, specs, behaviours, task files and the index; one line per finding |
| `dd-dev validate --json [path]` | The same as one JSON document |
| `dd-dev validate --strict [path]` | Also exit 1 when there are only warnings; severities and the summary are unchanged |
| `dd-dev validate --base <ref> [path]` | Also compare with the merge base of `<ref>` and `HEAD`: the behaviour rules DDV-BHV-008 to -012. Needs git 2.41.0 or later and, in CI, enough history to join the two (a fetch depth of 2 for a pull request's merge commit) |
| `dd-dev index [--write] [path]` | Print the ADR index, or write it to `docs/adrs/index.md` |
| `dd-dev init [--process-adrs] [--dry-run] [path]` | Write `AGENTS.md`, the ADR index, the templates, `.dd-dev/version`, `.dd-dev/.gitignore`, the pull request template and the skills; see [Getting started](getting-started.md#what-init-writes) |
| `dd-dev --help`, `dd-dev --version` | Print the usage or the version |

`path` is the repository root (default: the current directory). Exit codes: `0` no errors, `1` errors found, `2`
the tool itself failed, for example on an unknown flag or a path that has none of `docs/adrs/`, `docs/specs/` and
`AGENTS.md`. Commands and flags are a public interface
([ADR-shared-00028](../adrs/shared-00028-cli-subcommands-public-interface.md)). Output example:

```text
docs/adrs/cache-00012-response-type.md:48:1 error DDV-ADR-007 Rejected option "One cache time for all responses" has no "* Bad, because" line. Say why the option was rejected.
1 error, 0 warnings in 23 files
```

The output formats and exit codes are a versioned public interface
([ADR-validator-00003](../adrs/validator-00003-validator-output-is-a-public-interface.md)); rule IDs never change
meaning ([ADR-validator-00002](../adrs/validator-00002-stable-validator-rule-ids.md)). JSON Schema files for the ADR,
spec and task-file front matter, the config file and the `--json` output are in [schema/](../../schema/).

## Test files and supported languages

Tests cite behaviours by ID. The validator finds test files with no configuration in the usual layouts of Rust, Go,
Java, Python, Kotlin, Swift and JavaScript/TypeScript
([ADR-shared-00040](../adrs/shared-00040-languages-supported-by-default.md)): folders named `test`, `tests` or
`__tests__` (any case), Xcode and SwiftPM targets ending in `Tests`, Gradle, Android and Kotlin Multiplatform source
sets such as `src/androidTest/` or `src/commonTest/`, and files named `*.test.*`, `*_test.*`, `*.spec.*`,
`test_*.py`, `tests.py` or `tests.rs`; never Markdown under `docs/` or anything under `fixtures/` or `testdata/`
([ADR-shared-00041](../adrs/shared-00041-default-test-file-rules.md)). A Rust unit test cites from its own module
file (`src/<module>/tests.rs`), not from a `tests` module inside the code's file.

When your tests live elsewhere, add them with `test-files` in `.dd-dev/config.yaml`; remove files the rule counts
with `extend-exclude`, which wins over `extend-include`. Entries are globs with the meaning of `applies-to` entries
([ADR-shared-00051](../adrs/shared-00051-test-files-extend-include-exclude.md)):

```yaml
test-files:
  extend-include: ["**/*_spec.rb", "cypress/e2e/**"]
  extend-exclude: ["test/helpers/**"]
```

Support covers finding test files for the citation checks. It does not run your tests.

## Config file: with or without

Settings live in one optional file, `.dd-dev/config.yaml`
([ADR-shared-00042](../adrs/shared-00042-config-file-location-and-format.md)). Its one key so far is `test-files`
(above); each key is added with the feature that reads it. Which file applies is in
[ADR-shared-00043](../adrs/shared-00043-config-in-force-from-the-base.md), and what happens when it is invalid in
[ADR-shared-00048](../adrs/shared-00048-reject-an-invalid-config.md). Its JSON Schema is
[schema/config.schema.json](../../schema/config.schema.json).

| | Without `.dd-dev/config.yaml` | With `.dd-dev/config.yaml` |
| --- | --- | --- |
| Setup | None; every setting has its default | Write and maintain the file; `CODEOWNERS` should name it, because it is a gate path |
| Fits | Repositories in the usual layouts of the supported languages | Repositories whose layout or rules differ from the defaults |
| When a change applies | Not applicable | With `--base`, the base's file applies: a change takes effect one pull request after it is merged |
| Local run vs CI | The same defaults everywhere | A local run without `--base` reads the working tree's file, so it can differ from CI |
| Mistakes | None possible | An unknown key, a wrong value or broken YAML stops the run (exit 2); on a pull request, an invalid file on the head is an error, so it cannot merge |
| Upgrades | Nothing to update | A key is removed only in a major release. A pull request that changes `.dd-dev/version` has its config checked against the schema that version publishes, fetched with `npm view`, so an upgrade and the config change it needs go in one pull request ([ADR-shared-00052](../adrs/shared-00052-head-config-against-head-version-schema.md)) |

## Validator rules

| Rule | Checks |
| --- | --- |
| DDV-ADR-001 | The ADR starts with front matter that parses as YAML, without duplicate keys |
| DDV-ADR-002 | Front matter matches the schema (required fields, status values, `follows-from` and `depends-on` entries, no unknown keys) |
| DDV-ADR-003 | ID format, scope, file name and title heading agree; no stray Markdown files in `docs/adrs/` or its subfolders |
| DDV-ADR-004 | IDs are unique |
| DDV-ADR-005 | Sections are present and in order |
| DDV-ADR-006 | Exactly one `Chosen option:` line, naming a listed option |
| DDV-ADR-007 | Every rejected option has Pros and Cons with at least one Bad line |
| DDV-ADR-008 | Decision Drivers is not empty |
| DDV-ADR-009 | `revision` equals the number of Revisions lines |
| DDV-ADR-010 | Superseded ADRs live in `superseded/`, rejected ones in `rejected/`; `superseded-by` chains end at an accepted ADR |
| DDV-ADR-011 | (warning) Decision Outcome looks like several bundled decisions |
| DDV-ADR-012 | (warning) The scope is `shared` or names a capability under `docs/specs/` |
| DDV-ADR-013 | Every `applies-to` entry is a glob git's `:(glob)` pathspec accepts, without the forms that match nothing, everything, or slowly |
| DDV-ADR-014 | Every ADR mentioned in an ADR's decision text (Decision Outcome before its first sub-heading) is listed in `depends-on`, except its predecessors |
| DDV-REF-001 | Every ADR ID mentioned outside code exists |
| DDV-REF-003 | (warning) A superseded ADR is mentioned outside ADRs; the finding names the ADR in force |
| DDV-REF-004 | (warning) In an ADR, a `depends-on` entry, or a proposed ADR's `follows-from` entry, names a superseded ADR; a person decides whether the decision still holds |
| DDV-SPEC-001 | Spec front matter matches the schema |
| DDV-SPEC-003 | A spec links its `design.md` when one exists |
| DDV-SPEC-004 | Specs live at `docs/specs/<capability>/spec.md`, and nowhere else |
| DDV-SPEC-005 | A spec has a Choices section; every choice cites an ADR or is marked `spec-level:` with a reason |
| DDV-SPEC-006 | Every ADR mentioned in the Choices section is listed in `decisions` |
| DDV-SPEC-007 | A spec cites only accepted or superseded ADRs, never proposed or rejected ones |
| DDV-SPEC-008 | With `--base`: a change does not add a superseded ADR to a spec's `decisions` |
| DDV-SPEC-009 | (warning) With `--base`: a spec the change adds or modifies cites no ADR that a proposed ADR names in `follows-from` |
| DDV-BHV-001 | Behaviour headings read `<ID>: <title>`, name their own capability and sit under `## Behaviour` |
| DDV-BHV-002 | A behaviour has the bullets Status, Given, When and Then, in order, with a valid status |
| DDV-BHV-003 | Behaviour IDs are unique in a spec |
| DDV-BHV-004 | A capability whose name ends in three digits has no behaviours |
| DDV-BHV-005 | Every `active` behaviour is cited by a test file |
| DDV-BHV-006 | Every behaviour ID a test file cites exists |
| DDV-BHV-007 | Every behaviour ID mentioned outside code in `AGENTS.md` or `docs/` exists |
| DDV-BHV-008 | With `--base`: a new behaviour starts `planned` |
| DDV-BHV-009 | With `--base`: a behaviour whose Given, When or Then changed is `planned` or retired |
| DDV-BHV-010 | With `--base`: a behaviour that becomes `active` keeps its text, and the change touches a test that cites it |
| DDV-BHV-011 | With `--base`: a behaviour leaves `active` only in a change to Markdown under `docs/` |
| DDV-BHV-012 | With `--base`: no behaviour disappears, and a retired one does not change |
| DDV-BHV-013 | (warning) A test file cites a retired behaviour |
| DDV-TASK-001 | Task-file front matter matches the schema |
| DDV-TASK-002 | Task files are named `<YYYY-MM-DD>-<slug>.md` and sit in `docs/tasks/` or `docs/tasks/archive/` |
| DDV-TASK-003 | Every behaviour a task file lists exists |
| DDV-TASK-004 | (warning) Every behaviour a task file lists is done, so it belongs in the archive |
| DDV-IDX-001 | `docs/adrs/index.md` is up to date |
| DDV-SKILL-001 | (warning) Both copies of a `ddd-` skill, in `.agents/skills/` and `.claude/skills/`, exist and match |
| DDV-CFG-001 | With `--base`: the head's `.dd-dev/config.yaml` is one YAML mapping without duplicate keys |
| DDV-CFG-002 | With `--base`: the head's config matches the schema of the version it pins |
| DDV-CFG-003 | With `--base`: every `test-files` entry is a glob the validator accepts, as for `applies-to` |
| DDV-CFG-004 | With `--base`: the head's `.dd-dev/version` holds a version whose published config schema the validator can read |
| DDV-CFG-005 | (warning) With `--base`: the head pins a version that publishes no config schema, so its config is not checked |
