---
id: ADR-shared-00012
title: "Keep AGENTS.md as the only instruction file for agents, about one screen long"
status: proposed
scope: shared
applies-to: ["AGENTS.md", "CLAUDE.md", ".claude/CLAUDE.md", "CLAUDE.local.md"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00012: Keep AGENTS.md as the only instruction file for agents, about one screen long

## Context and Problem Statement

Agents read an instruction file at the start of each session. Codex and opencode read `AGENTS.md`; Claude Code reads
`AGENTS.md` too, but only when no `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` exists in the working folder
or a parent (Claude Code 2.1.277 and later, as of 2026). Two instruction files drift apart, and an instruction file
that keeps growing ends up too long for agents to follow.

## Decision Drivers

* One instruction file that every harness the team uses reads.
* Instructions short enough for agents to use.

## Considered Options

* `AGENTS.md` only, about one screen of rules and links
* `AGENTS.md` plus a `CLAUDE.md` that only imports it (a single `@AGENTS.md` line)
* `AGENTS.md` plus a harness-specific file with its own rules, such as `CLAUDE.md`
* A long `AGENTS.md` with all content inline

## Decision Outcome

Chosen option: "`AGENTS.md` only, about one screen of rules and links", because one short file is read by every
harness the team uses, and longer material is linked rather than copied in.

* No `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` in the repository: while one exists, Claude Code reads it
  instead of `AGENTS.md`.
* Material longer than a rule goes into its own document and is linked from `AGENTS.md`.

### Consequences

* Good, because there is one place for the rules every harness reads.
* Good, because the rules link to longer material instead of growing inline.
* Bad, because a `CLAUDE.md` in a parent folder outside the repository still makes Claude Code ignore `AGENTS.md`.
* Bad, because a Claude Code version older than 2.1.277 does not read `AGENTS.md` at all.

### Confirmation

Not checked by `dd-dev validate`. `dd-dev init` warns when it finds a `CLAUDE.md`, `.claude/CLAUDE.md` or
`CLAUDE.local.md` in the folder or a parent.

## Pros and Cons of the Options

### `AGENTS.md` plus a `CLAUDE.md` that only imports it (a single `@AGENTS.md` line)

* Good, because Claude Code versions that do not read `AGENTS.md` still get the rules, and the rules stay in one file.
* Bad, because a second file invites rules of its own, and then the two drift apart.

### `AGENTS.md` plus a harness-specific file with its own rules, such as `CLAUDE.md`

* Good, because each harness can get instructions written for it.
* Bad, because the two files drift apart, and Claude Code then ignores `AGENTS.md`.

### A long `AGENTS.md` with all content inline

* Good, because everything is in one place.
* Bad, because instruction files grow until agents cannot follow them, and some harnesses truncate long ones.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* A harness the team uses stops reading `AGENTS.md`, or Claude Code reads `AGENTS.md` alongside `CLAUDE.md`.

## Revisions

* r1, initial. Proposed by dd-dev.
