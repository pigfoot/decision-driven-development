# AGENTS.md

`dd-dev` is an open-source toolkit for Decision-Driven Development (DDD): decisions are recorded as ADRs, specs
build on accepted ADRs, and code builds on specs. This repository builds the toolkit with its own workflow.
The design of record is [the concept brief](docs/designs/dd-dev/concepts_brief.md); where it and an ADR differ,
the ADR wins.

## Layout

| Path | What |
| --- | --- |
| [docs/adrs/](docs/adrs/index.md) | Decisions, one per file, `ADR-<scope>-NNNNN`; start from the index |
| [docs/specs/](docs/specs/) | One living spec per capability, `docs/specs/<capability>/spec.md`, with its behaviours |
| `docs/tasks/` | Plans of changes that span several PRs; finished ones in `docs/tasks/archive/` ([ADR-shared-00032](docs/adrs/shared-00032-task-file-per-change-archived.md)) |
| [docs/guide/](docs/guide/) | User guide: getting started, the workflow, the validator; the README links here |
| [docs/i18n/](docs/i18n/) | Translations (Traditional Chinese, Japanese) of the README and the use-case guide; the English files are the source |
| [docs/designs/](docs/designs/) | Explore-step briefs |
| [docs/spikes/](docs/spikes/) | Research and investigations |
| [src/](src/), [test/](test/) | The validator ([spec:validator](docs/specs/validator/spec.md)) and `init` ([spec:init](docs/specs/init/spec.md)) |
| [src/init/](src/init/) | What `init` writes into other repositories: `AGENTS.md` texts, templates, proposed process ADRs (package content, not this repository's documents) |
| [schema/](schema/) | Generated JSON Schema files; regenerate, do not edit |

Stack: TypeScript, developed with Bun, the published package also runs under Node
([ADR-shared-00019](docs/adrs/shared-00019-typescript-on-bun.md)).

```bash
bun install
bun test                 # all tests, including the bundle under Node and Bun
bun run typecheck
bun run validate         # dd-dev validate on this repository; must report 0 errors
bun run src/cli.ts index --write .   # after adding or changing an ADR
bun run build            # checks schema/, bundles dist/cli.js, writes dist/THIRD_PARTY_NOTICES
gh actions-lock          # after changing any `uses:` in .github/workflows (ADR-shared-00026)
```

## Workflow

explore → decide (ADR) → spec → build (tests first) → review. A spec cites an ADR only once it is accepted; a behaviour
change cites a spec ([ADR-shared-00010](docs/adrs/shared-00010-workflow-gates-adr-spec-code.md)). A behaviour's text changes
only in a spec PR, and it becomes `active` in a later PR with the tests that cite it
([ADR-shared-00035](docs/adrs/shared-00035-behaviour-changes-in-two-steps.md)).

## Rules

1. **Before writing a spec or code, list the choices you are making.** A choice with a real alternative that
   reaches beyond one document, is a public interface or is hard to reverse needs an ADR: stop, draft it and ask
   the user ([ADR-shared-00024](docs/adrs/shared-00024-when-a-choice-needs-an-adr.md)). Every spec has a
   `## Choices` section.
2. ADRs use the MADR 4.0.0 full template, with Decision Drivers and the Pros and Cons of every rejected option
   ([ADR-shared-00001](docs/adrs/shared-00001-madr-full-template.md)); one decision per ADR. An ADR holds the choice, its
   reasons and its commitments; the complete definition goes in the spec
   ([ADR-shared-00057](docs/adrs/shared-00057-adr-holds-commitments-spec-holds-definition.md)).
3. Change a decision only in its own ADR: revise in place when the chosen option stays, supersede with a new ID
   when it changes ([ADR-shared-00004](docs/adrs/shared-00004-revise-in-place-supersede-on-new-option.md),
   [ADR-shared-00005](docs/adrs/shared-00005-decision-changes-only-in-its-own-file.md)).
4. Proposals you make stay proposals until the user approves them; record who decided what
   ([ADR-shared-00044](docs/adrs/shared-00044-agent-proposals-need-a-person-to-decide.md)).
5. Never include content from private or company-internal projects; this repository is public. The one exception,
   approved by @pigfoot, is the anonymised run in [the use case](docs/guide/use-case-rewrite-first-version.md).
6. Ask before adding a dependency, and before any outward action (creating repositories, pushing, publishing).
7. Commits: conventional commits, `--signoff --gpg-sign`. Documents are written in English; the README and the use-case guide
   also have Traditional Chinese and Japanese translations in `docs/i18n/`, which follow the English files.
8. Session notes go in `.agents/HANDOFF.md`, which is ignored by git and never committed.
