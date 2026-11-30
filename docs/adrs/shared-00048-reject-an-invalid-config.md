---
id: ADR-shared-00048
title: "Reject an invalid config: a tool failure when it applies, an error finding when a pull request introduces it"
status: accepted
scope: shared
applies-to: ["src/**", "docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00048: Reject an invalid config: a tool failure when it applies, an error finding when a pull request introduces it

## Context and Problem Statement

The config decides what the gate checks (test files, gate paths, people rules), so a setting that is silently not
applied lets a pull request through that the team meant to stop. A config can be invalid: not YAML, a key the schema
does not know, a value of the wrong type, a duplicate key. Which config applies is ADR-shared-00043's decision; what
happens when it, or the head's config, is invalid is this one. OpenSpec, for contrast, never fails on its config:
"Invalid fields never fail a command. Each field is validated on its own, and a bad value is dropped with a warning"
([OpenSpec config reference](https://openspec.dev/docs/configuration/config-yaml)).

## Decision Drivers

* A mistake in the config is never silently replaced by a default, because the config is a gate setting.
* An invalid config cannot be merged.
* Errors point at the file and line, as the validator's findings do (ADR-validator-00003).

## Considered Options

* Fail on an invalid config that applies; report an invalid config on the head as an error
* Drop an invalid value with a warning, and ignore an unknown key
* Warn about an unknown key, and fail on an invalid value

## Decision Outcome

Chosen option: "Fail on an invalid config that applies; report an invalid config on the head as an error", because a
misspelt key or a wrong value then stops the run instead of leaving a default in force without anyone deciding it.

* **The config that applies is invalid:** the run is a tool failure (exit 2, ADR-validator-00003) that names the file,
  line and problem; no rule runs on a configuration that is not the one written.
* **The head's config is invalid under `--base`:** it is checked against the schema of the dd-dev that runs, and each
  problem is an error finding with its own rule ID (ADR-validator-00002), at the file and line, so it cannot merge.
* **Keys.** A key is added in any release; a key is removed or changes meaning only in a major release.

### Consequences

* Good, because a typo in a key or a wrong value stops the run instead of quietly applying a default.
* Good, because an invalid config is caught on the pull request that introduces it.
* Bad, because a pull request that upgrades dd-dev and adds a key the new version needs is judged by the base's older
  dd-dev, which does not know the key; how such an upgrade is merged is decided with the first key.
* Bad, because the strict schema makes every key a public interface, so removing one needs a major release.
* Bad, because a misspelt file name, such as `.dd-dev/config.yml`, is not read at all and so is not reported.

### Confirmation

None yet: no config key exists. When the first key is added, the validator spec states the invalid cases with
behaviours (an invalid config that applies, an invalid head config under `--base`); the tests cite them.

## Pros and Cons of the Options

### Drop an invalid value with a warning, and ignore an unknown key

* Good, because a config never stops a run, as in OpenSpec.
* Bad, because a misspelt key or a wrong value silently leaves the default in force, which for gate paths or test-file
  rules weakens the gate without anyone deciding it.

### Warn about an unknown key, and fail on an invalid value

* Good, because keys removed by a newer dd-dev do not stop runs.
* Bad, because a misspelt key still leaves the default in force, with only a warning to show it.

## More Information

Session of 2026-11-30. Claude proposed three ways to handle an invalid config (strict; lenient as in OpenSpec; unknown
keys as warnings); @pigfoot chose strict. After the Goldfish review, @pigfoot had the decision split out of
ADR-shared-00043, before the first release, and asked whether the upgrade problem was this repository's or an
adopter's; Claude answered that no adopter can meet it before a config key and the CI wiring exist, and @pigfoot
agreed to decide it with the first key.

## Revisit when

* The first config key is added: decide how an upgrade that needs a new key is merged.
* Adopters are often blocked by a base config that a newer dd-dev rejects.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
