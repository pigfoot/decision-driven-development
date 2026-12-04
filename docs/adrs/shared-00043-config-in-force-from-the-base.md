---
id: ADR-shared-00043
title: "Apply the base's config under --base and the working tree's otherwise, with defaults when there is none"
status: accepted
scope: shared
applies-to: ["src/**", "docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00009, ADR-shared-00035, ADR-shared-00040, ADR-shared-00042, ADR-shared-00048, ADR-validator-00006]
---

# ADR-shared-00043: Apply the base's config under --base and the working tree's otherwise, with defaults when there is none

## Context and Problem Statement

dd-dev's settings live in `.dd-dev/config.yaml` (ADR-shared-00042). ADR-shared-00040 promises that the supported
languages work with no configuration, so the file must be optional. ADR-shared-00009 runs the checks from the base
branch so that a pull request cannot edit the checks that judge it, and names the config as a gate path. When the base
and the head of a pull request hold different configs, one of them is in force; which one, and what applies when
there is none, is this decision. What happens when a config is invalid is ADR-shared-00048's.

## Decision Drivers

* A pull request cannot change the settings that judge it (ADR-shared-00009).
* No configuration is needed for the defaults (ADR-shared-00040).

## Considered Options

* The base's config under `--base`, the working tree's otherwise; the defaults when there is no file
* The head's config always
* A config is required

## Decision Outcome

Chosen option: "The base's config under `--base`, the working tree's otherwise; the defaults when there is no file",
because it keeps the gate's settings out of the pull request's reach and needs nothing for the defaults.

* With `--base`, the base's `.dd-dev/config.yaml` applies, read from git objects like the rest of the base
  (ADR-validator-00006). Without `--base`, the working tree's file applies.
* No file means every setting has its default. A base without the file and a head that adds it: the defaults apply,
  and the head's file is still checked (ADR-shared-00048).
* A pull request that adds a setting and relies on it passes only after the setting is merged, as a behaviour becomes
  `active` only after its spec is merged (ADR-shared-00035).

### Consequences

* Good, because a pull request cannot loosen the checks that judge it through the config.
* Good, because a repository with no config needs nothing.
* Bad, because a setting takes effect one pull request after it is written.
* Bad, because a local run without `--base` and a CI run with it can apply different configs; the docs must say so.

### Confirmation

None yet: no config key exists. When the first key is added, the validator spec states with behaviours which file
applies with and without `--base` and when there is none; the tests cite them.

## Pros and Cons of the Options

### The head's config always

* Good, because a setting takes effect in the pull request that writes it, and local and CI runs agree.
* Bad, because a pull request could change the settings that judge it, against ADR-shared-00009.

### A config is required

* Good, because the settings in force are always written down.
* Bad, because every adopter must write a file before the first run, against ADR-shared-00040.

## More Information

Session of 2026-11-30. Claude proposed splitting the config into ADR-shared-00042 and one ADR on how it is applied,
after an advisor review; applying the base's config and using defaults when the file is absent follow from
ADR-shared-00009 and ADR-shared-00040, and @pigfoot accepted them. After the Goldfish review found that ADR bundling
several decisions, @pigfoot had it split into this ADR and ADR-shared-00048, before the first release.

## Revisit when

* Teams need a setting to take effect in the pull request that writes it.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
