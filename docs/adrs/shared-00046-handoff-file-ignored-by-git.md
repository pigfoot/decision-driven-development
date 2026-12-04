---
id: ADR-shared-00046
title: "Write the handoff of each step to .dd-dev/HANDOFF.md, ignored through a .dd-dev/.gitignore that init writes"
status: accepted
scope: shared
applies-to: ["src/**", "docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00016]
---

# ADR-shared-00046: Write the handoff of each step to .dd-dev/HANDOFF.md, ignored through a .dd-dev/.gitignore that init writes

## Context and Problem Statement

Every skill ends by writing a handoff file, and in the lite profile each session starts from the previous step's
handoff (ADR-shared-00016). Where that file lives is not decided. A handoff holds what was done, what was decided and
by whom, the next action and the open questions; what must last goes into the ADRs, specs and pull requests anyway.

The next session may run in another harness than the last, so the path must be one that every supported harness can
read and write. The [end-to-end spike](../spikes/2026-11-30-skills-end-to-end.md) found that Codex's `workspace-write`
sandbox refuses writes to `.agents/` and `.codex/`, while `.dd-dev/`, `.claude/` and ordinary folders are writable.

## Decision Drivers

* The next session, in any supported harness, finds the handoff at one fixed path and can write it.
* Short-lived notes do not pile up in the repository or in the validator's documents.
* What must last is kept in ADRs, specs and pull requests, not in the handoff.
* `init` never edits a file the team owns, such as the root `.gitignore`.
* No question per clone.

## Considered Options

* `.dd-dev/HANDOFF.md`, ignored by a `.dd-dev/.gitignore` that `init` writes
* `.agents/HANDOFF.md`, kept out of git by the skill asking the user per clone
* One committed file per step, such as `docs/handoffs/<date>-<step>.md`
* No handoff file; each step's documents and pull request are the handoff
* Each harness's built-in memory

## Decision Outcome

Chosen option: "`.dd-dev/HANDOFF.md`, ignored by a `.dd-dev/.gitignore` that `init` writes", because every supported
harness can write it, it is one path for all of them, and the ignore rule ships with the repository without editing
the team's own files.

* Each skill ends by writing `.dd-dev/HANDOFF.md`: verified work and where it is, decisions and who made them, the next
  action, open questions, and commands that check the state. It never holds secrets.
* `init` writes `.dd-dev/.gitignore` with the line `HANDOFF.md`, so the handoff is ignored in every clone once that
  file is committed.
* Before writing the handoff, the skill checks with `git check-ignore` that it is ignored. If it is not, for example
  because `.dd-dev/.gitignore` was removed, it asks the user to restore that file or, if the user prefers, to add the
  line to `.git/info/exclude` (this clone only) or to a `.gitignore` (for everyone). An agent in Codex's sandbox cannot
  write `.git/`, so there the user adds the line.
* Each skill starts by reading `.dd-dev/HANDOFF.md` when it exists, and checks its claims against the repository.

### Consequences

* Good, because Claude Code and Codex read and write the same handoff (tested in the end-to-end spike); opencode is
  not checked yet.
* Good, because the repository holds no short-lived notes, and `init` adds a file instead of editing `.gitignore`.
* Good, because no clone needs a question about ignoring the file.
* Bad, because the handoff stays on one machine; another person or machine starts from the documents and pull
  requests.
* Bad, because `.dd-dev/` holds both committed files (config, templates) and an ignored one.

### Confirmation

The `init` spec states that `init` writes `.dd-dev/.gitignore` and that the handoff is ignored right after `init` in a
git repository; the skills' text states the path and the check. The end-to-end spike ran the skills in Claude Code and
Codex.

## Pros and Cons of the Options

### `.agents/HANDOFF.md`, kept out of git by the skill asking the user per clone

* Good, because `.agents/` already holds agent material.
* Bad, because Codex's `workspace-write` sandbox refuses writes there, so the handoff is lost in Codex's default mode.
* Bad, because each clone is asked once where to ignore it.

### One committed file per step, such as `docs/handoffs/<date>-<step>.md`

* Good, because every handoff is kept and shared.
* Bad, because short-lived notes pile up, and under `docs/` the validator reads them as documents.

### No handoff file; each step's documents and pull request are the handoff

* Good, because there are no extra files.
* Bad, because a step interrupted halfway has nowhere to record where it stopped.
* Bad, because it contradicts ADR-shared-00016, which ends every skill with a handoff file.

### Each harness's built-in memory

* Good, because the harness keeps it without any file in the repository.
* Bad, because one harness cannot read another's memory, so a session in another harness starts blind.
* Bad, because a skill cannot say where the memory is written or make the next session read it.

## More Information

Session of 2026-11-30. Claude proposed three places and recommended `.agents/HANDOFF.md`; @pigfoot chose it, and the
ADR was accepted. The end-to-end run then showed that Codex cannot write `.agents/`. Claude tested `.dd-dev/`,
`.claude/` and `.codex/` (only `.codex/` refused) and recommended `.dd-dev/HANDOFF.md`; @pigfoot asked about
`.codex/HANDOFF.md` (refused by the sandbox, and per harness) and about each harness's built-in memory (not shared
between harnesses), then asked how the file is ignored; Claude proposed the `.dd-dev/.gitignore` that `init` writes,
as Spec Kit writes a `.specify/.gitignore` (search summary, not read in its source). @pigfoot chose it.

Edited after acceptance at @pigfoot's approval (2026-11-30), before the file was committed, with the chosen option
changed from `.agents/HANDOFF.md`, instead of a superseding ADR.

Edited at @pigfoot's request (2026-11-30), before the first release, after the Goldfish review: the fallback now asks
the user, since Codex cannot write `.git/`, and opencode is marked as not checked. This ADR governs the handoff the
skills write in an adopter's repository; this repository's own session notes follow its AGENTS.md.

## Revisit when

* Teams want handoffs shared across machines.
* A supported harness refuses writes to `.dd-dev/`.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
