---
id: ADR-shared-00036
title: "State a spec's general requirements as rules and place each behaviour, as a concrete example, under the rule it illustrates"
status: accepted
scope: shared
applies-to: ["docs/specs/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00033]
---

# ADR-shared-00036: State a spec's general requirements as rules and place each behaviour, as a concrete example, under the rule it illustrates

## Context and Problem Statement

ADR-shared-00033 states a capability's behaviours as Given/When/Then blocks inside the spec's `## Behaviour` section,
but does not say how they relate to the rest of that section. Many specs also state general requirements: the
validator spec lists 39 rules in a table, each with an ID, a severity, the files it applies to and its check, and
conditions such as "every option other than the chosen one has a subsection". A Given/When/Then block describes one
situation, so a requirement that holds for every case can be stated by blocks only by writing them as "Given any ..."
statements, which are the rule again in another form, or by listing examples, which never cover every case.

Without a decision, a spec can state the same requirement twice, once in a rule and once in a block, with neither
marked as the one that counts, and the two drift; or it can keep rules and blocks in separate parts of the spec, so a
reader of a rule does not see the examples that pin it down.

BDD practice separates the two. In Gherkin, the `Rule` keyword (since Gherkin 6) represents "one business rule that
should be implemented", "should contain one or more scenarios that illustrate the particular rule", and an `Example`
is "a concrete example that illustrates a business rule"
([Gherkin reference](https://cucumber.io/docs/gherkin/reference/)). In Example Mapping, rules are written on cards,
and "for each rule, we may need one or more examples to illustrate it", placed "under the relevant rule"; the same
article notes that "some rules are so obvious you don't need examples at all"
([Matt Wynne, Introducing Example Mapping, 2015](https://cucumber.io/blog/bdd/example-mapping-introduction/)).

## Decision Drivers

* Each requirement has one normative statement; a second copy drifts (ADR-shared-00005, ADR-shared-00033).
* A requirement that holds for every case can be stated completely.
* A reader of a requirement sees the examples that pin it down, in the same place.
* Every behaviour stays a concrete, black-box Given/When/Then block that a test can cite (ADR-shared-00033).
* Specs without general requirements are not made heavier.

## Considered Options

* Rules state the requirements; behaviours are concrete examples placed under the rule they illustrate
* Rules and behaviours both kept, in separate parts of the Behaviour section
* Behaviours replace rules; every requirement is written as Given/When/Then

## Decision Outcome

Chosen option: "Rules state the requirements; behaviours are concrete examples placed under the rule they
illustrate", because it gives each requirement one complete statement, keeps every behaviour a concrete case a test
can prove, and puts the two together, as Gherkin's `Rule` and Example Mapping do.

* **Rule.** A general requirement of the capability, stated inside `## Behaviour`, is a rule. The spec chooses its
  form: a heading followed by its statement, a row of a table or an item of a list. Its statement is the normative
  text; it states the requirement completely, for every case.
* **Examples.** A behaviour block (ADR-shared-00033) that illustrates a rule sits under the heading that holds the
  rule (the rule's own heading, or the heading of its table or list), at a deeper heading level. Its Given, When and
  Then describe one concrete situation and its observable result. It does not restate the rule and adds no
  condition the rule does not state. An example and its rule that disagree are a defect of the spec, fixed in a spec
  PR; neither wins by default, because the example is the text a test proves and the rule is prose.
* **Coverage.** In a spec that has behaviours, each rule should have at least one, and more where it has several
  conditions or edge cases worth pinning down; the examples need not cover every case, the rule does. A spec may say,
  in its Acceptance section, that every rule must have one. A spec without behaviours stays valid
  (ADR-shared-00033).
* **Summaries.** A spec may keep a summary of its rules, such as an index table of IDs and titles. A summary is not
  normative; where it differs from a rule, the rule counts.
* **Behaviours outside a rule.** A behaviour that illustrates no rule is a requirement stated only as that concrete
  case, and sits under another heading of the Behaviour section. A spec may have rules and such behaviours side by
  side, or behaviours only, as ADR-shared-00033 allows.

### Consequences

* Good, because each requirement is stated once, completely, and marked as the text that counts.
* Good, because the examples of a rule sit next to it, so a reader and a reviewer see what the rule means in
  concrete cases.
* Good, because behaviours stay concrete and black-box, as ADR-shared-00033 requires, and tests keep citing them.
* Good, because the structure follows known BDD practice, so it is familiar to teams that use Gherkin or Example
  Mapping.
* Bad, because a rule's statement is not under the two-step flow of ADR-shared-00035; only its examples are. A rule
  changed without changing an example passes the base/head rules, unless the capability ties a rule change to a new
  rule ID as the validator does (ADR-validator-00002).
* Bad, because no check yet tells a rule from other prose or verifies that every rule has a behaviour; the review
  catches it until the validator does.
* Bad, because the validator spec must be restructured: each row of its Rules table becomes a heading with the
  rule's statement and examples, and the table shrinks to an index of IDs, severities and titles.

### Confirmation

The validator spec has one heading per rule with its behaviours under it, and its Acceptance 2 requires a behaviour per
rule; `test/spec-sync.test.ts` keeps the Rules table, the code and the rule table in `docs/guide/validator.md` in
step.

## Pros and Cons of the Options

### Rules and behaviours both kept, in separate parts of the Behaviour section

* Good, because a spec's existing rule table stays as it is, and behaviours are added in their own subsection.
* Good, because the validator spec, the spec-sync test and the README need no restructuring.
* Bad, because a rule and the examples that pin it down are read in two places, so a reader of a rule does not see
  them and an edit to one easily misses the other.
* Bad, because a rule and its examples sit apart, so a disagreement between them is less likely to be noticed.

### Behaviours replace rules; every requirement is written as Given/When/Then

* Good, because there is one kind of statement, and every statement has a status and a test.
* Good, because every requirement is under the two-step flow of ADR-shared-00035.
* Bad, because a requirement that holds for every case is either written as a "Given any ..." block, which is a rule
  in Given/When/Then form and no longer a concrete case, or as examples that leave cases unstated.
* Bad, because metadata of a rule, such as a severity, the files it applies to and its source ADR, has no place in
  the four bullets.
* Bad, because a typo fix in a long rule sends its behaviour back to `planned`, so rules with many conditions churn.

## More Information

Session of 2026-11-30, planning the conversion of the validator spec to behaviours (handoff action 1). Claude first
recommended keeping the validator's Rules table as the normative text, with behaviours that cite rule IDs as proofs;
asked by @pigfoot for a recommendation without regard to the existing files, Claude recommended one heading per rule
with its examples under it and an index table, after checking Gherkin's `Rule` keyword and Example Mapping; @pigfoot
chose that structure. Added by Claude when drafting and revised after an advisor review: an example adds no
condition and a disagreement is a spec defect (the draft let the rule win, which would let prose that a code PR can
edit override the text a test proves); coverage as "should", matching both sources and ADR-shared-00014; summaries
are not normative (the draft said they repeat no condition, which an index of titles cannot meet); behaviours
outside a rule, with the spec choosing a rule's form; and a "changes" bullet that stated an unenforced expectation,
dropped. @pigfoot accepted these as recommended, knowing that a rule's text stays outside the two-step flow of
ADR-shared-00035.
Edited after acceptance, before the file was committed, at @pigfoot's approval (2026-11-30): a Bad bullet of the
"separate parts" option said nothing decides which of a rule and a behaviour counts, which no longer told it apart
from the chosen option once a disagreement became a spec defect; it now names the distance between a rule and its
examples.

Confirmation updated after acceptance at @pigfoot's approval (2026-11-30), before the first release, to name what checks
the decision now.

## Revisit when

* Rules are often changed without any example changing, so their changes escape review.
* Specs become hard to read because rules and their examples are interleaved.

## Revisions

* r1, 2026-11-30, initial. Proposed by Claude; accepted by @pigfoot on 2026-11-30.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions.
