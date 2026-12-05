# dd-dev

[![ci](https://github.com/pigfoot/decision-driven-development/actions/workflows/ci.yml/badge.svg)](https://github.com/pigfoot/decision-driven-development/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@decision-driven/dd-dev.svg)](https://www.npmjs.com/package/@decision-driven/dd-dev)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

**Agents propose. People decide. A validator keeps the record straight.**

[Quick start](#quick-start) · [How it works](#how-it-works) · [Docs](#docs) · [Decisions](docs/adrs/index.md)

English · [繁體中文](docs/i18n/README.zh-TW.md) · [日本語](docs/i18n/README.ja.md)

`dd-dev` is a toolkit for **Decision-Driven Development** (DDD, not Domain-Driven Design), for teams whose code is
written by AI agents. Every decision is an ADR (Architecture Decision Record) that keeps the options it rejected and
why. Specs build only on accepted ADRs, code builds on specs, and a validator checks those links instead of trusting
a prompt to.

> **Status: 0.0.2, early.** The validator, the ADR index generator and `dd-dev init` work, and their tests run on
> Linux, macOS and Windows. The five workflow skills were run end to end in Claude Code and Codex on macOS. Two
> GitHub Actions setups for running the validator in CI are in [the CI guide](docs/guide/ci.md). `dd-dev upgrade`
> brings a repository set up by an earlier release to the new one; an AI review job in CI is not built yet. See the
> [roadmap](#roadmap).

## See it in action

We built a small to-do web page with the five skills, then came back "two months later" and asked for something an
earlier decision had ruled out. The same prompts ran in Claude Code (Opus 5.5) and in Codex (gpt-6.1-sol, effort
high), and both showed the same five things:

1. **Explore grills you before anything is decided**: one question at a time, each with options and a
   recommendation.
2. **The agent proposes, you decide**: every ADR stays `proposed` until you accept it, and records who decided.
3. **The build stops at a choice nobody decided** and drafts an ADR for you, before writing code.
4. **A review in a fresh session finds code no spec covers**, and quotes the sentence it breaks.
5. **A later request meets the old decision**: asked for sync, neither agent wrote a backend; both proposed a decision
   to replace the storage one.

```text
You: /ddd-explore I want a to-do list web page.
AI:  Who will use it?  1. Just you (recommended)  2. Several people, one list  3. ...
You: Just me. Mostly on my laptop, maybe on my phone later.
AI:  The phone matters here: a list saved in the laptop's browser stays on the laptop.
     Where should the list be kept?  1. In the browser only  2. Browser + export (recommended)  3. A server
You: In the browser only. I don't want to run a server.
     ... ddd-decide, ddd-spec, ddd-build, ddd-review ...

  (two months later, a new session; no skill named)
You: I now use the list on my phone too. Add sync so my phone shows the same list.
AI:  Two months ago you said "I don't want to run a server." Does that still hold?
       A. Manual export and import  B. A storage account you have  C. A hosted backend  D. Your own server
     Then a brief, a review, and an ADR that replaces the storage decision.
```

Shortened from the Claude Code run. Both full transcripts, the prompts and the method are in
[the demo spike](docs/spikes/2026-11-30-demo-todo-page.md). A **behaviour** is one Given/When/Then example in a spec:
`planned` once its text is agreed, `active` once a test that cites its ID passes.

### A larger case: the first version of a rewrite

We also pointed one agent session at a large, mature C/C++ codebase that a team plans to rewrite in Rust, in a new
repository set up with `dd-dev init`, with no person present. In **49 minutes** (Claude Code with Claude Opus 5.5,
about **US$38** at API prices) it wrote seven studies of the old code, a brief, and **24 proposed ADRs** in the full
MADR form, with `depends-on` giving the order to decide them; `dd-dev validate` reported 0 errors. It wrote no spec
and no code: these are proposed decisions for people to make, not a rewrite. The setup, the prompt and what to check
in such a first version are in [the use case](docs/guide/use-case-rewrite-first-version.md).

### How this differs from spec-driven tools

Spec-driven tools such as [OpenSpec](https://github.com/Fission-AI/OpenSpec) also explore first and keep a living
spec. The difference is where a decision lives afterwards and what happens when it is touched again:

| | OpenSpec-style spec-driven development | dd-dev |
| --- | --- | --- |
| Why a choice was made | In the change's `design.md`, archived with the change | In its own ADR, in force until replaced, with every rejected option and why |
| Who accepts it | You review the plan before code | The agent cannot: an ADR stays `proposed` until a person accepts it, and records who did |
| A choice nobody decided, found while building | Artifacts are updated as you go, with no rigid phase gates | The build stops and drafts an ADR for you to decide |
| A later request that contradicts an old choice | A new change; the old reasoning is in the archive | The agent reads the ADR in force and proposes a replacement, revised in place or superseded |
| What a tool checks | `openspec validate`: artifact format; its gates warn | `dd-dev validate`: specs cite ADRs only once they are accepted, every `active` behaviour is cited by a test, and with `--base` a changed behaviour goes back to `planned` |

<details>
<summary><strong>What do an ADR and a spec look like?</strong></summary>

From the Claude Code run above. An ADR is a [MADR 4.0.0](https://adr.github.io/madr/) document with front matter the
validator reads; shortened here, the template has every MADR section:

```markdown
---
id: ADR-shared-00001
title: "The to-do list keeps its items in the user's browser only, with no server and no export or import"
status: accepted
scope: shared
applies-to: ["**"]
decision-makers: ["@alice"]
revision: 1
superseded-by: null
---

## Considered Options
* A. Nowhere: the list is lost when the page is closed
* B. In the browser only, with no server and no export or import
* C. In the browser, plus export and import of a JSON file
* D. On a server

## Decision Outcome
Chosen option: "B. In the browser only, with no server and no export or import", because ...

## Pros and Cons of the Options
### D. On a server
* Good, because the same list is on every device, and sharing becomes possible later.
* Bad, because it needs a backend, hosting, and protection against strangers reading or changing the list.
* Bad, because the user said they do not want to run a server.
```

A spec states behaviours, each with an ID that its tests cite:

```markdown
#### BHV-todo-list-004: the list is the same after a reload
- Status: active
- Given: the user has added "Buy milk" and then "Call mum" in this browser
- When: the list is loaded again from this browser's storage, as on a reload
- Then: the list has "Buy milk" and "Call mum", in that order
```

`dd-dev init` writes the full templates to `.dd-dev/templates/`. [The workflow guide](docs/guide/workflow.md)
explains each part, and this repository's [validator spec](docs/specs/validator/spec.md) is a complete example.

</details>

## Quick start

The package is `@decision-driven/dd-dev`; its command is `dd-dev`. Requires Node 24 or later with npm, and git 2.41.0
or later. In a git repository:

```bash
npx @decision-driven/dd-dev init
git add AGENTS.md docs .dd-dev .github .agents .claude && git commit -m "chore: set up dd-dev"
```

`init` writes `AGENTS.md` with the workflow's rules, the ADR and spec templates, a pull request template, and the five
skills for Claude Code and Codex. It skips files that already exist, so if you already have an `AGENTS.md` (or a
`CLAUDE.md`, which makes Claude Code ignore `AGENTS.md`), see
[Getting started](docs/guide/getting-started.md#before-the-first-step).
To make the rules a required check on every pull request, copy one of the [CI setups](docs/guide/ci.md).

Start a new agent session so it loads `AGENTS.md` and the skills, then:

- **Not sure what to build yet?** Start with `/ddd-explore`: it researches, asks you one question at a time, and
  writes a brief with the options and the decisions still open.
- **Facing a choice?** `/ddd-decide <the choice>` drafts an ADR and asks you to decide.

In Codex, call a skill as `$ddd-decide` or pick it with `/skills`. The skills are optional: `AGENTS.md` states the
rules, so a frontier model follows them on a plain request too, as in the demo's last step. The skills give each
step's procedure in detail, and the planned lite profile for smaller models will rely on them.

Check the repository any time with:

```bash
npx @decision-driven/dd-dev validate    # on a branch, add --base main to also compare it with main
```

With Bun, `bunx @decision-driven/dd-dev` works the same way; the files `init` writes use `npx`.

[Getting started](docs/guide/getting-started.md) walks through a first change.

## How it works

| Step | Skill | Writes | Checked by the validator |
| --- | --- | --- | --- |
| Explore (optional) | `ddd-explore` | A brief in `docs/designs/<topic>/` | Every ADR and behaviour ID it mentions exists |
| Decide | `ddd-decide` | An ADR in `docs/adrs/`, `proposed` until you decide | The MADR sections; every rejected option has a reason; unique IDs |
| Specify | `ddd-spec` | `docs/specs/<capability>/spec.md`; new behaviours `planned` | The spec cites ADRs only once they are accepted; with `--base`, new and changed behaviours are `planned` |
| Build | `ddd-build` | Tests that cite behaviour IDs and fail first, then code; behaviours `active` | Every `active` behaviour is cited by a test; with `--base`, its text did not change |
| Review | `ddd-review` | Findings with `file:line` and the sentence they rest on | Nothing more; the skill stops if its session wrote the change |

A **capability** is one area of the product with one living spec, such as `todo-list` in the demo above.

| Who | Does |
| --- | --- |
| **You** | Accept or reject each ADR, and merge each step's pull request. Your merge is what makes a decision accepted. |
| **The agent** | Researches, drafts ADRs as `proposed`, writes specs, tests and code, and reviews in a fresh session. Its skills tell it never to accept its own proposal. |
| **The validator** | Checks the files deterministically, for every model and tool. Run it in your terminal, and in CI as a required check with [a GitHub Actions setup](docs/guide/ci.md). |

The validator finds the tests of Rust, Go, Java, Python, Kotlin, Swift and JavaScript/TypeScript in their usual
layouts with no configuration. It reads files only; it never runs your tests. More in
[the validator guide](docs/guide/validator.md).

## Why

When agents write all of the code, three things go wrong in practice:

1. **Agents act on stale decisions.** A decision is corrected after release, but the correction lands in a note,
   another ADR or a spec, while the original ADR still states the old rule. The next agent builds on it.
2. **Instructions grow until agents cannot use them.** Instruction files and ADR indexes reach hundreds of lines,
   and agents lose the rules that matter.
3. **Reviews re-ask settled questions** or suggest options that were already rejected, because the reasons were
   never written down.

Even frontier models drift within one long session, so the rules live in files and in checks, not in a model's
memory.

### How it compares

**vs. [Spec Kit](https://github.com/github/spec-kit) and [OpenSpec](https://github.com/Fission-AI/OpenSpec)**:
they structure *what* to build; decisions live in per-feature research notes (Spec Kit) or in each change's design
notes, archived with the change (OpenSpec). dd-dev keeps each decision in one ADR, revised in place, and a spec may
cite an ADR only once it is accepted. An OpenSpec schema is planned for teams already on OpenSpec.

**vs. [adrkit](https://github.com/mbeacom/adrkit)**: machine-readable ADRs and PR comments that list the governing
decisions, but no specs. dd-dev ties decisions to specs, and specs to the tests that prove them.

**vs. [EGM](https://github.com/google/elephant-goldfish-model)**: fresh-context review of design documents, with
decisions inside each document. dd-dev's review also runs in a fresh session, and reads the decisions in force from
their own files ([EGM issue #408](https://github.com/google/elephant-goldfish-model/issues/408) asks for the same).

The full comparison is in [the prior-art spike](docs/spikes/2026-11-28-prior-art.md).

## Docs

→ **[Getting started](docs/guide/getting-started.md)**: set up a repository and make a first change<br>
→ **[The workflow](docs/guide/workflow.md)**: core ideas, steps, layout, writing ADRs and specs<br>
→ **[The validator](docs/guide/validator.md)**: commands, exit codes, supported languages, config, every rule<br>
→ **[CI](docs/guide/ci.md)**: two GitHub Actions setups, how to require the check, and what they do not stop<br>
→ **[Use case](docs/guide/use-case-rewrite-first-version.md)**: one agent session drafts the decisions for a C/C++-to-Rust rewrite<br>
→ **[Decisions](docs/adrs/index.md)**: every decision behind this toolkit, with the options it rejected<br>
→ **Specs**: [validator](docs/specs/validator/spec.md) and [init](docs/specs/init/spec.md)<br>
→ **[Concept brief](docs/designs/dd-dev/concepts_brief.md)**: the design of record<br>
→ **[Research](docs/spikes/)**: the investigations behind it

## Roadmap

| Area | State |
| --- | --- |
| Validator: static checks, ADR index, behaviour rules against a base (`--base`) | done |
| `dd-dev init`: `AGENTS.md`, templates, proposed process ADRs, the five skills | done, first version |
| Validator: other base/head rules (revision bumps and classes, impact lists, gate paths) | planned, in the [validator spec](docs/specs/validator/spec.md) |
| `dd-dev upgrade`: the skills replaced, edited files kept with the changes beside them | done ([guide](docs/guide/getting-started.md#upgrade)) |
| `dd-dev init`: the pull request template, which the skills fill in | done ([guide](docs/guide/getting-started.md#what-init-writes)) |
| Links between ADRs: `follows-from` for a follow-up, `depends-on` for what a decision rests on, and a warning where a decision rests on a superseded one | done ([workflow](docs/guide/workflow.md)) |
| The rest of `init` (`CODEOWNERS`, config, lite profile) | designed |
| CI workflow for adopters | done for GitHub Actions: two setups to copy from [the CI guide](docs/guide/ci.md) |
| AI review job in CI, with verdicts bound to the ADR text they read | designed ([ADR-shared-00013](docs/adrs/shared-00013-verdict-bound-to-adr-blob-ids.md)) |
| OpenSpec schema | designed ([ADR-shared-00018](docs/adrs/shared-00018-standalone-first-with-openspec-schema.md)) |
| Importer for existing repositories | later |

## Contributing

This repository is built with its own workflow: a new behaviour needs a spec, and a new decision needs an ADR,
proposed as `status: proposed`. Read [AGENTS.md](AGENTS.md) first; it applies to people and agents alike.

```bash
git clone https://github.com/pigfoot/decision-driven-development.git
cd decision-driven-development
bun install
bun test             # all tests, including the bundle under Node and Bun
bun run typecheck
bun run validate     # dd-dev validate on this repository; must report 0 errors
bun run build        # writes dist/cli.js; run it with `node dist/cli.js validate /path/to/repo`
```

CI runs the tests on Linux, macOS and Windows with Node 24 and 26. Commits follow
[Conventional Commits](https://www.conventionalcommits.org/) and are signed off (`git commit --signoff`). Ask before
adding a dependency.

## Acknowledgements

- [OpenSpec](https://github.com/Fission-AI/OpenSpec): the capability-folder layout and the explore step.
- [intent-driven-dev/openspec-schemas](https://github.com/intent-driven-dev/openspec-schemas) and
  [intent-driven.dev](https://intent-driven.dev/knowledge/openspec/): ADRs kept beside living specs, outside any
  single change, and a written threshold for durable decisions.
- [GitHub Spec Kit](https://github.com/github/spec-kit): a project constitution and per-feature research decisions.
- [MADR](https://adr.github.io/madr/): the ADR template.
- [Elephant-Goldfish Model (EGM)](https://github.com/google/elephant-goldfish-model): fresh-context multi-lens review,
  used while designing this toolkit.
- [adrkit](https://github.com/mbeacom/adrkit) and
  [spec-kit-arch-governance](https://github.com/ashbrener/spec-kit-arch-governance): machine-readable ADRs and
  citation checks, the closest existing tools.
- Felix Rieseberg, [How to be more ambitious](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/):
  the Altitude, Depth and Range ideas behind the explore step.

## License

[Apache License 2.0](LICENSE) ([ADR-shared-00027](docs/adrs/shared-00027-apache-2-licence.md)).
