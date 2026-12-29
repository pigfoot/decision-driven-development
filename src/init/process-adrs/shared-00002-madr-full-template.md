---
id: ADR-shared-00002
title: "Record decisions in dd-dev's ADR format, based on the MADR 4.0.0 full template, with Decision Drivers and the pros and cons of every rejected option"
status: proposed
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00002: Record decisions in dd-dev's ADR format, based on the MADR 4.0.0 full template, with Decision Drivers and the pros and cons of every rejected option

## Context and Problem Statement

This repository records its decisions as ADRs in `docs/adrs/`. It expects agents to draft most of them and people to
decide them; agents and people read them later, to avoid proposing again an option that was turned down and to tell
whether a new fact reopens a decision. The format has to say why each option was rejected and what drove the choice, and
it has to be fixed enough for `dd-dev validate` to check.

## Decision Drivers

* A later reader, agent or person, needs the reason each rejected option was turned down.
* The drivers behind a choice tell whether a new fact reopens it.
* Agents are expected to draft most ADRs, so the cost of a longer format falls mostly on them.
* The sections are fixed, so a tool can check them.

## Considered Options

* dd-dev's ADR format, based on the MADR 4.0.0 full template, with Decision Drivers and the pros and cons of every
  rejected option required
* MADR 4.0.0 minimal template
* Nygard format (Context, Decision, Consequences)

## Decision Outcome

Chosen option: "dd-dev's ADR format, based on the MADR 4.0.0 full template, with Decision Drivers and the pros and cons
of every rejected option required", because it keeps the reasons for each rejected option and the drivers behind the
choice, and the extra writing falls mostly on the agents that draft the ADRs.

* New ADRs start from `.dd-dev/templates/adr.md`.
* Sections, in order: Context and Problem Statement; Decision Drivers; Considered Options; Decision Outcome, with a
  `Chosen option:` line, Consequences and Confirmation; Pros and Cons of the Options, with every rejected option and at
  least one "Bad, because" line each; More Information (optional); Revisit when; Revisions.
* Front matter: `id`, `title`, `status`, `scope`, `applies-to` (path globs of the files the decision governs, such
  as `["src/billing/**"]`; `["**"]` for the whole repository), `decision-makers`, `revision`, `superseded-by`;
  `consulted`, `informed`, `follows-from` and `depends-on` are optional; `follows-from` lists the ADRs whose open
  question this one answers, and `depends-on` the ADRs this decision rests on, including every ADR its Decision
  Outcome mentions before its first sub-heading. MADR's own front matter (`date` and the like) is not used, so a
  plain MADR file needs this front matter added.

### Consequences

* Good, because a reader can see why an option was rejected and stop proposing it.
* Good, because the drivers give a test for whether a new fact reopens a decision.
* Bad, because ADRs are longer; people skim the index and the pull request summary instead, and still review the
  longer text when they decide.
* Bad, because the pros and cons of rejected options must be kept accurate when the ADR is revised.

### Confirmation

`dd-dev validate` checks the front matter, that the sections are present and in order, that Decision Drivers is not
empty, that one `Chosen option:` line names a listed option, and that every rejected option has a "Bad, because" line.
These checks run whether or not this ADR is accepted; rejecting the ADR does not turn them off.

## Pros and Cons of the Options

### MADR 4.0.0 minimal template

* Good, because ADRs are short and quick to read.
* Bad, because rejected options carry no reasons and the choice no drivers, so a reader cannot tell why an option was
  turned down.
* Bad, because `dd-dev validate` checks only the full template.

### Nygard format (Context, Decision, Consequences)

* Good, because it is the easiest to write.
* Bad, because rejected options have no place of their own; the team must add them by convention.
* Bad, because `dd-dev validate` checks only the full template.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* ADRs regularly run longer than reviewers read.
* The reasons for rejected options often go stale when ADRs are revised.

## Revisions

* r1, initial. Proposed by dd-dev.
