---
id: ADR-shared-00054
title: "Route a question about an accepted ADR found in a later step: a choice to a supersede, a follow-up ADR, a spec choice or a revision, other questions to the spec or an issue"
status: accepted
scope: shared
applies-to: ["src/init/skills/**", "docs/specs/init/**", "test/**", "docs/guide/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00002, ADR-shared-00004, ADR-shared-00006, ADR-shared-00007, ADR-shared-00010, ADR-shared-00024, ADR-shared-00044, ADR-shared-00046, ADR-shared-00053]
---

# ADR-shared-00054: Route a question about an accepted ADR found in a later step: a choice to a supersede, a follow-up ADR, a spec choice or a revision, other questions to the spec or an issue

## Context and Problem Statement

The explore step is meant to find a change's questions, but some appear only after the ADR is accepted, in the spec
or build step. In the [small-models spike](../spikes/2026-12-02-small-models-long-sessions.md), an accepted ADR changed
todo item ids from numbers to random ids and left open what happens to items already stored with numeric ids.
gpt-6.2-sol drafted an ADR for it and stopped at build-3 in all four runs with the skills and a session per step
(probe 3); Claude Sonnet 5.5 stopped at the spec or spec-change step in five runs and asked about choices left open,
the stored ids among them (probe 8). In one long session, Sonnet wrote its own answer into the spec instead.

The skills already stop on a choice that needs an ADR and send it to `ddd-decide`, and `ddd-decide` and `ddd-spec`
keep other choices as `spec-level:` bullets. What they lack: a rule for when a late answer revises the accepted ADR,
supersedes it or is a new one; a link from a new ADR to the one whose question it answers
([ADR-shared-00053](shared-00053-follows-from-names-the-origin.md)); and a durable place for a question that is not a
choice. Today `ddd-decide` and `ddd-spec` put open questions only in `.dd-dev/HANDOFF.md`, which git ignores
([ADR-shared-00046](shared-00046-handoff-file-ignored-by-git.md)) and each step writes anew. Skill text is something
adopters' agents rely on, so the route is a public interface and needs an ADR
([ADR-shared-00024](shared-00024-when-a-choice-needs-an-adr.md)).

## Decision Drivers

* Every question about an accepted ADR found in a later step ends in a durable, findable place.
* An agent does not answer a choice itself ([ADR-shared-00044](shared-00044-agent-proposals-need-a-person-to-decide.md)).
* An accepted ADR changes only by a revision or a supersede
  ([ADR-shared-00004](shared-00004-revise-in-place-supersede-on-new-option.md)).
* A late answer does not bundle a new decision into an accepted ADR
  ([ADR-shared-00002](shared-00002-one-decision-per-adr.md)).
* An agent has one path for each kind of question: the routes are ordered, not chosen among.
* No new document format for facts to verify before a real case needs one (the brief).

## Considered Options

* One ordered route for choices, and the spec or an issue for anything else
* Questions kept in `.dd-dev/HANDOFF.md`, as the skills do now
* A table of open points in the origin, closed by editing it
* Every late answer as a revision of the origin
* Answers decided by the agent inside one spec and recorded as its own additions
* Work continued under the recommended option of a proposed follow-up

## Decision Outcome

Chosen option: "One ordered route for choices, and the spec or an issue for anything else", because it gives each
question one place a later step can find, keeps every choice with a person, and leaves an agent one path to follow.

The route applies to a question about an accepted ADR, its *origin*, found in any step after the origin is accepted.
A question found while the ADR is still proposed is answered in the decide step, in that ADR or, if it is a second
decision, in another one.

* **Is it a choice?** It is when a person could reasonably pick another answer than the one the agent would assume.
  The agent then stops and asks, and a person decides. The first of these that fits applies:
  1. An answer that changes the origin's chosen option is a supersede: a new proposed ADR that names the origin in its
     Context, not in `follows-from` (ADR-shared-00004).
  2. A question with options of its own, distinct from the origin's, is a second decision (ADR-shared-00002). If it
     needs an ADR by the test of ADR-shared-00024, it becomes a new proposed ADR at once, a *follow-up*, with
     `follows-from` naming the origin (ADR-shared-00053); otherwise it is a `spec-level:` bullet in the spec's Choices,
     with who decided it. The stored numeric ids of the spike are such a question: migrating them, keeping both forms
     and rejecting old files are its own options, and the answer is hard to reverse, so it is a follow-up.
  3. Any other choice states the origin's chosen option more precisely, such as an exception, and is a revision of the
     origin, classed as ADR-shared-00007 says.
* **Where a new ADR goes.** A supersede or a follow-up is drafted in its own decide pull request, because a step's
  pull request holds only that step's work. When the person cannot decide a follow-up at once, that pull request may
  merge with it still proposed, so that the warning of ADR-shared-00053 reaches later spec changes.
* **Anything else** is not a choice:
  * Work that changes behaviour goes through `ddd-spec` as planned behaviours (ADR-shared-00010).
  * A fact to verify, and other work, becomes an issue that names the origin. As for the migration issue of
    ADR-shared-00006, the agent drafts its text in `.dd-dev/HANDOFF.md`, shows it to the person before the step ends,
    and the person opens it. An unknown that needs investigating may be closed by a spike in `docs/spikes/`.
* **No silent answers.** An answer reaches an accepted ADR only by a revision or a supersede, a spec only through
  `ddd-spec`, and code only through a behaviour; never as an unmarked edit in another step.
* **The handoff points.** `.dd-dev/HANDOFF.md` still lists open questions (ADR-shared-00046), each with the ADR, spec
  bullet, revision or drafted issue it went to.
* **Open follow-ups stop the work.** At their start, `ddd-spec` and `ddd-build` look for proposed ADRs whose
  `follows-from` names an ADR the spec cites or will cite. For each, they stop and ask the person whether to wait for
  that decision; if the person says go on, the spec and the code do not answer the follow-up's question. The validator's
  warning (ADR-shared-00053) catches a change that missed one.
* **Open issues are listed, not waited for.** When the agent can read the issue tracker, `ddd-spec` searches it for
  open issues that name the ADRs the spec cites and lists them to the person. They hold facts and work, not choices,
  so they do not stop the step. The validator and the CLI do not list issues.

The text lives in the `ddd-decide`, `ddd-spec`, `ddd-build` and `ddd-review` skills and in the workflow guide; its
wording is not part of this decision. The process rules `init` writes into `AGENTS.md` do not change: they already
say to draft an ADR as proposed and stop for a choice that needs one.

### Consequences

* Good, because each choice ends in an ADR, a spec bullet or a revision, and each other question in the spec or, once
  a person opens it, an issue; all of these outlive the session.
* Good, because the routes are ordered, so the spike's numeric-id question has one route, a follow-up ADR.
* Good, because the follow-up is linked to its origin, and the spec and build steps stop while it is open.
* Good, because no new document format is built for facts to verify before a real case.
* Bad, because issues live outside the repository: the validator cannot see them, and an agent without access to the
  tracker cannot check them.
* Bad, because "could a person reasonably pick another answer" and "options of its own" are judgments; an agent can
  misjudge a choice as a fact, or a second decision as a revision.
* Bad, because a drafted issue lives only in the ignored handoff and the conversation until a person opens it, as a
  drafted migration issue does today.
* Bad, because a follow-up raised in a spec or build step is a second pull request, a decide one, beside the step's
  own.

### Confirmation

None yet. Intended: once ADR-shared-00053 is built, the validator warns, with `--base`, at a changed spec whose origin
has a proposed follow-up. The rest is skill text, which `ddd-review` checks: no answer added to an accepted ADR without
a revision or a supersede, and late choices in a spec appear as `spec-level:` bullets with who decided them. A rerun of
the spike's task with the new skills checks that the route is followed.

## Pros and Cons of the Options

### Questions kept in `.dd-dev/HANDOFF.md`, as the skills do now

* Good, because it needs no change.
* Bad, because git ignores the file and each step writes it anew, so a question can be lost.
* Bad, because it does not say where the answer goes.

### A table of open points in the origin, closed by editing it

* Good, because a reader of the origin sees its open points in one place.
* Bad, because an accepted ADR with open choices decides only part of its question (the brief).
* Bad, because each closed point edits an accepted ADR, and the table and its targets drift apart.
* Bad, because the index's `## Proposed` section already lists undecided choices.

### Every late answer as a revision of the origin

* Good, because everything about the decision stays in one file.
* Bad, because a question with options of its own is a second decision bundled into the first (ADR-shared-00002),
  approved without its own options and drivers.
* Bad, because it has no place for facts to verify or work.

### Answers decided by the agent inside one spec and recorded as its own additions

* Good, because the spec step does not stop.
* Bad, because the agent decides its own proposal (ADR-shared-00044).
* Bad, because the long Sonnet session that did this wrote a choice with real alternatives into a spec.

### Work continued under the recommended option of a proposed follow-up

* Good, because no step waits for a person.
* Bad, because a spec or code then rests on a decision no one has made, which ADR-shared-00010 and ADR-shared-00044
  exist to prevent.
* Bad, because if the person picks another option, the work already done is undone.

## More Information

Decided by @pigfoot on 2026-12-03 in the explore step ([mid-flow decisions brief](../designs/mid-flow-decisions/brief.md),
"Decisions" and "Alternatives weighed"): whether a question gets its own ADR follows ADR-shared-00024; a follow-up ADR
names its origin in `follows-from`; facts to verify go into issues until a format is decided, and dd-dev does not list
them; the spec step's search for issues that mention an ADR is kept for issues, which the validator cannot read.
@pigfoot rejected the open-points table and continuing under a proposed ADR's recommended option.

Proposed by Claude and accepted by @pigfoot on 2026-12-04, after the reviews of the drafts, together with the three
points where it differs from the brief (the checklist left out, the supersede route added, facts to verify and other
work in one route):

* The sorting into choices and the rest, and the order of the three routes for a choice, the supersede route included.
* That a supersede or follow-up gets its own decide pull request, which may merge with a follow-up proposed.
* That work which changes no behaviour goes to an issue, as the workflow guide already says, and work that changes
  behaviour goes through `ddd-spec`.
* That the agent drafts an issue in the handoff and shows it before the step ends, and a person opens it, as
  @pigfoot decided for migration issues (ADR-shared-00006).
* The rule against silent answers, and the handoff listing where each question went.
* That `ddd-spec` and `ddd-build` look for open follow-ups at their start and stop, and that `ddd-spec` lists open
  issues without stopping.
* The rejected options "questions kept in the handoff", "every late answer as a revision" and "answers decided by the
  agent".
* Added by Claude, not asked for: that an unknown may be closed by a spike, and that `ddd-review` checks the route.

The brief proposed one more part, which this ADR leaves out (Claude's proposal, accepted
by @pigfoot on 2026-12-04): **a checklist before
acceptance** (what happens to what exists, each "Bad, because" consequence, errors and limits, the specs that cite the
ADR). It is a separate decision from the route (ADR-shared-00002), and no spike run tested it; in the spike, some
agents with a session per step found the stored-ids question without it. It can be its own ADR if a rerun with the
route shows questions still found too late.

ADR-shared-00053, which this route depends on, was accepted by @pigfoot on 2026-12-04.

## Revisit when

* Facts to verify are lost in issues, or teams want them listed offline; that is the deferred format.
* A review finds a choice that an agent sent to an issue, or a second decision written as a revision.
* A rerun of the spike's task with the route still finds questions only after acceptance; then the checklist is
  reconsidered.

## Revisions

* r1, 2026-12-04, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-04.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
