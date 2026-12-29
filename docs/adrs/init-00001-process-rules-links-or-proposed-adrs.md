---
id: ADR-init-00001
title: "init states the process rules in AGENTS.md with links to dd-dev's reasons by default, or as proposed ADRs"
status: accepted
scope: init
applies-to: ["docs/specs/**", "src/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-shared-00014, ADR-shared-00015, ADR-shared-00057]
---

# ADR-init-00001: init states the process rules in AGENTS.md with links to dd-dev's reasons by default, or as proposed ADRs

## Context and Problem Statement

`init` writes an adopter's `AGENTS.md`, the only instruction file, about one screen of rules and links
(ADR-shared-00015). In this repository each rule links to the ADR that holds its reasons, such as the workflow gates
(ADR-shared-00010) or the MADR template (ADR-shared-00001). An adopter's repository does not have dd-dev's ADRs, and
the validator reports every ADR ID mentioned in `AGENTS.md` that does not resolve in that repository (DDV-REF-001).

So the rules need another home for their reasons. adrkit, for comparison, offers its "we keep ADRs" record for the
team to accept rather than writing it as accepted ([adrkit spike, candidate 14](../spikes/2026-11-29-adrkit.md#5-candidates-for-dd-dev)),
which fits ADR-shared-00014: the toolkit ships mechanisms, the team decides. The other tools in the
[prior-art spike](../spikes/2026-11-28-prior-art.md) keep the rules' text in the repository: Spec Kit writes a
`constitution.md` the team amends; OpenSpec copies its workflow into skills that its `update` command overwrites.
None of them links to the tool's own site for the reasons.

## Decision Drivers

* An agent and a person can find why a rule exists.
* `AGENTS.md` stays about one screen (ADR-shared-00015).
* A fresh repository passes `dd-dev validate` right after `init`.
* The team, not the toolkit, decides its rules (ADR-shared-00014); some teams want the rules as their own ADRs.
* The two forms state the same rules, so they are written together.

## Considered Options

* Rules in `AGENTS.md` with links to dd-dev's reasons by default; the rules as proposed ADRs on request
* Rules in `AGENTS.md` with links to dd-dev's reasons by default; the proposed ADRs added in a later release
* Rules in `AGENTS.md` with links to dd-dev's reasons, only
* The rules as proposed ADRs, only
* Rules in `AGENTS.md` with no reasons and no links
* `init` asks which of the two forms to write
* A guide copied into the repository, such as `docs/dd-dev.md`, linked from `AGENTS.md`

## Decision Outcome

Chosen option: "Rules in `AGENTS.md` with links to dd-dev's reasons by default; the rules as proposed ADRs on
request", because the default keeps the adopter's repository small, while a team that wants to own its rules gets
them as decisions it accepts itself.

* **Default: links.** `AGENTS.md` states each process rule in a sentence and links to its reason: the proposed ADR of
  the opt-in set, as dd-dev keeps it in `src/init/process-adrs/`, at the tag of the dd-dev version that ran `init`, on
  the repository named in the package metadata. These texts are written for an adopter, unlike dd-dev's own ADRs.
  The sentence is complete without the link: an agent can follow the rule without opening it, because harnesses load
  `AGENTS.md` as text and do not fetch its links. The link text never contains a dd-dev ADR ID outside code, so
  DDV-REF-001 has nothing to resolve.
* **Opt-in: proposed ADRs.** A flag of `init` (named in its spec, for example `--process-adrs`) writes the process
  rules as ADRs with `status: proposed` in the adopter's `docs/adrs/`, written for an adopter rather than copied from
  dd-dev's own ADRs, and `AGENTS.md` links to them instead. The team accepts, changes or rejects each one through its
  own workflow.
* **One rule, one proposed ADR, one decision.** Each rule sentence has one proposed ADR, and each proposed ADR holds
  one decision, so a team can accept one rule without another. Each says, in its Confirmation, what `dd-dev validate`
  checks of it, and that the checks run whether or not the team accepts it. It names no validator rule ID
  (ADR-shared-00057).
* **Both from the first `init`.** The two forms ship together. When the opt-in refuses a repository, and how it numbers
  the ADRs, is the `init` spec's to state.

### Consequences

* Good, because a fresh repository holds `AGENTS.md` and empty folders, not a set of decisions nobody has read.
* Good, because a team that wants to own its rules can, and accepts them one by one as decisions.
* Good, because links point at the version that wrote the rules, so the reasons match the rules even after dd-dev
  changes.
* Bad, because a link cannot be followed offline or from a network that cannot reach the host, and an agent may not
  follow links at all; only the reasons are lost, since the rule sentences stand alone.
* Bad, because no other tool in the prior-art spike keeps the reasons outside the repository.
* Bad, because dd-dev must keep two forms of the same rules in step.
* Bad, because a link to a tag breaks if the repository moves; the pre-release versions have no tag to point at.
* Bad, because the default's rules are dd-dev's: a team that wants to change one must first write its own ADR for it.
* Bad, because a team that rejects a proposed ADR still has its rule enforced by the validator, until a way to turn
  off validator rules exists.
* Bad, because a repository that already holds ADRs or an `AGENTS.md` cannot use the opt-in.
* Bad, because a team that starts from a finding's rule ID cannot search its process ADRs for it; it looks the ID up in
  dd-dev's validator guide.
* Bad, because what a process ADR says about a check can go stale in the team's copy, which dd-dev never updates.

### Confirmation

The `init` spec states the default with behaviours: the written `AGENTS.md` links to the tag of the running version
and mentions no dd-dev ADR ID outside code, and `dd-dev validate` reports nothing on a repository right after `init`.
The opt-in's behaviours: each written ADR has `status: proposed`, the set covers every rule sentence of the default,
and `dd-dev validate` reports nothing right after `init` with the flag.

## Pros and Cons of the Options

### Rules in `AGENTS.md` with links to dd-dev's reasons by default; the proposed ADRs added in a later release

* Good, because the first `init` ships sooner.
* Bad, because the two forms are written apart, and the rule sentences and the ADRs drift from the start.

### Rules in `AGENTS.md` with links to dd-dev's reasons, only

* Good, because there is one form of the rules to maintain.
* Bad, because a team that wants the rules as its own decisions must write them by hand.

### The rules as proposed ADRs, only

* Good, because every rule is the team's decision from the start.
* Bad, because every fresh repository starts with a set of ADRs to review before the work begins.

### Rules in `AGENTS.md` with no reasons and no links

* Good, because it is the shortest.
* Bad, because neither an agent nor a person can find why a rule exists, so rules get dropped or argued again.

### `init` asks which of the two forms to write

* Good, because the choice is made consciously.
* Bad, because the first `init` would need prompts and a non-interactive answer.

### A guide copied into the repository, such as `docs/dd-dev.md`, linked from `AGENTS.md`

* Good, because the reasons are available offline.
* Bad, because the copy goes stale as dd-dev changes, and it is a document the team did not write and will not
  maintain.

## More Information

Session of 2026-11-30. @pigfoot chose the minimal first `init` (`AGENTS.md`, `docs/adrs/`, `docs/specs/`, the
`CLAUDE.md` warning, `--dry-run`). Claude proposed links (A), proposed ADRs (B) or no reasons (C) and recommended A;
@pigfoot wanted adopters to choose between A and B, then chose A as the default with B added later over shipping both
at once or asking at `init`. Keeping dd-dev ADR IDs out of the link text was added by Claude after checking
DDV-REF-001's scope. @pigfoot asked whether every agent session would read the GitHub site; Claude answered that
harnesses load `AGENTS.md` as text (Claude Code imports only local `@path` files,
[memory docs](https://code.claude.com/docs/en/memory)), and added that each rule sentence must stand without its
link. @pigfoot then asked how A differs from B and noted that prior art looks like B; after the comparison above,
@pigfoot kept A as the default, with the proposed-ADR set to follow the first `init`. @pigfoot then said the set
would be written the same day; Claude agreed to ship both forms in the first `init` and still recommended A as the
default; @pigfoot agreed.

It was first drafted with scope `shared` and renamed into the `init` scope at @pigfoot's request on 2026-11-30, before
the file was committed.

Edited after acceptance at @pigfoot's approval (2026-11-30), before the file was committed: added that each proposed
ADR holds one decision (@pigfoot chose to split rules for that, later to thirteen), names the validator rules that
enforce it (@pigfoot's choice), and the refusals the `init` spec now states (@pigfoot's choices). After the Goldfish
review, @pigfoot chose to point the default links at `src/init/process-adrs/`, written for adopters, instead of
dd-dev's own ADRs.

Revision 3 (2026-12-29) follows ADR-shared-00057, by which a Confirmation names no rule ID. The IDs were there so that a
team knows which checks stay on when it rejects a rule; saying what is checked does that. An ID also dates in the
team's copy, which an upgrade does not change (ADR-init-00007): the process ADR that 0.0.1 wrote about specs citing ADRs
names DDV-SPEC-002, which 0.0.2 retired. The description there dates too, but can still be read without looking it up.
Found and proposed by Claude while drafting the spec for ADR-shared-00057; @pigfoot asked for Claude's own judgement
rather than the earlier choice, and then approved this revision.

## Revisit when

* Adopters often ask for the reasons offline.
* The two forms of the rules drift apart.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
* r3, 2026-12-29, substantive: the process ADRs say what the validator checks and name no rule ID. Proposed by Claude;
  decided by @pigfoot on 2026-12-29.
