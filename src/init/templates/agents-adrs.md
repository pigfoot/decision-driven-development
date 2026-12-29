# AGENTS.md

This repository follows Decision-Driven Development (DDD) with dd-dev: decisions are recorded as ADRs, specs build on
accepted ADRs, and code builds on specs. The rules below are in force now. Each rests on an ADR in `docs/adrs/` that
dd-dev proposed and the team decides: to accept one, a person sets it to `accepted` and records who decided (rule 11);
to reject one, a person sets it to `rejected`, moves it to `docs/adrs/rejected/` and changes or removes its rule here.
`dd-dev validate` checks some rules whether or not their ADR is accepted, and also checks conventions that no rule here
states, such as the generated index and the archive folders.

## Layout

| Path | What |
| --- | --- |
| `docs/adrs/` | Decisions, one per file, `<scope>-NNNNN-<slug>.md`; `index.md` is generated |
| `docs/adrs/superseded/`, `docs/adrs/rejected/` | Superseded and rejected ADRs, kept so their IDs still resolve |
| `docs/specs/<capability>/spec.md` | One living spec per capability; its behaviours have IDs `BHV-<capability>-NNN` |
| `docs/designs/<topic>/brief.md` | Briefs of the explore step |
| `docs/spikes/` | Investigations of unknowns, one file each |
| `.dd-dev/templates/` | `adr.md` and `spec.md`, to start a new ADR or spec |
| `.dd-dev/version` | The dd-dev version this repository runs; dd-dev manages it |
| `.agents/skills/`, `.claude/skills/` | The workflow skills, the same text in both; dd-dev manages them |
| `.dd-dev/HANDOFF.md` | Where each step leaves off; kept out of git by `.dd-dev/.gitignore` |

Run dd-dev at the version in `.dd-dev/version`, in place of `<version>`:

```bash
npx @decision-driven/dd-dev@<version> validate                     # before a pull request: must report 0 errors
npx @decision-driven/dd-dev@<version> validate --base origin/main  # in a pull request, against its base branch
npx @decision-driven/dd-dev@<version> index --write                # after adding or changing an ADR
```

## Workflow

explore (`ddd-explore`, optional) → decide (`ddd-decide`) → spec (`ddd-spec`) → build (`ddd-build`, tests first) →
review (`ddd-review`, in a session that did not write the change). Each step is a skill in `.agents/skills/` and
`.claude/skills/`; each reads and writes `.dd-dev/HANDOFF.md`. A pull request's description follows the repository's
pull request template, filled in and passed with `gh pr create --body-file -`.

## Rules

1. Before writing a spec or code, list the choices you are making. A choice needs an ADR when it has a real alternative
   and at least one of these holds: it reaches beyond one document, it is a public interface, or it is hard to reverse.
   Draft such an ADR as `proposed` and stop until the user decides it. Every spec has a `## Choices` section that names
   the ADR behind each choice or marks the choice `spec-level:`.
   ([ADR-shared-00001](docs/adrs/shared-00001-when-a-choice-needs-an-adr.md))
2. An ADR starts from `.dd-dev/templates/adr.md`, dd-dev's format based on the MADR 4.0.0 full template: it has Decision
   Drivers and, for every option it rejects, the option's pros and at least one "Bad, because" line.
   ([ADR-shared-00002](docs/adrs/shared-00002-madr-full-template.md))
3. An ADR holds one decision; a second decision gets its own ADR.
   ([ADR-shared-00003](docs/adrs/shared-00003-one-decision-per-adr.md))
4. An ADR's ID is `ADR-<scope>-NNNNN`, numbered per scope, and its file is `docs/adrs/<scope>-NNNNN-<slug>.md`; an ID is
   never reused, also not after its ADR is rejected or superseded.
   ([ADR-shared-00004](docs/adrs/shared-00004-scoped-ids.md))
5. An ADR's scope is the name of the capability folder under `docs/specs/` that the decision applies to, or `shared`
   when it applies to more than one capability or to the whole repository.
   ([ADR-shared-00005](docs/adrs/shared-00005-scope-is-capability-or-shared.md))
6. A spec cites an ADR only once it is accepted, and lists it in its `decisions`; a pull request that changes behaviour
   names the spec it builds, as `spec:<capability>`.
   ([ADR-shared-00006](docs/adrs/shared-00006-spec-cites-accepted-adrs-code-cites-spec.md))
7. To change a decision while its chosen option and its problem stay, revise its ADR in place: raise `revision` and add
   a line under Revisions. When either changes, write a new ADR; in the change that accepts it, mark the old ADR
   `superseded` and move it to `docs/adrs/superseded/`.
   ([ADR-shared-00007](docs/adrs/shared-00007-revise-in-place-supersede-on-new-option.md))
8. A decision changes only through its own ADR, by revising or superseding it as rule 7 says; another ADR, a spec or
   code never changes it. ([ADR-shared-00008](docs/adrs/shared-00008-decision-changes-only-in-its-own-adr.md))
9. A spec states each behaviour of its capability as a block with an ID `BHV-<capability>-NNN`, a status and Given, When
   and Then. Every `active` behaviour is cited, by its ID in a test's name or comment, by a test that checks its Given,
   When and Then. ([ADR-shared-00009](docs/adrs/shared-00009-behaviours-in-spec-cited-by-tests.md))
10. A behaviour's Given, When or Then changes only in a spec pull request, which sets it to `planned`; a later pull
    request makes it `active` without changing that text and adds or changes a test that cites it. A behaviour that is
    no longer true becomes `retired: <reason>`; no behaviour block is deleted.
    ([ADR-shared-00010](docs/adrs/shared-00010-behaviour-changes-in-two-steps.md))
11. A proposal you make stays a proposal until the user decides: never set an ADR to `accepted` or `rejected` yourself,
    and treat a choice you asked about as open until the user answers. Record in the ADR who proposed and who decided
    each part. ([ADR-shared-00011](docs/adrs/shared-00011-agent-proposals-need-a-person-to-decide.md))
12. `AGENTS.md` is the only instruction file for agents and stays about one screen; do not add a `CLAUDE.md` or another
    file with rules of its own. ([ADR-shared-00012](docs/adrs/shared-00012-agents-md-only-instruction-file.md))
13. Keep documents out of the repository root: apart from `AGENTS.md`, `README.md` and `LICENSE`, ADRs, specs and other
    Markdown documents go under `docs/`. This rule does not govern where code and tests live, nor the Markdown that
    tools keep in their own folders, such as `.dd-dev/` and the skill folders.
    ([ADR-shared-00013](docs/adrs/shared-00013-documents-under-docs.md))
14. An ADR holds the chosen option, its reasons and its commitments: what tells the option apart from the others, and what
    the ADR promises about later changes. The complete definition, such as every flag, field or pattern, goes in the
    spec. Rule 1 still says which choices need an ADR, a new flag included.
    ([ADR-shared-00014](docs/adrs/shared-00014-adr-holds-commitments-spec-holds-definition.md))
