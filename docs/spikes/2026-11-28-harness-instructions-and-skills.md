# Spike: how Claude Code, Codex CLI and opencode read instructions, skills and hooks

- Date: 2026-11-28
- Method: official documentation, changelogs and source files only; nothing installed or run.
- Versions seen: Claude Code 2.1.332, Codex CLI rust-v0.172.0, opencode v2.4.2 (v1.19.6 still maintained).
- Tags: [V] verified in an official doc or source file, [S] secondary, [I] inference.
- Related decisions: ADR-shared-00015 (AGENTS.md only), ADR-shared-00016 (one skill set, two profiles), ADR-shared-00017 (skill prefix).

## Results

| Question | Claude Code | Codex CLI | opencode |
| --- | --- | --- | --- |
| Reads AGENTS.md | Yes, since 2.1.277 (2.1.281 added Bedrock, Vertex, gateways) [V] | Yes; first version not established [V/I] | Yes [V] |
| Other instruction files | A project-path `CLAUDE.md`, `.claude/CLAUDE.md` or `CLAUDE.local.md` replaces AGENTS.md by default; the global `~/.claude/CLAUDE.md` does not [V] | Reads CLAUDE.md only if listed in `project_doc_fallback_filenames` [V/I] | AGENTS.md wins over CLAUDE.md per directory; reads `~/.claude/CLAUDE.md` as global rules unless `~/.config/opencode/AGENTS.md` exists [V] |
| Setting | "Project instructions" in `/config`; ignored in project settings files [V] | `project_doc_fallback_filenames`, `project_doc_max_bytes` (32 KiB default) [V] | `instructions`, `OPENCODE_DISABLE_CLAUDE_CODE*` [V] |
| Skill folders | `.claude/skills` (and parents up to repo root), `~/.claude/skills`; **not** `.agents/skills` (open issue anthropics/claude-code#31005) [V] | `.agents/skills` (cwd up to repo root), `~/.agents/skills`, `/etc/codex/skills` [V] | `.opencode/skills`, `.claude/skills`, `.agents/skills`, global equivalents [V] |
| Follows symlinked skill folders | Yes [V] | Yes [V] | v2 yes (source) [V]; v1 not checked |
| Front matter | none required; `name` defaults to folder [V] | `description` required; `name` ≤ 64 chars [V] | v1: `name` (kebab-case, = folder, 1-64) and `description` (1-1024) required; v2: optional [V] |
| Hooks that inject context | SessionStart, UserPromptSubmit (stdout or `additionalContext`, max 10,000 chars) [V] | SessionStart, UserPromptSubmit; PreToolUse JSON only [V] | Plugins only; v1 compaction hook, v2 `context` hook; v1 and v2 plugin APIs differ [V] |
| Commit event | none (PreToolUse matched on `git commit`) [V/I] | none [V] | none [V] |
| Subagents | yes, `.claude/agents/*.md` [V] | yes, `.codex/agents/*.toml` [V] | yes, `mode: subagent` [V] |

Windows: Git for Windows disables symlinks by default; creating them needs Developer Mode or admin rights. With
`core.symlinks=false` a committed symlink checks out as a small text file containing the target path [V].

Standards: agents.md defines only the AGENTS.md file. The Agent Skills spec (agentskills.io) defines the skill
folder contents (`name` 1-64 chars, lowercase, must match the folder; `description` 1-1024) but not where skills
live; `.agents/skills` is "a widely-adopted convention" [V].

Sources: code.claude.com/docs/en/memory, /skills, /hooks, /sub-agents; learn.chatgpt.com/docs/agent-configuration/agents-md,
/docs/build-skills, /codex/hooks, /codex/subagents; opencode.ai/docs/rules, /skills, /build/plugins/server;
gitforwindows.org/symbolic-links; git-config documentation; agents.md; agentskills.io/specification.

## Findings that change the design

1. **ADR-shared-00015 holds.** All three read AGENTS.md. `init` warns about a project-path `CLAUDE.md`,
   `.claude/CLAUDE.md` or `CLAUDE.local.md`; it cannot override them through project settings. A global
   `~/.claude/CLAUDE.md` is harmless for Claude Code but is loaded by opencode as global rules; document this.
2. **Do not commit `.claude/skills` entries.** The brief planned "symlink, copy on Windows, checked by the
   validator", but git stores one form only and a committed symlink becomes a text stub on Windows. Instead
   `init` (and a `sync` command) creates relative symlinks, or copies where symlinks are unavailable, in each
   clone, and `.claude/skills/ddd-*` is gitignored. This is a design detail, not a change to an ADR.
3. **Skill front matter follows the strictest rules:** `name` equal to the folder name, kebab-case, ≤ 64 chars;
   `description` 1-1024 chars; only spec fields. `ddd-explore` and the other names comply.
4. **Nothing but skill folders directly in `.agents/skills/`.** opencode v2 loads any root-level `.md` there as a
   skill.
5. **Lite-profile reminder hooks:** SessionStart and UserPromptSubmit printing plain facts work the same way in
   Claude Code and Codex; opencode needs a plugin per major version, so it is out of phase 1. Never re-inject
   AGENTS.md itself (Claude Code would load it twice). Hooks stay optional (round 1 review).
6. **Checks before commit belong in a real git hook** (for example `core.hooksPath`), since no tool has a commit
   event; CI remains the enforcement point (ADR-shared-00009).
7. **Multi-lens review later is feasible in all three** (each has subagents, with different definition formats).

## Needs a live test

1. Claude Code with a `.claude/skills/<name>` that is a text stub (Windows clone): silent skip or error?
2. Claude Code following a relative symlink to `../../.agents/skills/<name>`, and live reload.
3. opencode v1.19.x: symlinks and duplicate skills found through both `.claude/skills` and `.agents/skills`.
4. Codex running `.codex/hooks.json` before a project is trusted.
5. Claude Code PreToolUse `additionalContext` reaching the model.
6. AGENTS.md not loading in the first Claude Code session after upgrading from 2.1.276 or earlier (documented).
7. Codex truncating combined AGENTS.md content above 32 KiB (keeps AGENTS.md short anyway).

## Live check, 2026-11-30

In a fresh folder written by the bundled `dd-dev init` (0.0.1, skills as full copies in `.agents/skills/` and
`.claude/skills/`, ADR-init-00003), with `git init` and no commit, each harness was asked in one headless prompt to
list its `ddd-` skills and quote rule 11 of `AGENTS.md` (run locally, not from documentation):

| Harness | Command | Skills listed | `AGENTS.md` rule 11 |
| --- | --- | --- | --- |
| Claude Code 2.1.332 | `claude -p` | `ddd-build`, `ddd-decide`, `ddd-explore`, `ddd-review`, `ddd-spec` | quoted word for word |
| Codex CLI 0.172.0 | `codex exec --sandbox read-only` | the same five | quoted word for word |
| opencode | not installed | not checked | not checked |

Items 1 to 3 of "Needs a live test" above no longer apply to dd-dev, which writes no symlinks; opencode's view of the
two copies is still unchecked.
