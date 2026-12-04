---
id: ADR-init-00003
title: "Write each skill to both .agents/skills/ and .claude/skills/ as files dd-dev manages, which an upgrade replaces"
status: accepted
scope: init
applies-to: ["src/init/**", "src/rules/skill.ts", "docs/specs/init/**", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00002, ADR-shared-00016, ADR-shared-00017]
---

# ADR-init-00003: Write each skill to both .agents/skills/ and .claude/skills/ as files dd-dev manages, which an upgrade replaces

## Context and Problem Statement

Each workflow step is a skill named `ddd-<step>` (ADR-shared-00016, -00017) that `init` writes into an adopter's
repository. The harnesses read skills from different folders
([harness spike](../spikes/2026-11-28-harness-instructions-and-skills.md)): Codex reads `.agents/skills/`; opencode
reads `.agents/skills/` and `.claude/skills/`; Claude Code reads only `.claude/skills/`. On 2026-11-30 the Claude Code
documentation still lists `.claude/skills/<name>/SKILL.md` as the project location
([skills docs](https://code.claude.com/docs/en/skills)), and the request to read `.agents/skills/` is open
([anthropics/claude-code#31005](https://github.com/anthropics/claude-code/issues/31005)); that issue also reports that
symlinking the whole `.claude/skills/` folder fails because Claude Code writes its own files there. Git for Windows
checks out a committed symlink as a text file unless symlinks are enabled.

Codex's default sandbox also refuses an agent's writes to `.agents/` ([end-to-end spike](../spikes/2026-11-30-skills-end-to-end.md)),
which matters only to an agent that would edit a skill. The other files `init` writes belong to the team, which edits
them, so a later upgrade never overwrites an edited one
(ADR-init-00002). Skills are different: they carry dd-dev's instructions for each step, and the team's own rules
belong in `AGENTS.md` and its ADRs.

## Decision Drivers

* Every harness the toolkit supports finds the skills right after a clone, with no step per clone.
* Each harness reads the full instructions, with nothing it must follow to another file.
* Works on Windows without symlink rights.
* Only skill folders directly in `.agents/skills/` (opencode loads other Markdown there as skills).
* An upgrade can bring new skill text without merging by hand.

## Considered Options

* Full copies in both folders, committed, managed by dd-dev: an upgrade replaces both
* Full skills in `.agents/skills/`; in `.claude/skills/`, a pointer skill that tells the agent to read the full one
* Full skills in `.agents/skills/`, and a symlink per skill in `.claude/skills/` made in each clone and ignored by git
* Skills in `.claude/skills/` only

## Decision Outcome

Chosen option: "Full copies in both folders, committed, managed by dd-dev: an upgrade replaces both", because every
harness reads the full skill right after a clone on any platform, and replacing both copies on upgrade keeps them the
same without a second source to maintain.

* **Files.** `.agents/skills/ddd-<step>/SKILL.md` and `.claude/skills/ddd-<step>/SKILL.md`, byte for byte the same.
  Front matter holds only `name` (equal to the folder name) and `description`; `.agents/skills/` holds nothing but
  skill folders.
* **Managed by dd-dev.** The body starts with a comment saying that dd-dev manages the file, that an upgrade replaces
  it, and that the team's own rules go in `AGENTS.md`. `init` writes the skills like the other starter files: it
  never overwrites an existing one, and writes the same bytes for the same version (ADR-init-00002).
* **Upgrade.** The upgrade command, when it exists, replaces both copies of every skill with the new version's text,
  edited or not; the change shows in the pull request's diff. This differs from the team's files, which it never
  overwrites once edited.

### Consequences

* Good, because each harness reads the full instructions directly, with no pointer to follow.
* Good, because a clone works in Claude Code and Codex with no further step (both listed all five skills in the
  end-to-end spike); opencode and Windows are not checked yet.
* Good, because an upgrade brings the new skills without a merge.
* Bad, because a team's edit to a skill is lost at the next upgrade; only the pull request's diff shows it.
* Bad, because one copy can be edited and the other not, and the two differ until the next upgrade.
* Bad, because opencode, which reads both folders, would see each skill twice (not checked).
* Bad, because an agent in Codex's default sandbox cannot edit the `.agents/skills/` copy, so a deliberate team edit
  is made by a person or outside the sandbox.

### Confirmation

The `init` spec states the ten files with behaviours; a test checks that both copies of each skill are the same bytes
and that the front matter meets the strictest harness rules. Whether each harness lists the skills is checked in a
live run before the first release.

## Pros and Cons of the Options

### Full skills in `.agents/skills/`; in `.claude/skills/`, a pointer skill that tells the agent to read the full one

* Good, because each skill's instructions are in one file.
* Bad, because Claude Code reads the pointer first and must follow it to the full skill, which was not tested.
* Bad, because the `description` is still written twice.

### Full skills in `.agents/skills/`, and a symlink per skill in `.claude/skills/` made in each clone and ignored by git

* Good, because there is one copy and no pointer.
* Bad, because every person must run a command after each clone, and a forgotten run leaves Claude Code without
  skills and gives no sign of it.
* Bad, because Windows without symlink rights needs a copy instead.

### Skills in `.claude/skills/` only

* Good, because it is the simplest.
* Bad, because Codex does not read `.claude/skills/`.

## More Information

Session of 2026-11-30. @pigfoot asked for the skills before the first release. Claude checked that Claude Code still
reads only `.claude/skills/`, proposed four layouts and recommended pointer skills; @pigfoot first chose them, then
proposed full copies that dd-dev manages and an upgrade overwrites, unlike the ADRs; Claude agreed, and @pigfoot chose
that. OpenSpec also overwrites the skills it generates on `update` ([prior-art spike](../spikes/2026-11-28-prior-art.md)).
The harness spike had planned symlinks made per clone; this replaces that plan.
@pigfoot asked whether `init` should let the user pick the agents, as OpenSpec's `init` does for about forty tools;
Claude answered that the two folders cover the three supported harnesses, and recommended writing both with no
choice in the first `init`, leaving a flag for later; @pigfoot agreed.

## Revisit when

* Claude Code reads `.agents/skills/`; then `.claude/skills/` can go.
* Teams often lose skill edits at upgrades and need a way to extend a skill.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
