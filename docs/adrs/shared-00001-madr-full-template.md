---
id: ADR-shared-00001
title: "Record decisions with the MADR 4.0.0 full template, with Decision Drivers and Pros and Cons required"
status: accepted
scope: shared
applies-to: ["docs/adrs/**"]
decision-makers: ["@pigfoot"]
revision: 4
superseded-by: null
depends-on: [ADR-shared-00053, ADR-shared-00055]
---

# ADR-shared-00001: Record decisions with the MADR 4.0.0 full template, with Decision Drivers and Pros and Cons required

## Context and Problem Statement

Every decision needs a fixed format that agents write, review agents read and a validator checks. The author's earlier research picked the MADR 4.0.0 minimal template to keep human-written ADRs short. In this toolkit an agent (`ddd-decide`) writes the ADRs, and review agents read them to avoid re-suggesting rejected options and to judge whether a new fact reopens a decision; the minimal template records neither the reasons options were rejected nor the drivers behind the choice.

## Decision Drivers

* Review agents need each rejected option's reason (author's research: rejected options and reasons are required).
* Decision drivers tell whether a new fact reopens a decision.
* An agent, not a person, writes the ADRs.
* Agents receive generated digests, so file length costs little context.
* The validator needs fixed sections.

## Considered Options

* MADR 4.0.0 full template; Decision Drivers and Pros and Cons of every rejected option required; consulted, informed and More Information optional
* MADR 4.0.0 minimal template plus front matter
* Both, as a profile chosen at `init`
* Nygard format

## Decision Outcome

Chosen option: "MADR 4.0.0 full template; Decision Drivers and Pros and Cons of every rejected option required; consulted, informed and More Information optional", because review agents need the reason each option was rejected and the drivers behind the choice, the extra writing cost falls on an agent rather than a person, and agents are given generated digests rather than whole files, so length costs little in context.

Section order: front matter; title; Context and Problem Statement; Decision Drivers; Considered Options; Decision Outcome (with `Chosen option:`, Consequences, Confirmation); Pros and Cons of the Options (every rejected option, at least one Bad; the chosen option's are in Consequences); More Information (optional); Revisit when; Revisions. Front matter: `id`, `title`, `status`, `scope`, `applies-to`, `decision-makers`, `revision`, `superseded-by`; optional `consulted`, `informed`, `follows-from` for a follow-up ADR (ADR-shared-00053), and `depends-on` for the ADRs a decision rests on (ADR-shared-00055). MADR's `date` is not used; git history and the Revisions lines carry dates.

### Consequences

* Good, because review agents can see why an option was rejected and stop suggesting it.
* Good, because Decision Drivers give a test for whether a new fact reopens a decision.
* Bad, because ADRs are about twice as long; humans skim the index and the PR summary instead.
* Bad, because pros and cons of rejected options must be kept accurate on revision.

### Confirmation

Validator rules DDV-ADR-002 (front matter), DDV-ADR-005 (sections in order), DDV-ADR-006 (one chosen option),
DDV-ADR-007 (pros and cons of every rejected option) and DDV-ADR-008 (decision drivers), each with behaviours in the
validator spec.

## Pros and Cons of the Options

### MADR 4.0.0 minimal template plus front matter

* Good, because short; the author's earlier research chose it to keep human-written ADRs short.
* Bad, because rejected options carry no reasons and decisions no drivers, so review agents cannot tell why an option was turned down.

### Both, as a profile chosen at `init`

* Good, because teams pick their trade-off.
* Bad, because choosing minimal would switch off the guarantee that rejected options carry reasons, and the validator must support two layouts.

### Nygard format

* Good, because easiest to write; scored higher with students in the EASE 2026 study.
* Bad, because rejected options are not structured; teams must add them by convention.

## More Information

Decided by the author on 2026-11-28 after Claude re-evaluated the template choice from an adopter's point of view. Background: [concept brief](../designs/dd-dev/concepts_brief.md).

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now, and to fix typos.

Revision 2 (2026-12-04) adds the key `follows-from` that ADR-shared-00053 decides; it was proposed by Claude and
accepted by @pigfoot on 2026-12-04, together with ADR-shared-00053. Its impact list: the ADR schema and `schema/`, the DDV-ADR-002
rule text and hint in the validator spec and `src/rules/adr.ts`, and the process ADR `init` ships
(`src/init/process-adrs/shared-00002-madr-full-template.md`).

Revision 3 (2026-12-04) adds the key `depends-on` that ADR-shared-00055 decides; it was proposed by Claude and accepted
by @pigfoot on 2026-12-04, together with ADR-shared-00055. Its impact list:
the ADR schema and `schema/`, the DDV-ADR-002 rule text in the validator spec and `src/rules/adr.ts`, the ADR template
guidance in the `ddd-decide` skill, and the same process ADR.

## Revisit when

ADRs regularly exceed what reviewers read, or rejected-option reasons go stale on revision.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
* r2, 2026-12-04, substantive: the optional front matter key `follows-from` is added to the list, as ADR-shared-00053
  decides. Proposed by Claude; accepted by @pigfoot on 2026-12-04.
* r3, 2026-12-04, substantive: the optional front matter key `depends-on` is added to the list, as ADR-shared-00055
  decides. Proposed by Claude; accepted by @pigfoot on 2026-12-04.
* r4, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
