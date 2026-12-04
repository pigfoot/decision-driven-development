---
id: ADR-shared-00009
title: "Enforce the workflow rules with a validator that runs in CI from the base branch"
status: accepted
scope: shared
applies-to: [".github/**", "docs/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-shared-00049]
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

On GitHub, adopters run it with one of the setups of ADR-shared-00049. With `workflow_run`, a PR that edits or
deletes the workflows does not change the check that judges it; with `pull_request`, it does. Both catch mistakes and
drift, not intent: anyone with write access can forge a required check, by adding a workflow in the PR or from
another branch without a trace in the PR.

Gate paths: validator config, CI workflows, skills, review prompts, `AGENTS.md`, `CODEOWNERS`, the `.claude/skills` mirror, review model config, deleted or skipped tests. A PR touching them is marked as a gate change.

### Consequences

* Good, because the same rules apply to every model and harness.
* Bad, because needs CI and branch protection set up by the team.
* Bad, because on GitHub a person or agent with write access can forge the check; only a source that write access
  cannot use, such as a dedicated GitHub App, would stop that (ADR-shared-00049).

### Confirmation

For adopters: the two setups of ADR-shared-00049, in the user guide (ADR-shared-00050), run the base's version; they
were run in the [CI wiring spike](../spikes/2026-12-01-ci-wiring.md). In this repository, CI runs `dd-dev validate`
from source on every pull request (`.github/workflows/ci.yml`). Not yet: running this repository's check from the
base branch, and gate paths.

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

Revision 2 (clarifying, 2026-12-01): Claude proposed stating how the decision is carried out on GitHub and its limit,
after the CI wiring spike found that a check can be forged from another branch; @pigfoot chose the clarifying
revision. The rule is unchanged.

## Revisit when

Teams cannot run CI on their repository host.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-01, clarifying: the Decision Outcome names ADR-shared-00049 and states that the checks catch mistakes,
  not a forged check by someone with write access; a consequence and the Confirmation updated. Decided by @pigfoot.
* r3, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
