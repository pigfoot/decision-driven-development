---
id: ADR-shared-00015
title: "Use AGENTS.md as the only instruction file and keep other Markdown under docs/"
status: accepted
scope: shared
applies-to: ["AGENTS.md", "docs/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00015: Use AGENTS.md as the only instruction file and keep other Markdown under docs/

## Context and Problem Statement

Instruction files grow until agents cannot use them, and separate files per tool drift apart. Claude Code reads AGENTS.md when no CLAUDE.md exists (2.1.277 and later, per secondary sources).

## Decision Drivers

* One instruction file that every supported tool reads.
* Instructions must stay short enough for agents to use.
* A clean repository root.

## Considered Options

* AGENTS.md only, about one screen of rules and links; all other Markdown under docs/
* AGENTS.md plus CLAUDE.md
* Long AGENTS.md with inline content

## Decision Outcome

Chosen option: "AGENTS.md only, about one screen of rules and links; all other Markdown under docs/", because one short file that links into docs/ works across Claude Code, Codex and opencode.

"All other Markdown" means the repository's documents: decisions, specs, designs and research. Markdown that a tool
keeps in its own folder, such as dd-dev's templates and handoff in `.dd-dev/` and the skills in `.agents/skills/`
and `.claude/skills/`, and package content in `src/`, is not a document and stays where its tool needs it.

### Consequences

* Good, because one place for rules; a clean repository root.
* Bad, because a CLAUDE.md in a parent folder makes Claude Code ignore AGENTS.md; `init` can only warn about folders it can see.

### Confirmation

`dd-dev init` warns about a project `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` in the folder or a parent
(init spec, BHV-init-010, -011 and -019).

## Pros and Cons of the Options

### AGENTS.md plus CLAUDE.md

* Good, because works with Claude Code versions before 2.1.277.
* Bad, because two files drift apart; current Claude Code reads AGENTS.md when no CLAUDE.md exists (harness spike).

### Long AGENTS.md with inline content

* Good, because everything in one place.
* Bad, because instruction files grow until agents cannot use them ([prior-art spike, section 10](../spikes/2026-11-28-prior-art.md#10-agents-context-and-instructions)); Codex truncates combined AGENTS.md above 32 KiB (harness spike).

## More Information

Decided by the author in the explore session (2026-11-28). Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

Edited at @pigfoot's request (2026-11-30), before the first release: a figure from another project replaced with general
ones.

Edited at @pigfoot's request (2026-11-30), before the first release: stated that Markdown kept in tool folders and
package content is not a document under this decision, after the Goldfish review found the rule read as forbidding the
files `dd-dev init` writes.

## Revisit when

A supported harness stops reading AGENTS.md.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
