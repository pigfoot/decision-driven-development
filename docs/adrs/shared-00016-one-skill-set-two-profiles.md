---
id: ADR-shared-00016
title: "Ship one skill set with frontier and lite profiles"
status: accepted
scope: shared
applies-to: [".agents/skills/**", "AGENTS.md"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00016: Ship one skill set with frontier and lite profiles

## Context and Problem Statement

Teams use frontier models and cheaper Flash-tier models, which lose earlier instructions in long sessions. Separate content per model drifts.

## Decision Drivers

* One source to maintain.
* Flash-tier models lose earlier instructions in long sessions.
* Frontier models should not pay for small-model workarounds.

## Considered Options

* One skill set; frontier and lite profiles differ only in AGENTS.md and review defaults
* Separate content per model track
* One profile for every model

## Decision Outcome

Chosen option: "One skill set; frontier and lite profiles differ only in AGENTS.md and review defaults", because every skill states its own constraints and ends with a handoff file, so the same files work in both, and only the session advice differs.

Lite: one skill per session, starting from the previous step's handoff file.

### Consequences

* Good, because one source to maintain.
* Bad, because self-contained skills repeat some constraints.

### Confirmation

The five skills ran end to end with Claude Code 2.1.332 and Codex CLI 0.172.0 ([end-to-end
spike](../spikes/2026-11-30-skills-end-to-end.md)). Not yet: a Flash-tier model and the lite profile.

## Pros and Cons of the Options

### Separate content per model track

* Good, because wording tuned per model.
* Bad, because duplicated text drifts, as it did in openspec-schemas.

### One profile for every model

* Good, because simplest.
* Bad, because either frontier sessions are needlessly split or lite models fail; the author wants both supported.

## More Information

Decided by the author in the explore session (2026-11-28). Same skill files for both profiles: Claude's proposal. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

Lite-profile models still fail steps that frontier models pass.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
