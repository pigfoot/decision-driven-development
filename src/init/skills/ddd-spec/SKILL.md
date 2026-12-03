---
name: ddd-spec
description: "Decision-Driven Development, step 3 of 5: write or change the living spec of a capability in docs/specs/<capability>/spec.md, built on accepted ADRs, with its rules and behaviours (Given, When, Then). New or changed behaviours are planned. Use after the ADRs a change needs are accepted, and before any code."
---

<!-- Managed by dd-dev {{version}}. An upgrade of dd-dev replaces this file; put your team's own rules in AGENTS.md. -->

# ddd-spec

This repository follows Decision-Driven Development (DDD, not Domain-Driven Design): decisions are recorded as ADRs,
specs build on accepted ADRs, and code builds on specs. The steps are `ddd-explore`, `ddd-decide`, `ddd-spec` (this
one), `ddd-build` and `ddd-review`.

## Start

1. Read `AGENTS.md`. Its rules apply throughout.
2. Read `.dd-dev/HANDOFF.md` if it exists, and check its claims against the repository before relying on them.
3. Read the capability's spec if it exists, and the ADRs it builds on.

## Do

1. **Work on a branch.** The base branch is the one the pull request will merge into, `main` unless the user says
   otherwise. Start this step on a new branch from it, unless the user says otherwise. Commit, push and open a pull
   request only when the user asks; the pull request holds only this step's work. Write its description from the
   repository's pull request template (`.github/pull_request_template.md`, or the one GitHub reads in this
   repository; with several in a `PULL_REQUEST_TEMPLATE/` folder, the one that fits the change): fill in each of its
   sections and pass the text with `gh pr create --body-file -`, never a description of another shape.
2. **List the choices** the spec makes. A choice that needs an ADR and has none stops the step: draft it with
   `ddd-decide` and ask the user.
3. **One spec per capability**, `docs/specs/<capability>/spec.md`, started from `.dd-dev/templates/spec.md` and
   edited in place as the capability grows.
4. **Cite only accepted ADRs.** The ADRs must be accepted on the base branch, not only in this branch. List them in
   `decisions`. A spec may keep citing an ADR that was superseded after the spec cited it, with a DDV-REF-002 warning
   that names the ADR in force, until a spec change moves it there; never add a superseded ADR. Every ADR mentioned in
   the `## Choices` section is in `decisions`; each Choices bullet cites the ADR it rests on, or starts with
   `spec-level:` and says why the choice stays inside the spec.
5. **Rules and behaviours.** State each requirement that holds for every case as a rule, in a heading under
   `## Behaviour`, and give it examples: behaviours with an ID `BHV-<capability>-NNN`, a status, and Given, When and
   Then. Write Given, When and Then in terms of what can be set up, done and observed at the capability's interface,
   not its internals.
6. **New and changed behaviours are `planned`.** A changed Given, When or Then sets the behaviour back to `planned`;
   it becomes `active` later, in the build step. A behaviour that is no longer true becomes
   `retired: <reason>`; never delete a behaviour block or reuse its ID.
7. Run `npx @decision-driven/dd-dev@{{version}} validate --base <base branch>` and fix every error.

## Do not

* Change code or tests in the same pull request as a behaviour's text; a spec pull request that changes behaviours
  changes only Markdown under `docs/`.
* Mark a behaviour `active` in this step.
* Change a decision in the spec; change its ADR with `ddd-decide`.

## End

1. Write `.dd-dev/HANDOFF.md`: the spec, the behaviours added or changed, the choices and who made them, open questions,
   and the next step (`ddd-build`). No secrets. `init` ignores it through `.dd-dev/.gitignore`; check with
   `git check-ignore -v .dd-dev/HANDOFF.md`, and if it is not ignored, ask the user to restore `.dd-dev/.gitignore` or
   to add the line `.dd-dev/HANDOFF.md` to `.git/info/exclude` (this clone only) or to a `.gitignore` (for everyone); in
   Codex's sandbox the user adds it, because an agent there cannot write `.git/`.
2. Tell the user what the spec now says and what is planned, and that `ddd-build` starts after this spec's pull
   request has merged. Open a pull request only when the user asks.
