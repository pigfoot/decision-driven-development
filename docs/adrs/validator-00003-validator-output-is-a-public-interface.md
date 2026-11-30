---
id: ADR-validator-00003
title: "Treat the validator's output formats and exit codes as a versioned public interface"
status: accepted
scope: validator
applies-to: ["src/**", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-validator-00003: Treat the validator's output formats and exit codes as a versioned public interface

## Context and Problem Statement

Adopters' CI jobs, editors and agents read the validator's output: a human-readable line per finding, a JSON
document with `--json`, and the exit code. If these change without notice, adopters' scripts and agents break.

## Decision Drivers

* Adopters' scripts and agents must keep working across validator releases.
* Agents need a machine-readable form; people need one line per finding they can click.
* The formats must still be able to grow.

## Considered Options

* A versioned interface: human line `file:line:column severity rule message`, JSON with a top-level `version`, exit codes 0 (no errors), 1 (errors), 2 (tool failure); breaking changes only with a new JSON `version` and a major package release
* Unversioned output that may change in any release
* JSON only

## Decision Outcome

Chosen option: "A versioned interface: human line `file:line:column severity rule message`, JSON with a top-level
`version`, exit codes 0 (no errors), 1 (errors), 2 (tool failure); breaking changes only with a new JSON `version`
and a major package release", because adopters can rely on it while fields can still be added within a version.

Adding a field to the JSON or a new rule is not breaking. Removing or renaming a field, changing an exit-code
meaning or the human line layout is breaking. The JSON schema is published with the package.

### Consequences

* Good, because CI scripts and agents can depend on the output.
* Bad, because breaking changes need a major release and a migration note.

### Confirmation

`test/cli.test.ts` checks `--json` output against the output schema (validator spec, Acceptance 3).

## Pros and Cons of the Options

### Unversioned output that may change in any release

* Good, because the format can evolve freely.
* Bad, because adopters' scripts and agents break without warning.

### JSON only

* Good, because one format to maintain.
* Bad, because people reading CI logs and editors that link `file:line` lose a readable form.

## More Information

Decided by the author on 2026-11-28; first written in the validator spec and moved here under ADR-shared-00024
(public interface).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

A standard report format (for example SARIF) is requested by adopters.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
