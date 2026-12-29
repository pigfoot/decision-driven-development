---
id: ADR-shared-00010
title: "Change a behaviour's text only in a spec pull request, as planned, and make it active in a later pull request with a citing test"
status: proposed
scope: shared
applies-to: ["**"]
decision-makers: []
revision: 1
superseded-by: null
---

# ADR-shared-00010: Change a behaviour's text only in a spec pull request, as planned, and make it active in a later pull request with a citing test

## Context and Problem Statement

A behaviour in a spec judges the code that implements it. If one pull request changes the behaviour's text, its tests
and its code together, the same author, often one agent, writes both the rule and the code that satisfies it, and the
behaviour no longer judges the code from outside.

## Decision Drivers

* A behaviour's text is fixed, and approved, before the code that proves it.
* A behaviour whose text changed does not count as proven by tests written for the old text.
* New and changed behaviours follow the same path.
* The checks are deterministic and compare the pull request with its base.

## Considered Options

* Two steps: a spec pull request for the text, a later pull request for the proof, checked by comparing base and head
* One pull request that changes the text, the tests and the code together
* Two steps, checked only by reviewers

## Decision Outcome

Chosen option: "Two steps: a spec pull request for the text, a later pull request for the proof, checked by comparing
base and head", because the text is fixed before the code for new and changed behaviours alike, and the checks are
plain comparisons of two commits.

* Step 1: a pull request adds a behaviour as `planned`, or changes its Given, When or Then and sets it to `planned`.
* Step 2: a later pull request sets it to `active`, without changing its text, and adds or changes at least one test
  file that cites it.
* Taking a behaviour out of `active` changes only Markdown under `docs/`. A retired block never changes and no block is
  deleted.

### Consequences

* Good, because the code's author can neither rewrite the behaviour that judges the code nor take it out of `active` in
  the same pull request.
* Good, because a changed behaviour stops counting as proven until a test is changed for it.
* Bad, because a change to a behaviour takes at least two pull requests, and between them the spec states the new text
  while the code still does the old one.
* Bad, because a typo fix in Given, When or Then sends an `active` behaviour back to `planned`.
* Bad, because no behaviour block is ever deleted, so a spec with behaviours cannot be deleted or renamed.

### Confirmation

`dd-dev validate --base <base branch>` compares a pull request with its base: a new behaviour is `planned`, a changed
text is `planned` or retired, a behaviour becomes `active` with its text unchanged and a changed test file that cites
it, a behaviour leaves `active` only in a change to Markdown under `docs/`, no behaviour is deleted, and a retired one
does not change. Without `--base` these checks do not run, so the pull request's CI job must pass `--base`. They run
whether or not this ADR is accepted; rejecting the ADR does not turn them off.

## Pros and Cons of the Options

### One pull request that changes the text, the tests and the code together

* Good, because a change is done in one pull request, with no gap between text and code.
* Bad, because the same author writes the behaviour and the code that satisfies it, so the behaviour no longer judges
  the code from outside.
* Bad, because `dd-dev validate --base` reports a new or changed behaviour that is `active`.

### Two steps, checked only by reviewers

* Good, because no tool is needed.
* Bad, because whether the rule was kept is a judgement, not a deterministic check, and cannot gate a merge on its own.

## More Information

Proposed by dd-dev (`init --process-adrs`) as one of the rules in `AGENTS.md`; the team has not decided it yet.

## Revisit when

* Behaviours often stay `planned` long after their spec pull request merged.

## Revisions

* r1, initial. Proposed by dd-dev.
