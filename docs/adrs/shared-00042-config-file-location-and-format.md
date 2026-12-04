---
id: ADR-shared-00042
title: "Keep dd-dev's settings in one YAML file, .dd-dev/config.yaml"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "src/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00002, ADR-shared-00009, ADR-shared-00020, ADR-shared-00028, ADR-shared-00043, ADR-shared-00046, ADR-shared-00047, ADR-shared-00048, ADR-validator-00001]
---

# ADR-shared-00042: Keep dd-dev's settings in one YAML file, .dd-dev/config.yaml

## Context and Problem Statement

Several decisions leave a setting to "the config file": the test-file rules (ADR-shared-00033, -00041), the task-file
paths (ADR-shared-00032), the gate paths and the review model (ADR-shared-00009), and each people rule, which ships as
a default that can be turned off (ADR-shared-00014). ADR-shared-00020 validates the config with Zod, and the
verdict record names a config hash (concept brief). Where the file lives and what format it has are not decided, and
`init` (concept brief, "What `init` creates") must know both.

The concept brief allows only `AGENTS.md`, `README.md`, `LICENSE` and tool folders at the repository root. The config
is a gate path (ADR-shared-00009): a pull request that changes it is marked, and `CODEOWNERS` names it.

## Decision Drivers

* One fixed path, so the gate-path list and `CODEOWNERS` name it exactly and no second file can shadow it.
* One file, so the verdict record's config hash is one blob ID.
* Data, not code: reading it must not run anything from the repository (the reason ADR-shared-00041 does not ask
  build tools).
* Not a file at the repository root.
* Readable and commentable by people of any language community; parsed with what dd-dev already uses.
* Not tied to one hosting service or one harness.

## Considered Options

* `.dd-dev/config.yaml`
* `.agents/dd-dev.yaml`
* `.github/dd-dev.yml`
* `dd-dev.yaml` at the repository root
* Several accepted names and places, the first found wins
* `.dd-dev/config.json`
* `.dd-dev/config.toml`
* `dd-dev.config.ts`

## Decision Outcome

Chosen option: "`.dd-dev/config.yaml`", because it is one fixed path in dd-dev's own tool folder, holds data only,
allows comments, and is parsed with the `yaml` library and validated with Zod as the front matter already is
(ADR-validator-00001, ADR-shared-00020).

* **Path.** `.dd-dev/config.yaml` at the repository root, exactly; no other name or place is read. `.yml` is not
  accepted.
* **Format.** YAML 1.2, one document, a mapping at the top. Parsed as front matter is: unique keys, positions kept
  for findings.
* **Keys.** This ADR adds none. Each key is decided with the feature that reads it, in that feature's ADR or spec,
  and becomes a public interface like the CLI's flags (ADR-shared-00028).
* **Folder.** `.dd-dev/` is dd-dev's tool folder; other dd-dev files join it by their own decisions (the templates,
  ADR-init-00002; the pinned version, ADR-shared-00047; the handoff, ADR-shared-00046). A `CODEOWNERS` line should name
  `.dd-dev/config.yaml` itself, since the folder also holds files that are not gate files.
* Which file applies is ADR-shared-00043's decision, and what happens when it is invalid is ADR-shared-00048's.

### Consequences

* Good, because the gate-path list and `CODEOWNERS` name one path, and the config hash is one blob ID.
* Good, because the repository root keeps only the files the concept brief allows.
* Good, because reading the file runs no code, and the parser and schema library are the ones the validator has.
* Good, because comments let `init` explain each default it writes, which ADR-shared-00014 asks for.
* Bad, because the root gains a folder for one file until other dd-dev files join it.
* Bad, because YAML has pitfalls (indentation, implicit types such as `no`); the YAML 1.2 core schema and the Zod
  schema limit them but do not remove them.
* Bad, because a typo in the name (`config.yml`) means the file is not read; only the absence check of
  ADR-shared-00043 can help.

### Confirmation

The validator spec states the path when the first key is added; a test reads a config at that path and ignores one at
`.dd-dev/config.yml`.

## Pros and Cons of the Options

### `.agents/dd-dev.yaml`

* Good, because it sits next to the skills `init` installs (`.agents/skills/dd-*`).
* Bad, because `.agents/` holds instructions that harnesses read, while the config is read by dd-dev itself.
* Bad, because Codex's default sandbox refuses an agent's writes to `.agents/`
  ([end-to-end spike](../spikes/2026-11-30-skills-end-to-end.md)), so an agent there could not change the setting.

### `.github/dd-dev.yml`

* Good, because GitHub tools such as Dependabot keep their config there.
* Bad, because it ties the config to GitHub, though the validator also runs locally and in other CI systems.

### `dd-dev.yaml` at the repository root

* Good, because it is the easiest to find.
* Bad, because the concept brief keeps the root to `AGENTS.md`, `README.md`, `LICENSE` and tool folders.

### Several accepted names and places, the first found wins

* Good, because adopters can follow their own habits, as many JavaScript tools allow.
* Bad, because the gate-path list and `CODEOWNERS` must name every candidate, and a second file can shadow the first
  without anyone noticing.

### `.dd-dev/config.json`

* Good, because JSON needs no YAML parser and has no implicit types.
* Bad, because JSON has no comments, so `init` cannot explain the defaults it writes.

### `.dd-dev/config.toml`

* Good, because TOML has comments and is familiar to Rust and Python users.
* Bad, because it adds a dependency next to `yaml`, which the validator already uses.

### `dd-dev.config.ts`

* Good, because it gives types and completion in TypeScript editors.
* Bad, because reading it runs code from the repository, which a check of untrusted pull requests must not do.
* Bad, because adopters writing Rust, Swift or Kotlin would maintain a TypeScript file.

## More Information

Session of 2026-11-30. @pigfoot chose B (the config file before `init`) as the next work. Claude proposed splitting
the config into this ADR and ADR-shared-00043 and deciding no keys yet, after an advisor review. Claude proposed three
paths; @pigfoot chose `.dd-dev/config.yaml`. For contrast, OpenSpec keeps its config at `openspec/config.yaml`
([OpenSpec config reference](https://openspec.dev/docs/configuration/config-yaml)).

Edited at @pigfoot's request (2026-11-30), before the first release, after the Goldfish review: the `.agents/` option's
con and the folder bullet were brought up to date, and the second ADR on applying the file was split in two.

## Revisit when

* Adopters need a setting per package in a monorepo.
* A second dd-dev file needs a home and `.dd-dev/` turns out to be the wrong one.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
