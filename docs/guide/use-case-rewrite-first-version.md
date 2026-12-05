# Use case: the first version of a rewrite, from a C/C++ codebase to Rust

English · [繁體中文](../i18n/use-case-rewrite-first-version.zh-TW.md) · [日本語](../i18n/use-case-rewrite-first-version.ja.md)

A team plans to rewrite a large, mature C/C++ system in Rust. The new system must behave like the old one and replace
it in the products that use it. The old code is only a reference: nothing from it is linked into the new
system, and it is not replaced module by module.

Before anyone writes Rust, the team needs to know what the old system does and which decisions the rewrite depends
on. This page shows what one agent session produced for that first step in a repository set up with dd-dev, and what
it left for people to do.

**The result is a set of proposed decisions, not a rewrite.** The session wrote research notes, a brief and proposed
ADRs. It wrote no spec and no code, and nobody has accepted any of its decisions yet. Treat the time and cost below as
the cost of a first draft of the decisions, not of the rewrite.

## The setup

* A new git repository set up with `npx @decision-driven/dd-dev@0.0.2 init`, with nothing else in it.
* A checkout of the old codebase next to it, which the agent read and never changed. The old codebase had no ADRs and
  no design notes.
* One non-interactive Claude Code session (Claude Code 2.1.336, `claude -p`), with the model Claude Opus 5.5
  (`claude-opus-5-5`); Claude Code also used Claude Haiku 5.5 for some of its own background work. The session loaded
  only the project's settings (`--setting-sources project`), so its instructions were the `AGENTS.md` that `init`
  wrote and nothing from the user's own configuration.
* No person answered questions or approved anything during the run.

The prompt, with the system's name and goals made generic:

```text
We are starting a complete Rust re-implementation of the legacy C/C++ system whose source is in the sibling checkout
../legacy (read it, never modify it). The goal is to match or improve the legacy system on memory safety,
functionality, performance and platform support, while staying a drop-in replacement for the products that use it
today.

This repository follows the workflow in AGENTS.md. Produce the project's first version: the documents that workflow
calls for before any code, covering the whole system. Study the legacy source as deeply as you need.

No person is available during this run to answer questions or to approve anything. Record open questions where the
workflow says to, never mark anything accepted, and do not write code. Leave `npx @decision-driven/dd-dev@0.0.2
validate .` with 0 errors. Work only inside this repository. When you finish, summarise what you produced and what is
waiting for a person.
```

The prompt names no skill. The agent read the workflow skills' text because `AGENTS.md` points to it, but it did not
invoke them.

## What it produced

| | |
| --- | --- |
| Time | 49 minutes |
| Cost | about US$38, as Claude Code reported it at API prices; on a subscription this is only a guide |
| Research | 7 studies of the old code, written by 7 sub-agents the session started, each reading one part. Every claim cites a file and line, or is marked as inferred |
| Brief | 1 brief: the problem, the goal, the planned capabilities (the future specs) mapped to the old code's modules, the order in which to decide the ADRs, the open questions and the risks |
| ADRs | 24 ADRs, all `proposed`, in the full MADR form with Decision Drivers and the pros and cons of every rejected option; 18 list the ADRs they rest on in `depends-on` |
| Validator | 0 errors and 1 warning; the warning is expected (see below) |
| Review | Before finishing, the session had a separate agent that had not seen its conversation check the drafts against the old code. It applied the corrections that held up and left the rest, such as splitting some ADRs, for a person |

The ADRs cover the decisions a rewrite turns on: what "compatible" means and how to test it, how the new system
replaces the old one, which platforms it supports, how unsafe code and third-party crates are allowed, and how
behaviour may differ from the old system. Their `depends-on` lists give an order in which to decide them: six depend
on none of the others.

The session also listed open questions that only people can answer, such as which products use the old system on
which platforms and where test inputs come from, and defects it found in the old code for its owners.

## What it did not do

* **No spec and no code.** In dd-dev a spec cites only ADRs a person has accepted, so a spec citing these ADRs would
  fail the validator, and with no person present the run stops at proposed decisions. The prompt also asked for no code
  and no acceptance, so this run does not show where the agent would have stopped on its own.
* **No accepted decisions.** Every ADR waits for a person. The session recorded nobody as a decision-maker.

## What a person does next

1. Read the brief, then decide the ADRs one at a time in the order it gives: accept, reject or ask for changes, with
   the agent recording who decided ([the workflow](workflow.md)).
2. Answer the open questions; some change the recommended options.
3. Once the decisions a capability rests on are accepted, write its spec with `ddd-spec`, then build it with
   `ddd-build` and review it in a new session with `ddd-review` ([getting started](getting-started.md)).

## What to check in a first version like this

These came up in this run and are worth checking in any similar one:

* **The decision order against the capability map.** The brief said that deciding its first seven ADRs would let the
  first spec start, but its own capability table listed prerequisites for that spec outside those seven. Check that
  the ADRs you decide first really unlock the spec you want to write.
* **`applies-to`.** All 24 ADRs used `["**"]`, the whole repository, even the ones that govern a single part of the
  system. Narrow each to the files it governs.
* **Rejected options.** The review agent called some rejected options strawmen, such as "no policy". The validator
  checks that every rejected option has its pros and cons, not that it was a real choice.
* **Bundled decisions.** One ADR pinned the toolchain and chose a language edition together; the person deciding could
  accept one and reject the other. Split such ADRs before deciding them.
* **The scope warning.** An ADR scoped to a planned capability that has no spec folder yet gets the warning
  DDV-ADR-012. In a first version this is expected until the spec exists; the session kept that ADR's scope.
* **Existing ADRs.** If the old repository already has ADRs in another form or folder, such as `docs/adr/`, the
  validator does not read them, and dd-dev has no importer yet.

## How to read these numbers

They come from one run, with one model, on one codebase. The time covers the agent's work up to proposed decisions;
it does not include the people deciding them, and it says nothing about how long the rewrite will take.
