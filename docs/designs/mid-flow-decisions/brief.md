# Decisions that appear or change mid-flow

* **Author:** Chen, Chih-Chia
* **Date:** 2026-12-03
* **Status:** explore output. Items marked "Decided by @pigfoot" were decided in this step's conversation; each one
  that changes dd-dev still needs its ADR or ADR revision, listed under [Next steps](#next-steps). Items marked
  "Proposed by Claude" are not decided.

## Problem

dd-dev records a decision as an ADR, then a spec cites the accepted ADR, then code and tests cite the spec's
behaviours. Two things happen between those steps that dd-dev has no rule for.

1. **A question appears after the explore step.** The `ddd-decide` and `ddd-spec` skills put open questions only in
   `.dd-dev/HANDOFF.md`, which git ignores ([ADR-shared-00046](../../adrs/shared-00046-handoff-file-ignored-by-git.md)),
   so a question is lost when the handoff is rewritten. In the task of the
   [small-models spike](../../spikes/2026-12-02-small-models-long-sessions.md), an ADR changes todo item ids from
   numbers to random ids of 6 letters and digits, and nothing in the task says what happens to items already stored
   with numeric ids. In the spike, gpt-6.2-sol noticed this in all four runs with the skills, drafted an ADR for it
   and stopped for a decision (finding 6). In runs added on 2026-12-03 (to be recorded in the spike before an ADR cites
   them), Claude Sonnet 5.5 stopped at the step that updates the spec in several runs and asked what the accepted ADR
   had left open, including the stored numeric ids.
2. **A decision is superseded.** As soon as an ADR that supersedes another is accepted, a spec that still lists the
   old ADR fails DDV-SPEC-002, and accepted ADRs that mention it get DDV-REF-002 warnings. In the spike, agents then
   edited spec prose inside the decide step and rewrote accepted ADRs without a revision (finding 5). The runs of
   2026-12-03 show the other side: Sonnet 5.5 reached the step that records the superseding decision in 15 runs, left
   every spec alone as the workflow asks, and failed DDV-SPEC-002 after that step in all 15. Following the rules is
   what breaks `main` today.

**Goal:** give each question that appears mid-flow a durable place and one defined route, and let a supersede be
accepted without forcing spec or ADR edits that belong to other steps.

## How this brief was made

This is the explore step for the problem above. Claude and @pigfoot worked through it in conversation. A first
hypothesis was reviewed by seven reviewers, each a separate agent with no access to the conversation, each looking from
one angle (design, codebase facts, simplicity, readability, readiness to build, structure, and trade-offs that could be
removed). Their findings changed the hypothesis; @pigfoot then decided the points below one at a time. A further
reviewer with no access to the conversation checked this brief against the repository.

## Findings

### The supersede rule

- **The gate that breaks is a hard gate on purpose.** [ADR-shared-00010](../../adrs/shared-00010-workflow-gates-adr-spec-code.md)
  chose hard gates checked by the validator and rejected "soft gates that only warn" because "warnings get ignored"
  and let a later document be written before an earlier one. Any change to DDV-SPEC-002 is a change to that ADR and
  has to be made in it ([ADR-shared-00005](../../adrs/shared-00005-decision-changes-only-in-its-own-file.md)).
- **The case that breaks is different from the one ADR-shared-00010 guards against.** ADR-shared-00010 stops a spec from
  being written on a decision that is not accepted. A spec that cited an ADR while it was accepted, and whose ADR was
  superseded later, was written in the right order; it only lags behind a newer decision.
- **A warning for that case already exists.** DDV-REF-002 reports a superseded ADR at each mention in a spec, front
  matter included (BHV-validator-099). DDV-REF-002's message names only the direct successor (`src/rules/ref.ts`); with
  a chain A → B → C it should name the ADR at the end of the chain.
- **The validator can already tell old citations from new ones.** `dd-dev validate --base <ref>` runs the rules that
  compare a head with its base ([ADR-validator-00006](../../adrs/validator-00006-base-from-a-git-ref.md)). A
  citation of a superseded ADR that the spec already had on the base is the lagging case; one that a pull request adds
  is a new spec built on a decision no longer in force, which the gate exists to stop.
- **Where status is read does not change the outcome of the narrowed rule.** Today DDV-SPEC-002 reads the status from the
  checked files; reading it from the base branch is planned
  ([ADR-shared-00004](../../adrs/shared-00004-revise-in-place-supersede-on-new-option.md)). Under the narrowed rule, a
  lagging citation is a warning in both cases, so neither the supersede pull request nor a later one fails because of
  it.
- **A changed check gets a new rule ID.** The validator spec's "Retired rules" section and
  [ADR-validator-00002](../../adrs/validator-00002-stable-validator-rule-ids.md) say that a rule whose check, severity or
  applies-to changes gets a new ID; DDV-SPEC-002 is retired and its successor is listed.
- **The spec change comes in two steps.** `test/spec-sync.test.ts` fails when the spec's Rules table names a rule the
  code does not report, so the spec pull request adds `planned` behaviours only and the build pull request adds the
  Rules-table row, as commits `05e458a` and `a73900f` did for the `test-files` key
  ([ADR-shared-00035](../../adrs/shared-00035-behaviour-changes-in-two-steps.md)).
- **What a supersede pull request may change.** It changes files under `docs/adrs/` (the new ADR, the old ADR's status
  and `superseded-by`, its move to `docs/adrs/superseded/`, the regenerated index), and fixes links that use the old
  file path wherever they are, as [ADR-shared-00008](../../adrs/shared-00008-archive-superseded-adrs.md) asks. It does
  not change spec prose or the decisions of other ADRs.
- **Mentions in other accepted ADRs.** The DDV-REF-002 warning on accepted ADRs is what prompted agents to rewrite
  them. Updating a mention is allowed as a revision; its class follows
  [ADR-shared-00007](../../adrs/shared-00007-three-revision-classes.md): editorial when the mention is outside the lines
  that state the decision, clarifying when it is in them. The spike's violation was the rewrite without a revision.
- **Which document the build step follows while a spec lags.** [ADR-shared-00006](../../adrs/shared-00006-no-version-pins-impact-list-instead.md)
  says "the ADR in force wins" when an ADR and a spec conflict. Tests cite behaviours, so the build step can only build
  what the spec says; following the ADR directly would skip the spec. Changing that sentence changes what the rule
  says, which makes it a substantive revision.
- **Behaviours do not name the ADRs they rest on.** In an adopter's spec, only the `decisions` list and the
  `## Choices` bullets link to ADRs (the validator's own spec also has a `Source:` line per rule). A warning can name
  the spec and its Choices bullets, not single behaviours.
- **This repository has never superseded an ADR.** `docs/adrs/superseded/` does not exist yet.

### Questions that appear after the explore step

- **The observed failure came after acceptance.** The id-change ADR was accepted, and the question surfaced in the next
  steps. A check at acceptance helps, but the rule that was missing is for a question found later: an answer that
  refines the accepted ADR's chosen option is a revision a person decides (ADR-shared-00004, ADR-shared-00007);
  anything else is a new proposed ADR; it is never written in silently. `ddd-spec` already says to stop on an
  undecided choice.
- **A fixed checklist works better than "every question the spec will need".** A model cannot list everything a later
  step will need. A short list can be followed: what happens to what already exists (stored data, callers, formats);
  each "Bad, because" consequence; errors and limits; the specs reached through `applies-to`. The first item would have
  caught the stored numeric ids.
- **Answering in the same ADR can bundle two decisions.** What to do with stored numeric ids has real alternatives
  (migrate them, keep both forms, reject old files). Whether it is its own ADR follows the test of
  [ADR-shared-00024](../../adrs/shared-00024-when-a-choice-needs-an-adr.md): a real alternative, and it constrains
  another document or the code outside one spec, or it is a public interface, or it is hard to reverse. Otherwise it is
  a `spec-level:` choice in the spec, or a detail of the original decision.
- **One sorting test, three routes.** In order, first match wins: could a person reasonably pick another answer? Then it
  is a choice (a proposed ADR, or a `spec-level:` choice). Can it be settled by measuring or asking someone? Then it is
  a fact to verify. Otherwise it is work for someone. Facts to verify and work become issues for now (see the next
  section).
- **Where the link between a follow-up and its origin lives.** Writing the follow-ups into the original ADR means
  editing an accepted ADR each time one is added or closed, and keeping a second copy of what the follow-up already
  records. Writing the link once, on the follow-up, and computing the reverse view keeps the original unchanged. ADRs
  may not gain new sections (DDV-ADR-005), and the ADR front matter allows no keys beyond its schema
  (`schema/adr-front-matter.schema.json` sets `additionalProperties: false`), so a stored link needs a schema change.
- **A stored link has been rejected once before, for a different relation.**
  [ADR-shared-00005](../../adrs/shared-00005-decision-changes-only-in-its-own-file.md) rejected an `amends` relation
  because the amended ADR's body stays stale: an agent reading it reads the old rule. A follow-up decides a new
  question and leaves the original decision unchanged, so the original's body stays current.

### Facts still to verify

- **No failure in the spike was a fact to verify.** The numeric-id case is a choice. A spec section, IDs, citations and
  a rule built with no observed case would be built ahead of need.
- **`--strict` exits 1 on any warning** (BHV-validator-020), so open facts reported as warnings would fail every strict
  run. The options: an `info` severity (an output-schema change), a separate listing command, or leaving these findings
  out of `--strict`.
- **The word "assumption" is taken.** [ADR-shared-00044](../../adrs/shared-00044-agent-proposals-need-a-person-to-decide.md)
  uses it for what an agent added without a person deciding, a choice, the opposite meaning. "Fact to verify" avoids
  the clash.
- **A behaviour has exactly four bullets** ([ADR-shared-00033](../../adrs/shared-00033-behaviours-in-spec-cited-by-tests.md)), so a
  citation would live in prose or in a new field.
- **Teams that edited their spec template would not get a new section:** `upgrade` writes the new template beside an
  edited one as `.dd-dev-new` ([ADR-init-00006](../../adrs/init-00006-edited-team-file-new-text-and-diff-beside-it.md)).
- **One fact, two homes.** The ADR's `Revisit when` already holds "a fact that would reopen the decision". Premises of
  the choice stay in the ADR; facts that behaviours depend on would go in the spec.

## Decisions

* **Decided by @pigfoot (2026-12-03): dd-dev does not model releases.** If dd-dev records facts still to verify, it
  lists them and leaves to each team whether they block a release. Until a format is decided (deferred, see
  [Next steps](#next-steps)), facts to verify go into issues, which dd-dev does not list.
* **Decided by @pigfoot (2026-12-03), on Claude's recommendation after the Sonnet runs: narrow the gate of
  ADR-shared-00010 for superseded ADRs.** A spec citation of a superseded ADR that the base already had is a warning
  (DDV-REF-002, naming the ADR at the end of the chain). One that a pull request adds stays an error. Without `--base`,
  both are warnings. The rest of the gate is unchanged. Recorded as a substantive revision of ADR-shared-00010: its
  chosen option, hard gates checked by the validator, stays. DDV-SPEC-002 is retired and gets a successor ID.
* **Decided by @pigfoot (2026-12-03), on Claude's recommendation: while a spec cites a superseded ADR, the build step
  follows the spec's active behaviours.** When the build step meets the superseded-ADR warning in the area it changes,
  it stops and asks a person whether to migrate the spec first. "The ADR in force wins" in ADR-shared-00006 is reworded
  to say the ADR in force sets the direction of the migration, done by a spec pull request.
* **Decided by @pigfoot (2026-12-03), on Claude's recommendation: the person who authors a supersede pull request opens
  the issue that tracks the migration,** as ADR-shared-00006 has a revision's author do; the agent drafts it and a
  person opens it.
* **Decided by @pigfoot (2026-12-03), on Claude's recommendation for a design without legacy constraints: a follow-up
  ADR names its origin in front matter, `follows-from: [ADR-…]`, and every reverse view is computed.** The original
  ADR is never edited to record what followed from it. A file records only its own state: `superseded-by` stays on the
  old ADR because being superseded changes that ADR's own state; a follow-up does not.
* **Decided by @pigfoot (2026-12-03): keep ADR-shared-00002, one decision per ADR.** The unit of status, approval and
  supersede has to be the unit of decision for the gates and for `follows-from` to work. Its costs, more files and more
  approvals, are real; how a person approves many ADRs without approving them in bulk is a question for a later brief.
* **Decided by @pigfoot (2026-12-03): whether a question gets its own ADR follows ADR-shared-00024** (see the test
  above); a follow-up ADR names the original in `follows-from`.

## Proposed by Claude, not decided

* **What `follows-from` does in the validator and the index.** Each entry must name an existing ADR; DDV-REF-001
  already checks that mentions resolve, so the existence check may need no new rule. When a spec cites an accepted ADR
  that a proposed ADR follows from, the validator warns. Under `--strict` this blocks the spec until the follow-up is
  decided, which is what a team that chose `--strict` asked for. The index shows "Follows from" for proposed ADRs and
  "Open follow-ups" for ADRs in force.
* **The route for a question found after the explore step,** as skill text in `ddd-decide`, `ddd-spec` and `ddd-build`:
  the checklist before acceptance; the sorting test; a choice becomes a proposed ADR with `follows-from` at once; a
  fact to verify or work becomes an issue that names the ADR, drafted by the agent and opened by a person; `ddd-spec`
  looks for open issues that name the ADRs it cites; a question found late is a revision decided by a person or a new
  proposed ADR, never a silent edit. Skill text is something adopters' agents rely on, so by ADR-shared-00024 it needs
  an ADR too.
* **Defer facts to verify** until a real case appears.

## Alternatives weighed

* **A table of open points in each ADR, typed by kind, with a due date and an owner, closed by editing the ADR.**
  Rejected by @pigfoot after review: open choices inside an accepted ADR mean it decides only part of its question
  (ADR-shared-00002); each closed point edits an accepted ADR; the table and its targets drift apart; the index's
  `## Proposed` section already lists undecided choices.
* **A `blocks` field on a proposed ADR, naming the work it holds up.** Rejected by @pigfoot after review. It costs what
  `follows-from` costs (a schema change, two validator pull requests, templates, initialised repositories), but the
  link it stores is one the blocked item can state itself, and it enables no check that catches the observed failure.
  `follows-from` enables the warning when a spec cites an ADR with an undecided follow-up.
* **List the follow-ups in the original ADR's More Information, as pointers.** Rejected by @pigfoot: still an edit to
  the accepted ADR, and a second copy of what the follow-ups record.
* **No stored link; the spec step searches for proposed ADRs and issues that mention the ADR.** Rejected by @pigfoot as
  the main mechanism: it depends on the agent following the skill, which the spike showed small models do not always
  do. Kept for issues, which the validator cannot read.
* **Derive the link from any mention of the ADR's ID.** Rejected by @pigfoot: no schema change, but a mention does not
  mean "raised by", so the list would be imprecise.
* **Proceed under the recommended option of a proposed ADR (a "provisional default").** Rejected by @pigfoot: it relaxes
  ADR-shared-00010 and ADR-shared-00044.
* **dd-dev blocks releases on facts still to verify.** Rejected by @pigfoot: release processes differ by team.
* **Keep the gate and accept the supersede together with the spec change, by stacking the spec pull request on the ADR
  pull request** (ADR-shared-00010 allows stacking). Rejected by @pigfoot. It merges the decide and spec steps that
  ADR-shared-00010 keeps in order; the ADR pull request still fails on its own; and it does not work when the spec step
  stops to ask a question, which Sonnet 5.5 did in several runs, or when one ADR feeds several specs.
* **Change only skill text.** Partial: it fixes the rewrites and the late questions, but not DDV-SPEC-002 failing every
  supersede.
* **Take accepted ADRs out of DDV-REF-002.** Proposed by Claude to reject: it removes the prompt that caused the
  rewrites, but readers lose the pointer to the ADR in force; a revision updates the pointer instead.
* **Facts to verify as bullets in the spec's `## Choices`, in the ADR's `Revisit when`, or as issues only.** Choices
  mixes facts with choices; `Revisit when` would edit accepted ADRs at each status change; issues alone cannot be
  listed offline. Open until facts to verify are taken up.

## Out of scope

* Modelling releases (decided above).
* Naming single behaviours in the superseded-ADR warning; that needs a link from each behaviour to an ADR.
* How a person approves many ADRs without approving them in bulk (a later brief).

## Next steps

Each item needs @pigfoot's approval, one at a time. "Needs an ADR" follows ADR-shared-00024.

Status on 2026-12-04: items 1 and 2 are ADR-shared-00053 and ADR-shared-00054, items 3 and 4 are revision 2 of
ADR-shared-00010 and of ADR-shared-00006, all built. Of item 5, how mentions of a superseded ADR in other ADRs are
handled is ADR-shared-00055, built; what a supersede pull request may change is ADR-shared-00056. Item 6
stays deferred.

1. **New ADR: `follows-from`** (needs an ADR: a schema field, a public interface). The field, what the validator and
   the index do with it.
2. **New ADR: the route for a question found after the explore step** (needs an ADR: process rules adopters' agents
   rely on). The checklist, the sorting test, the three routes, the late-question rule. Depends on item 1.
3. **Revision of ADR-shared-00010** (substantive): the narrowed gate and the successor of DDV-SPEC-002.
4. **Revision of ADR-shared-00006** (substantive): the migration issue covers supersedes; while a spec lags, the build
   step follows its active behaviours.
5. **New ADR or revision of ADR-shared-00008: what a supersede pull request changes**, and how mentions of the old ADR
   in other accepted ADRs are handled (a revision by class, or left with the DDV-REF-002 warning). Open: which of the
   two.
6. **Deferred: facts to verify** (would need an ADR: a spec format and the `--strict` question).
7. **No ADR needed:** keeping ADR-shared-00002 (no change); not modelling releases (a scope limit of this work).

After the ADRs: the validator spec pull request with `planned` behaviours, then the build pull request; then the skill
text and the templates.
