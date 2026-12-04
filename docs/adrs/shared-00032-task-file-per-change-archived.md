---
id: ADR-shared-00032
title: "Track a multi-PR change in its own task file under docs/tasks/, archived when its behaviours are done"
status: accepted
scope: shared
applies-to: ["docs/tasks/**", "src/**", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-shared-00006, ADR-shared-00008, ADR-shared-00033, ADR-shared-00034]
---

# ADR-shared-00032: Track a multi-PR change in its own task file under docs/tasks/, archived when its behaviours are done

## Context and Problem Statement

Once a spec exists, someone has to plan and track the work that builds it. No ADR says where that plan lives. The
concept brief promises that a change to a decision "leaves a tracked task for what it does not fix" (ADR-shared-00006
settles that case with one GitHub issue per revision or supersede) and states that `docs/tasks/` is not used in
phase 1. Each skill ends with a handoff file (ADR-shared-00016), but no ADR says where it lives or whether it is
committed; in this repository it is `.agents/HANDOFF.md`, one person's session notes, ignored by git (AGENTS.md rule 8).

The spec-driven tools all keep a task list per feature or change, and differ in what happens when the work is done
([spike, section 1](../spikes/2026-11-29-tasks-and-behaviour-tracing.md#1-task-lists-in-spec-driven-tools)):
Spec Kit writes `specs/NNN-feature/tasks.md` with checkboxes and leaves keeping the feature folder after delivery to
the team; OpenSpec writes `changes/<name>/tasks.md` with checkboxes, moves the change folder to `changes/archive/`
when it is done, and only warns about unticked boxes; Kiro writes a `tasks.md` per feature and marks tasks completed,
and its documentation does not say what happens to finished tasks. In Spec Kit and OpenSpec "done" is a ticked
checkbox, which an agent or a person sets.

ADR-shared-00033 states each spec behaviour with an ID (ADR-shared-00034) and a status, and counts a behaviour as
built only when it is `active` and a test cites it. That gives a task list a "done" that a machine can decide.

## Decision Drivers

* A change that spans several PRs or several people needs a plan the whole team can read in the repository.
* Whether a plan is done is decided by a check, not by someone remembering to tick boxes.
* A task file grows with one change, not with all the work ever done, and two changes do not edit the same file.
* Agents do not take finished plans for current work.
* The layout follows what adopters know from OpenSpec and what dd-dev already does with ADRs (ADR-shared-00008).
* Task files are optional (ADR-shared-00014); a change that fits in one PR needs no file.

## Considered Options

* One task file per change in `docs/tasks/`, listing the behaviours it delivers, moved to `docs/tasks/archive/`
  when they are done
* No committed task file: the PR description, the skill handoff file and issues
* One `tasks.md` per capability, next to its spec
* Issues for all tasks, with sub-issues for the steps
* One task file per change, deleted when done
* One task file per change, kept in place and marked done
* One task file for the whole repository or release

## Decision Outcome

Chosen option: "One task file per change in `docs/tasks/`, listing the behaviours it delivers, moved to
`docs/tasks/archive/` when they are done", because it gives a multi-PR change a shared plan in the repository, its
"done" follows from the spec behaviours instead of from ticked boxes, and archiving keeps the record the way
OpenSpec and ADR-shared-00008 do without leaving finished plans where agents look for current work.

* **When.** A task file is for a change that spans several PRs or several people. A change that fits in one PR keeps
  its plan in the PR description. Work that changes no behaviour (a refactor, a follow-up, a revision's open items)
  goes to an issue, as revisions already do (ADR-shared-00006).
* **Where.** `docs/tasks/<YYYY-MM-DD>-<slug>.md`, dated on the day the file is created, `<slug>` in lowercase
  kebab-case. The file is created in the spec PR or in the first code PR of the change.
* **Front matter.** `title` (string), `owner` (a GitHub user or team, as in a spec) and `behaviours` (a list of at
  least one behaviour ID that the change adds, activates or revises); no other keys.
* **Body.** A heading with the title, then the steps as Markdown checkboxes, each stating how it is verified (a test,
  a command or an observable result). The checkboxes are for people and agents; no check reads them.
* **Done and archive.** The change is done when every behaviour it lists is `active` or retired. The PR that makes
  the last one so moves the file, unchanged, to `docs/tasks/archive/<YYYY-MM-DD>-<slug>.md`. Files in the archive are
  never edited again; checks skip them, and agents read them only when asked.
* **Configurable.** Both paths can be changed in the config file.

### Consequences

* Good, because a plan that several people or sessions share is in the repository, reviewed with the PRs that change
  it.
* Good, because "done" is decided from the spec, so a plan cannot be finished on paper while a behaviour still lacks
  a test.
* Good, because each change has its own file, so task files neither grow without end nor collide between changes.
* Good, because finished plans stay readable in the archive, grouped by change.
* Bad, because a plan for work that changes no behaviour has no file and lives in an issue, outside the repository.
* Bad, because the archive grows by one file per multi-PR change.
* Bad, because the steps inside a file can still be wrong or stale; only the behaviour list is checked.
* Bad, because a task file needs at least one behaviour ID, so a repository whose specs state no behaviours yet
  (behaviours are optional) cannot use task files until a spec does; this repository's validator spec is one.

### Confirmation

Validator rules DDV-TASK-001 to DDV-TASK-004.

## Pros and Cons of the Options

### No committed task file: the PR description, the skill handoff file and issues

* Good, because it adds no document type and no rule.
* Good, because it matches the concept brief's phase 1 plan.
* Bad, because a change spread over several PRs has no single plan in the repository; the handoff file is personal
  and ignored by git, and each PR description covers one PR.
* Bad, because an agent needs issue access to see what is left.

### One `tasks.md` per capability, next to its spec

* Good, because the plan sits next to the spec it builds, as in Spec Kit and Kiro.
* Bad, because the spec is a living document (ADR-shared-00022), so the task list next to it collects every change
  ever made to the capability and grows without end.
* Bad, because two changes to the same capability edit the same file.

### Issues for all tasks, with sub-issues for the steps

* Good, because issues have assignees, notifications and boards.
* Bad, because the plan is outside the repository: it is not reviewed with the PR, and agents need network access and
  credentials to read it.
* Bad, because one issue per step is heavy for a plan of a few steps.

### One task file per change, deleted when done

* Good, because no finished plan is left anywhere an agent may read it.
* Good, because the archive does not grow.
* Bad, because a finished plan can be found only through git history (`git log --diff-filter=D`), which few people
  or agents search.
* Bad, because no comparable tool documents this (OpenSpec archives finished changes; neither Spec Kit nor Kiro
  describes deleting them), which surprises adopters coming from them.

### One task file per change, kept in place and marked done

* Good, because the file never moves, so links to it stay valid.
* Bad, because finished and current plans share one folder, and agents read finished plans as current work unless
  they check a status field.
* Bad, because the folder grows with every change.

### One task file for the whole repository or release

* Good, because one file shows the whole plan, with dependencies and order between changes.
* Bad, because it is expected to grow with all the work ever done, as finished tasks and their status notes
  accumulate ([spike, section 1](../spikes/2026-11-29-tasks-and-behaviour-tracing.md#1-task-lists-in-spec-driven-tools)).
* Bad, because many PRs would edit it, so it is expected to become a merge hot spot.
* Bad, because release planning (order, estimates, people) is a team's own choice, which dd-dev leaves to the team
  (ADR-shared-00014).

## More Information

Explore session of 2026-11-29. Claude recommended no committed task file (the second option); @pigfoot chose one
file per change, together with behaviours that tests cite. Claude then proposed deleting a finished file; @pigfoot
pointed out that OpenSpec, Spec Kit and Kiro do not delete finished plans, Claude agreed, and the archive was chosen.
The details (the path and file name, the front matter keys, at least one behaviour per file, work without behaviours
in issues, archiving in the PR that finishes the last behaviour) were proposed by Claude and accepted by @pigfoot.
Research: [spike on tasks and behaviour tracing](../spikes/2026-11-29-tasks-and-behaviour-tracing.md).

When accepted, this ADR replaces the concept brief's statement that `docs/tasks/` is not used in phase 1; the brief
stays frozen, and the ADR wins where they differ.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

* Most multi-PR changes in adopting repositories end up planned in issues instead of task files.
* Agents still read archived task files as current work.

## Revisions

* r1, 2026-11-29, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-29, in the explore session, before
  the files were committed.
* r2, 2026-12-04, editorial: the Context says the issue of ADR-shared-00006 also covers supersedes, after its
  revision 2. Proposed by Claude; accepted by @pigfoot on 2026-12-04.
* r3, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
