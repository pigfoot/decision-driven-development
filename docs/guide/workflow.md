# The workflow

How Decision-Driven Development works: the ideas behind it, its steps, the layout it expects, and how to write and
change ADRs and specs. Every rule here links to the decision that set it; all of them are in the
[ADR index](../adrs/index.md).

## Core ideas

| Idea | What it means | Decision |
| --- | --- | --- |
| ADRs answer *why*, specs answer *what* | An ADR records why one option was chosen over the others. A spec describes what a capability does and how to tell it is done. One spec builds on many ADRs; one ADR constrains many specs. | [ADR-shared-00023](../adrs/shared-00023-decisions-and-specs-separate-many-to-many.md) |
| One file states the decision in force | An accepted ADR is revised in place; history lives in git. Only a change of the chosen option or of the problem creates a new ADR. | [ADR-shared-00004](../adrs/shared-00004-revise-in-place-supersede-on-new-option.md) |
| A decision changes only in its own file | Another ADR or spec may cite a decision but never amend it. | [ADR-shared-00005](../adrs/shared-00005-decision-changes-only-in-its-own-file.md) |
| Rejected options keep their reasons | Every ADR lists the pros and cons of each rejected option, so agents stop suggesting them. | [ADR-shared-00001](../adrs/shared-00001-madr-full-template.md) |
| Agents propose, people decide | An ADR an agent drafts stays `proposed` until a person accepts or rejects it, and the ADR records who decided what. | [ADR-shared-00044](../adrs/shared-00044-agent-proposals-need-a-person-to-decide.md) |
| Behaviours are judged from outside | A spec states each behaviour as a Given/When/Then block with an ID and a status; tests cite the ID. The text is fixed in a spec PR before the code that proves it, so the agent that writes the code cannot rewrite its own judge. | [ADR-shared-00033](../adrs/shared-00033-behaviours-in-spec-cited-by-tests.md), [ADR-shared-00035](../adrs/shared-00035-behaviour-changes-in-two-steps.md) |
| Checks, not prompts | A validator enforces the rules for every model and tool, and runs in CI as a required check, with the version pinned on the base branch; with [setup A](ci.md#choosing-a-setup), editing the workflows in a pull request does not change the check. It catches mistakes, not someone with write access who forges the check. | [ADR-shared-00009](../adrs/shared-00009-enforce-rules-with-ci-validator.md), [ADR-shared-00049](../adrs/shared-00049-two-github-ci-setups-from-the-base.md) |
| Review with fresh eyes | The review runs in a session that did not write the change. Later, an AI review job will give a verdict a human approves from. | [ADR-shared-00045](../adrs/shared-00045-review-in-a-separate-session.md), [ADR-shared-00012](../adrs/shared-00012-ai-review-human-approves-from-verdict.md) |

## Steps

```text
explore ──▶ decide (ADR) ──▶ specify (spec) ──▶ build (tests first) ──▶ review
```

| Step | Skill | Produces | Gate |
| --- | --- | --- | --- |
| Explore (optional, for large or shared work) | `ddd-explore` | A brief in `docs/designs/<topic>/` | none |
| Decide | `ddd-decide` | An ADR in `docs/adrs/` | ADR format, unique ID |
| Specify | `ddd-spec` | A spec in `docs/specs/<capability>/spec.md`, with its behaviours `planned` | cites ADRs only once they are accepted; behaviour text changes only here |
| Build | `ddd-build` | Tests that cite behaviour IDs, then code; the behaviours become `active`; spikes in `docs/spikes/` for unknowns | every `active` behaviour is cited by a test; later, a behaviour change must cite a spec |
| Review | `ddd-review` | Findings with `file:line` and the ADR or spec sentence they rest on | runs in a session that did not write the change |

A gate is a rule a change must pass before it merges. The validator checks the ones it can today
([the validator guide](validator.md#validator-rules)); the skills and the review cover the rest. A spec PR may be
opened on top of an ADR PR that is still under review; it can merge only after the ADR is accepted
([ADR-shared-00010](../adrs/shared-00010-workflow-gates-adr-spec-code.md)).

A change that spans several PRs or people keeps its plan in a task file, `docs/tasks/<YYYY-MM-DD>-<slug>.md`, which
lists the behaviours it delivers and moves to `docs/tasks/archive/` when they are all `active` or retired
([ADR-shared-00032](../adrs/shared-00032-task-file-per-change-archived.md)). A change that fits in one PR keeps
its plan in the PR description; work that changes no behaviour goes to an issue.

**When does a choice need an ADR?** When it has a real alternative and it reaches beyond one document, is a public
interface (commands, formats, IDs, anything adopters rely on) or is hard to reverse. Every spec lists its choices
in a `## Choices` section, each citing an ADR or marked `spec-level:` with a reason
([ADR-shared-00024](../adrs/shared-00024-when-a-choice-needs-an-adr.md)).

## Repository layout

```text
AGENTS.md                         the only agent instruction file; short, with links
docs/
  adrs/
    index.md                      generated by `dd-dev index`; do not edit
    shared-00001-<slug>.md        repository-wide decisions
    cache-00001-<slug>.md         decisions for one capability ("cache" is an example)
    superseded/                   superseded ADRs, kept so their IDs still resolve
    rejected/                     rejected ADRs, kept with their reasons
  specs/
    <capability>/spec.md          one living spec per capability
    <capability>/design.md        optional, when the design is long
  tasks/
    <YYYY-MM-DD>-<slug>.md        the plan of a change that spans several PRs
    archive/                      finished task files, never edited again
  designs/<topic>/                explore-step briefs
  spikes/                         research and investigations
.dd-dev/
  version                         the dd-dev version the repository runs (ADR-shared-00047)
  config.yaml                     optional settings; no setting exists yet (ADR-shared-00042)
  templates/adr.md, spec.md       written by `dd-dev init` (ADR-init-00002)
```

IDs have the form `ADR-<scope>-NNNNN`, with five digits counted per scope
([ADR-shared-00003](../adrs/shared-00003-scoped-ids.md)). The scope is the capability a decision applies to,
named after its folder under `docs/specs/`, or `shared` when it applies across capabilities or to the whole
repository ([ADR-shared-00030](../adrs/shared-00030-scope-is-capability-or-shared.md)). Specs are
named after their capability and cited as `spec:<capability>`
([ADR-shared-00022](../adrs/shared-00022-specs-by-capability.md)).

## Writing an ADR

ADRs use the [MADR 4.0.0](https://adr.github.io/madr/) full template with machine-readable front matter. One ADR
records one decision ([ADR-shared-00002](../adrs/shared-00002-one-decision-per-adr.md)).

```markdown
---
id: ADR-cache-00012
title: "Set cache times by response type"
status: proposed            # proposed | accepted | rejected | superseded
scope: cache
applies-to: ["src/cache/**"]
decision-makers: ["@alice"]
revision: 1
superseded-by: null
---

# ADR-cache-00012: Set cache times by response type

## Context and Problem Statement
## Decision Drivers
## Considered Options
* Cache times by response type
* One cache time for all responses

## Decision Outcome
Chosen option: "Cache times by response type", because ...

### Consequences
### Confirmation

## Pros and Cons of the Options
### One cache time for all responses
* Bad, because ...

## More Information
## Revisit when
## Revisions
* r1, 2026-11-28, initial.
```

An ADR counts as accepted when it has `status: accepted` on the base branch. The validator checks the front
matter, the section order, that the chosen option is one of the listed options, and that every rejected option has
at least one `* Bad, because` line. It reads the status from the files being checked; reading it from the base branch
is planned, and until then the skills and the review check it.

An ADR holds the chosen option, its reasons and its *commitments*: what tells the option apart from the others, and what
the ADR promises about later changes. The complete definition goes in the spec. Here the ADR commits to setting cache
times by response type; the types and their times belong in the spec, and changing one time does not revise the ADR
([ADR-shared-00057](../adrs/shared-00057-adr-holds-commitments-spec-holds-definition.md)).

An ADR that answers a question another ADR left open is a *follow-up*. It names that ADR, its origin, in the optional
front matter key `follows-from: [ADR-cache-00012]`; the origin is never edited to record it. While the follow-up is
proposed, `dd-dev validate --base` warns at each spec the change adds or modifies that cites the origin (DDV-SPEC-009,
[ADR-shared-00053](../adrs/shared-00053-follows-from-names-the-origin.md)).

An ADR lists the ADRs its decision rests on in the optional key `depends-on: [ADR-cache-00012]`, as a spec lists its
ADRs in `decisions`. Every ADR mentioned in its decision text, the Decision Outcome before its first sub-heading,
must be listed (DDV-ADR-014); mention there only what the decision rests on, and give reasons and history elsewhere.
When a listed ADR is superseded, the entry warns (DDV-REF-004) and a person decides whether the decision still holds:
a revision replaces the entry, or the decision is revised or superseded. Other mentions in ADRs record history and
never warn ([ADR-shared-00055](../adrs/shared-00055-depends-on-lists-what-a-decision-rests-on.md)).

## Changing a decision

| Situation | What to do | Example |
| --- | --- | --- |
| Same problem, same chosen option, refined | **Revise** the ADR in place: `revision` + 1 and one line under `## Revisions` | An ADR chose "one cache time of 24 hours for all responses"; after release, login pages need a shorter time, added as an exception |
| A question about an accepted ADR comes up in a later step and has options of its own | **Follow up**: a person decides; a new proposed ADR with `follows-from` naming the origin, or a `spec-level:` choice when it needs no ADR, by the test of [ADR-shared-00024](../adrs/shared-00024-when-a-choice-needs-an-adr.md) ([ADR-shared-00054](../adrs/shared-00054-route-late-questions-about-an-accepted-adr.md)) | While writing the spec, the team asks what happens to responses already cached under the old rule |
| The chosen option or the problem changes | **Supersede**: write a new ADR with a new ID, set the old one to `superseded`, move it to `docs/adrs/superseded/`; the pull request lists the specs that cite the old ADR and the ADRs that list it in `depends-on`, and after merge one issue tracks moving them, while building follows their current behaviours ([ADR-shared-00006](../adrs/shared-00006-no-version-pins-impact-list-instead.md)) | The same team later moves to cache times set by response type, the option it first rejected |

Revisions come in three classes ([ADR-shared-00007](../adrs/shared-00007-three-revision-classes.md)):

- **editorial**: wording outside the decision lines; no follow-up work.
- **clarifying**: the decision is worded more precisely but the rule is the same; the PR shows which documents
  cite the ADR.
- **substantive**: the rule changes; the PR carries an impact list and updates the guard tests named in the ADR,
  and one tracked issue follows the merge.

A question found after an ADR is accepted that is not a choice goes to the spec, when it changes behaviour, or to an
issue that names the ADR, which an agent drafts and a person opens
([ADR-shared-00054](../adrs/shared-00054-route-late-questions-about-an-accepted-adr.md)). No answer is written into an
accepted ADR, a spec or code without one of these routes.

There are no version pins in specs or code: they cite ADRs by ID only and always read the text in force
([ADR-shared-00006](../adrs/shared-00006-no-version-pins-impact-list-instead.md)).

## Writing a spec

```markdown
---
title: "Response caching"
owner: "@alice"
decisions: [ADR-shared-00001, ADR-cache-00012]
---

# Response caching

## Intent
## Scope
## Behaviour
### BHV-cache-001: Keeps each response type for its own time
- Status: planned
- Given: a page and an image, with cache times of 1 hour for pages and 1 day for images
- When: both are requested again after 2 hours
- Then: the page is fetched again and the image is served from the cache
## Choices
- Cache times are set per response type: ADR-cache-00012.
- spec-level: the times are read once at start-up; internal, no other spec or tool depends on it.
## Acceptance
```

A spec is approved when its PR merges; there is no status field
([ADR-shared-00021](../adrs/shared-00021-spec-front-matter-approval-by-merge.md)). The validator checks that
every ADR in `decisions` is accepted and that every ADR mentioned in the Choices section is listed in `decisions`.

Behaviours are written in black-box terms: what can be set up, done and observed at the capability's interface. A
behaviour is `planned`, `active` (built, and cited by at least one test) or `retired: <reason>`; its ID,
`BHV-<capability>-NNN`, is never reused ([ADR-shared-00033](../adrs/shared-00033-behaviours-in-spec-cited-by-tests.md),
[ADR-shared-00034](../adrs/shared-00034-behaviour-id-format.md)). A test cites a behaviour by containing its ID, in
a test name or a comment. To change a behaviour, a spec PR edits its Given, When or Then and sets it back to
`planned`; a later PR updates the tests and makes it `active` again. With `--base`, the validator checks this flow
([ADR-shared-00035](../adrs/shared-00035-behaviour-changes-in-two-steps.md)).

A requirement that holds for every case is stated as a rule, and its behaviours are concrete examples placed under
it: the rule is the normative text, and an example adds no condition the rule does not state
([ADR-shared-00036](../adrs/shared-00036-rules-normative-behaviours-as-examples.md)). Each rule should have at
least one example; a behaviour that illustrates no rule sits under another heading of the Behaviour section.

This repository's own spec is a full example: [the validator spec](../specs/validator/spec.md).

## Design principles

- **Mechanisms, not mandates.** The toolkit ships checks and records. Who approves, fallbacks and single-owner
  setups are the team's choice in GitHub settings and config; recommended defaults say what they protect against
  ([ADR-shared-00014](../adrs/shared-00014-mechanisms-not-mandates.md)).
- **One instruction file.** `AGENTS.md` is read by Claude Code, Codex and opencode; there is no `CLAUDE.md`
  ([ADR-shared-00015](../adrs/shared-00015-agents-md-only-instruction-file.md)).
- **One skill set, two profiles.** Frontier models and cheaper "Flash"-tier models use the same skill files; the
  lite profile, not built yet, will run one step per session
  ([ADR-shared-00016](../adrs/shared-00016-one-skill-set-two-profiles.md)).
- **Locked CI dependencies.** This repository's workflows keep readable action versions and lock their commits in
  `.github/workflows/actions.lock` ([ADR-shared-00026](../adrs/shared-00026-actions-workflow-lockfile.md)).
