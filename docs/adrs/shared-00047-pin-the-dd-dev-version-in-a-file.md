---
id: ADR-shared-00047
title: "Pin the dd-dev version an adopter runs in .dd-dev/version, which dd-dev manages"
status: accepted
scope: shared
applies-to: ["src/**", "docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00001, ADR-init-00002, ADR-init-00003, ADR-shared-00009]
---

# ADR-shared-00047: Pin the dd-dev version an adopter runs in .dd-dev/version, which dd-dev manages

## Context and Problem Statement

An adopter's agents, people and CI run `dd-dev` many times a day. If each run takes whatever version is newest, an
upgrade happens without anyone deciding it, and the checks that judge a pull request can change under it
(ADR-shared-00009). The version must be pinned, and the pin must be one fact that `AGENTS.md`, the skills and CI agree
on. `AGENTS.md` belongs to the team and `dd-dev` never overwrites it (ADR-init-00002), while the skills are managed by
dd-dev and an upgrade replaces them (ADR-init-00003), so a version written into both drifts apart at the first
upgrade. Adopters write Rust, Swift, Go and other languages (ADR-shared-00040), not only Node.

## Decision Drivers

* One place holds the pinned version; everything that runs dd-dev reads it.
* An upgrade is a change the team makes in a pull request, and it changes one file.
* `AGENTS.md`, which the team owns, never needs an edit for an upgrade.
* Works for adopters whose projects are not Node projects.

## Considered Options

* A file `.dd-dev/version`, managed by dd-dev, read by `AGENTS.md`'s instructions, the skills and CI
* The version written into each command in `AGENTS.md` and the skills (`npx @decision-driven/dd-dev@0.0.1`)
* A `devDependencies` entry in the project's `package.json`

## Decision Outcome

Chosen option: "A file `.dd-dev/version`, managed by dd-dev, read by `AGENTS.md`'s instructions, the skills and CI",
because it keeps the pinned version in one file that an upgrade replaces, while `AGENTS.md` stays as the team wrote it.

* **The file.** `.dd-dev/version` holds one line, the version, such as `0.0.1`. `init` writes it; dd-dev manages it,
  and an upgrade replaces it.
* **`AGENTS.md`** tells agents and people to run `npx @decision-driven/dd-dev@<version>` with the version from
  `.dd-dev/version`; its commands name no version. Its links to the reasons for its rules still point at the tag of
  the version that wrote it (ADR-init-00001), since those reasons do not change with an upgrade.
* **The skills** name the version in their commands, because an upgrade replaces them together with the file.
* **CI** reads the file; how is the CI-wiring decision's.

### Consequences

* Good, because an upgrade changes one managed file and the skills, never the team's `AGENTS.md`.
* Good, because CI, agents and people run the same version.
* Good, because it needs nothing from a Node project.
* Bad, because a person typing a command must look up the version first.
* Bad, because the skills hold the version too, and an edited skill or a skipped upgrade step can leave them apart
  from the file.
* Bad, because running `npx` still needs Node, and an unpublished version does not resolve.

### Confirmation

The `init` spec states that `init` writes `.dd-dev/version` with the running version and that `AGENTS.md` names the
file and no version; the tests cite it.

## Pros and Cons of the Options

### The version written into each command in `AGENTS.md` and the skills (`npx @decision-driven/dd-dev@0.0.1`)

* Good, because a command can be copied and run as it is.
* Bad, because `AGENTS.md` is never overwritten, so after an upgrade it names the old version while the skills name
  the new one.

### A `devDependencies` entry in the project's `package.json`

* Good, because Node projects pin tools this way, and `npx dd-dev` then runs the installed version.
* Bad, because a Rust, Swift or Go project would need a `package.json` only for this.

## More Information

Session of 2026-11-30. The Goldfish review of the `init` spec found that `npx dd-dev@<version>` was a public interface
no ADR decided. Claude proposed the three options and recommended the file; @pigfoot chose it.

## Revisit when

* dd-dev ships as a standalone binary, so it no longer runs through `npx`.
* Adopters often find the skills and `.dd-dev/version` apart.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
