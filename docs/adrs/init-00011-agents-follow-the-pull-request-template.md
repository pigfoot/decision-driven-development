---
id: ADR-init-00011
title: "Tell agents to write pull request descriptions from the repository's template, in the skills and in AGENTS.md"
status: accepted
scope: init
applies-to: ["src/init/**", "test/**", "docs/specs/init/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00001, ADR-init-00008, ADR-init-00009]
---

# ADR-init-00011: Tell agents to write pull request descriptions from the repository's template, in the skills and in AGENTS.md

## Context and Problem Statement

A pull request template helps only if descriptions follow it (ADR-init-00009, ADR-init-00010). Agents usually open
pull requests with `gh pr create --body`, and `gh` then does not apply the repository's template; its `--template`
flag only sets the starting text ([gh pr create](https://cli.github.com/manual/gh_pr_create)). Users report that
agents bypass templates this way
([anthropics/claude-code#6802](https://github.com/anthropics/claude-code/issues/6802)), and a hosted agent's own
pull request button can skip them too ([openai/codex#6750](https://github.com/openai/codex/issues/6750)). The workflow skills that `init` writes (`ddd-explore`,
`ddd-decide`, `ddd-spec`, `ddd-build`) each have a step that opens a pull request when the user asks, and
`ddd-review` reads the pull request's description. Skills are managed files that an upgrade replaces; `AGENTS.md` is
a team file that an upgrade replaces only when unedited (ADR-init-00008). Agents also open pull requests outside the
skills, such as for a small fix.

## Decision Drivers

* An agent's pull request description follows the repository's template, dd-dev's or the team's own.
* Repositories that already adopted dd-dev get the instruction through `dd-dev upgrade`.
* Pull requests opened without a skill are covered too.
* `AGENTS.md` stays about one screen.

## Considered Options

* State it in the skills and in one line of `AGENTS.md`
* State it in the skills only
* State it in `AGENTS.md` only
* Rely on the agent

## Decision Outcome

Chosen option: "State it in the skills and in one line of `AGENTS.md`", because the skills reach every adopter through
an upgrade and the line in `AGENTS.md` covers the pull requests agents open without a skill.

* **The skills.** The step of `ddd-explore`, `ddd-decide`, `ddd-spec` and `ddd-build` that opens a pull request says:
  read the repository's pull request template (`.github/pull_request_template.md`, or wherever GitHub reads the
  repository's own; with several in a `PULL_REQUEST_TEMPLATE/` folder, the one that fits the change), fill in each of
  its sections, and pass the result with `gh pr create --body-file -`; never write
  a description of another shape. `--body-file -` reads the text from standard input, so no file is left in the
  working tree.
  `ddd-review` names the template's sections that the description leaves empty.
* **`AGENTS.md`.** One sentence in the Workflow section of every `AGENTS.md` text `init` writes (ADR-init-00001) says
  the same in short. It is not one of the numbered rules: those each rest on a process ADR, and this is how to use a
  tool rather than a decision, so no process ADR is added.
* The exact wording is the init spec's.

### Consequences

* Good, because agents following a skill or `AGENTS.md` write descriptions that the approver can read in the same
  order every time.
* Good, because an upgrade brings the instruction to every adopter through the skills, whatever its `AGENTS.md`.
* Good, because naming "the repository's template" also serves a team that kept its own.
* Bad, because the skills and `AGENTS.md` each grow by a line or two.
* Bad, because an edited `AGENTS.md` gets the new line only beside it after an upgrade (ADR-init-00006), so a pull
  request opened without a skill in such a repository still depends on the agent.

### Confirmation

The init spec states the lines; a test checks that each of the five skills and every `AGENTS.md` text hold them.

## Pros and Cons of the Options

### State it in the skills only

* Good, because only managed files change, and an upgrade brings it to every adopter.
* Bad, because a pull request an agent opens without a skill is not covered.

### State it in `AGENTS.md` only

* Good, because one line covers every pull request, with or without a skill.
* Bad, because an edited `AGENTS.md` is not replaced by an upgrade, so repositories that already adopted dd-dev and
  changed it do not get the line.

### Rely on the agent

* Good, because nothing changes.
* Bad, because agents are reported to bypass templates, so the template would often be left unused.

## More Information

Session of 2026-12-02. Claude found the reports that agents bypass templates with `gh pr create --body`, listed the
skills, `AGENTS.md` and relying on the agent, and recommended the skills. Claude then pointed out that agents also open
pull requests without a skill and added the option of the skills plus a line in `AGENTS.md`; @pigfoot chose it. A
fresh-context review pointed out that every numbered rule in `AGENTS.md` rests on a process ADR; Claude proposed the
Workflow section or a new rule with a process ADR, recommended the Workflow section, and @pigfoot chose it. The
`ddd-review` check and naming "the repository's
template" were proposed by Claude when drafting.

## Revisit when

* `gh` applies the repository's template when a body is given.
* Agents follow repository templates without being told.

## Revisions

* r1, 2026-12-02, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-02.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
