---
id: ADR-shared-00009
title: "Enforce the workflow rules with a validator that runs in CI from the base branch"
status: accepted
scope: shared
applies-to: [".github/**", "docs/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00009: Enforce the workflow rules with a validator that runs in CI from the base branch

## Context and Problem Statement

Rules written only in prompts are not followed reliably, especially by smaller models; checks in client hooks can be skipped. A PR could also edit the checks that judge it.

## Decision Drivers

* Checks must not be skippable.
* A PR must not edit the checks that judge it.
* The same rules must apply to every model and harness.

## Considered Options

* A validator in CI, run from the base branch, with gate paths worked out from the diff
* Rules in prompts and skills only
* Client-side git hooks

## Decision Outcome

Chosen option: "A validator in CI, run from the base branch, with gate paths worked out from the diff", because it is the only option the PR author cannot skip or edit within the same PR.

Gate paths: validator config, CI workflows, skills, review prompts, `AGENTS.md`, `CODEOWNERS`, the `.claude/skills` mirror, review model config, deleted or skipped tests. A PR touching them is marked as a gate change.

### Consequences

* Good, because the same rules apply to every model and harness.
* Bad, because needs CI and branch protection set up by the team.

### Confirmation

CI runs `dd-dev validate` on every pull request (`.github/workflows/ci.yml`). Not yet: running it from the base branch,
and gate paths.

## Pros and Cons of the Options

### Rules in prompts and skills only

* Good, because no CI setup.
* Bad, because not enforced; smaller models drop instructions; openspec-schemas' prompt-only rules contradicted each other.

### Client-side git hooks

* Good, because fast local feedback.
* Bad, because skippable with `--no-verify` or web edits; on-the-ground decision-driven-development's pre-commit-only checks failed.

## More Information

Decided by the author in the explore session (2026-11-28). (gates on ADRs before specs and specs before code). Running in CI from the base branch: Claude's proposal. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

Teams cannot run CI on their repository host.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
