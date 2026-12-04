---
id: ADR-shared-00034
title: "Identify behaviours as BHV-<capability>-NNN, numbered per capability and never reused"
status: accepted
scope: shared
applies-to: ["docs/specs/**", "docs/tasks/**", "src/**", "test/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00003, ADR-shared-00022, ADR-shared-00033, ADR-shared-00035, ADR-validator-00006]
---

# ADR-shared-00034: Identify behaviours as BHV-<capability>-NNN, numbered per capability and never reused

## Context and Problem Statement

ADR-shared-00033 puts behaviour blocks in specs, each with an ID that tests, task files (ADR-shared-00032) and PRs
cite as plain text. The validator finds citations by searching test files in any language, so the ID needs a form
that a regular expression finds without false matches, that stays stable when the behaviour's wording changes, and
that shows which capability it belongs to. Once IDs appear in adopters' tests, changing the form is expensive.

OpenFastTrace puts a revision in the ID (`req~name~2`), so that a new revision voids every link to the old one and
forces citing tests to be revisited ([spike, section 2](../spikes/2026-11-29-tasks-and-behaviour-tracing.md#2-requirement-tracing-tools)).
dd-dev's own ADR IDs use a scope prefix and a per-scope number (ADR-shared-00003).

## Decision Drivers

* A citation is found by a text search in any language, with no false matches.
* The ID stays the same when the behaviour's title or wording changes.
* The ID shows which capability, and so which spec, defines it.
* Two PRs that add behaviours at the same time can detect a collision.
* The ID follows the pattern people already use for ADR IDs.
* Citations do not need editing for every change to a behaviour, in line with ADR-shared-00006's rejection of
  version pins.

## Considered Options

* `BHV-<capability>-NNN`, numbered per capability
* `BHV-<capability>-NNN~<revision>`, with the revision in every citation
* A slug, such as `validator/reports-missing-drivers`
* A short prefix per capability, such as `VAL-003`
* One repository-wide number, such as `BHV-00042`

## Decision Outcome

Chosen option: "`BHV-<capability>-NNN`, numbered per capability", because it is found by a strict pattern, names the
capability, survives rewording, and follows the ADR ID pattern; the protection that a revision in the ID would give
comes from the revision flow instead (ADR-shared-00035: a changed behaviour goes back to `planned` and returns to
`active` only with a changed test).

* **Form.** `BHV-<capability>-<NNN>`: `<capability>` is the spec's folder name under `docs/specs/` (lowercase
  kebab-case, ADR-shared-00022) and `<NNN>` is three digits, `001` to `999`. A citation is a match of
  `\bBHV-([a-z0-9]+(-[a-z0-9]+)*)-([0-9]{3})\b`: the number is the last segment and the capability is everything
  between `BHV-` and it, so a capability name that contains `-` is read correctly (`BHV-http-404-001` is capability
  `http-404`, number `001`). The word boundaries mean that `BHV-validator-0031`, `XBHV-a-001` and `test_BHV-a-001_x`
  cite nothing; a citation is separated from the surrounding text by characters other than letters, digits and `_`.
* **Capabilities that cannot have behaviours.** A capability whose name ends in a segment of three digits
  (`http-404`) cannot define behaviours, because a malformed ID such as `BHV-http-404` would read as capability
  `http`, number `404`. Such a capability is renamed before it gets behaviours.
* **Numbering.** The next free number in the capability, taken when the PR opens. An ID is never reused; a retired
  behaviour keeps its block and its ID (ADR-shared-00033). Two PRs that take the same number both define it once
  they are merged; on the merge result, which CI validates (ADR-validator-00006), this is the same ID defined twice
  in one spec, and the second PR renumbers before merge, as for ADR IDs (ADR-shared-00003).
* **Capability rename.** The capability part follows the folder name, which changes only when every citation is
  updated in the same PR (ADR-shared-00022); behaviour IDs and the test citations change with it. The base/head rules
  (ADR-shared-00035) cannot follow such a rename yet and report the old IDs as missing, so a capability that has
  behaviours is not renamed until they can.

### Consequences

* Good, because `grep -E` with one pattern finds every citation in every language.
* Good, because rewording a behaviour or its title never touches the tests that cite it.
* Good, because the ID tells a reader of a test which spec to open.
* Bad, because a test still citing a behaviour whose meaning changed is not flagged by the ID itself; the revision
  flow and its checks must catch it.
* Bad, because IDs are long when capability names are long.
* Bad, because a test name made only of word characters (`test_bhv_validator_003`) is not a citation; the ID goes
  in a comment, a docstring or a string.
* Bad, because a capability holds at most 999 behaviours; a larger one has to be split or this ADR revised.

### Confirmation

Validator rules DDV-BHV-001, -003, -004 and -007.

## Pros and Cons of the Options

### `BHV-<capability>-NNN~<revision>`, with the revision in every citation

* Good, because a changed behaviour makes every citation of the old revision stale, so no test silently keeps
  proving the old meaning (OpenFastTrace's approach).
* Bad, because every revision means editing every citing test, even when only one test needs a real change.
* Bad, because a test can be passed by editing `~1` to `~2` without changing what it tests, so it proves less than it
  seems.
* Bad, because it pins tests to revisions, which ADR-shared-00006 rejected for specs to keep development fast.
* Neutral, because it can be added later as a suffix if the revision flow proves too weak.

### A slug, such as `validator/reports-missing-drivers`

* Good, because a reader knows what the behaviour is from the ID alone.
* Bad, because a reworded title invites a new slug, so IDs do not stay stable.
* Bad, because a slug pattern also matches ordinary paths and text, so searches find false citations.

### A short prefix per capability, such as `VAL-003`

* Good, because IDs are short.
* Bad, because every capability needs a registered abbreviation, and two capabilities can want the same one.
* Bad, because the ID no longer shows the spec's folder name.

### One repository-wide number, such as `BHV-00042`

* Good, because short, and a capability rename never touches IDs.
* Bad, because the ID does not show which spec defines it.
* Bad, because every PR that adds a behaviour competes for the same sequence, so collisions are more frequent.

## More Information

Explore session of 2026-11-29. Claude proposed the per-capability number; @pigfoot first chose the revision suffix,
then returned to the per-capability number after Claude showed that the two-step revision flow and the check on the
activating PR give the same protection without editing every citation, and that the suffix can be added later.
Claude proposed the pattern, three digits and the collision rule; @pigfoot accepted them. After that review Claude
added the word boundaries and the rule on capability names ending in three digits, after testing the pattern on
edge cases; @pigfoot accepted them with the ADR. Edited after acceptance, before the file was committed, at
@pigfoot's request (2026-11-29): collisions are caught as duplicate IDs on the merge result instead of by a separate
base/head rule, and a capability with behaviours is not renamed until the base/head rules can follow a rename.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

* Tests keep proving an old meaning after a behaviour changed, despite the revision flow; then add the revision suffix.
* A capability approaches 999 behaviours.

## Revisions

* r1, 2026-11-29, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-29, in the explore session, before
  the files were committed.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
