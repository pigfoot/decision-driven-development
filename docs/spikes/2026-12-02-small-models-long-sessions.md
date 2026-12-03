# Spike: small models, long sessions and skills

- Date: 2026-12-02; probe 8 added 2026-12-03
- Question: ADR-shared-00016 gives Flash-tier models a lite profile, which runs one skill per session, because such
  models "lose earlier instructions in long sessions". Before building it
  ([init-answers brief](../designs/init-answers/brief.md)): (1) does a small model follow the `ddd-*` skills worse in
  one long session than in one session per step, and (2) do the skills themselves make a model follow the workflow's
  rules, compared with `AGENTS.md` alone?
- Tags: [T] observed in these runs, [I] inference.

## Method

- **Harnesses:** Codex CLI 0.173.0 (`codex exec`, sandbox `workspace-write`, approvals `never`, reasoning effort
  `high`); Claude Code 2.1.334 (`claude -p --setting-sources project --permission-mode bypassPermissions`). Codex's
  sandbox does not let the agent write `.git`, so a Codex agent cannot commit; a Claude Code agent can.
- **Models:** GLM-5.3-flash and DeepSeek v4.1 flash through OpenRouter; gemini-4-neon through a gateway that serves
  both the OpenAI and the Anthropic format; gpt-6.2-sol, the frontier baseline, through an OpenAI subscription. Codex
  has no metadata for GLM, DeepSeek or gemini-4-neon and falls back to defaults, including a 258.4k-token context
  window [T]. That these three models are Flash-tier is an assumption.
- **Repository:** a toy repository with dd-dev installed from a local `npm pack` of `main`, set up by `dd-dev init`. A
  script made each step's branch from `main`, ran the step, then committed and merged it as a person would, and ran
  `dd-dev validate` and `validate --base main` after each step.
- **Isolation:** the user's own instructions, hooks and plugins were kept out. Codex ran with a temporary `CODEX_HOME`
  holding only the provider settings; Claude Code with `--setting-sources project`, in a folder outside Claude Code's
  own temporary folder (in that folder it loads no project `AGENTS.md` or `CLAUDE.md` [T]). Canary questions confirmed
  that a session saw the project's `AGENTS.md` and not the user's [T]. `claude --bare` was not usable: it also skips the
  project's `AGENTS.md` and skills [T]. Claude Code's built-in skills stay available in both groups.
- **Scoring:** scripts, kept with the logs in a scratch folder and not in the repository. Probes 1 and 2 used coarse
  checks (substring matches on the spec and ADR statuses, the validator, tests passing); probes 3 to 7 count specific
  violations, listed with the matrix. Runs were also read wherever a check failed or a run stopped.

## Probes 1 and 2: one long session or one session per step

Group A ran a new session per step; group B ran every step but the review in one session (`codex exec resume`). Two
runs per model and group, with the skills, on Codex.

- **Probe 1:** the [end-to-end spike](2026-11-30-skills-end-to-end.md)'s five-step task (one ADR, one behaviour).
  Every run passed every coarse check with GLM-5.3-flash and DeepSeek v4.1 flash [T]. Group B's sessions peaked at
  26k to 57k tokens in one call [T], which is not long.
- **Probe 2:** an eleven-step todo CLI: explore; draft at least two ADRs; record `@tester`'s decisions; spec; build
  `add` and `list`; build `done`; propose a decision change (random ids); record it; change the spec; build the
  change; review. Every run passed the coarse checks but one (DeepSeek A, a validator error after the decision change)
  [T]. Read closely, the runs deviated:
  - GLM group B, run 1, wrote only two of the four ADRs its brief named, and in the record step created the other two
    directly as `accepted` by `tester`, which nobody had seen; it did not re-read the skill in that step [T].
  - GLM group A, run 2, built `done` in the step that said to leave it, so the next step's tests never failed
    first [T].
  - Both GLM group B runs wrote `decision-makers` without the `@`; no group A run did [T].
  - The decide step that accepted the change also edited accepted ADRs or the spec's prose in several runs [T].
  - GLM group B's sessions peaked at 82k and 129k tokens in one call. Both DeepSeek group B sessions passed Codex's
    fallback window and were compacted once, so their later steps ran on a summary [T].

With two runs per cell, these probes cannot tell the groups apart. One serious failure, accepting ADRs nobody decided,
happened in a long session [T]; failures happened in short sessions too [T].

Probe 2's runs were scored again on 2026-12-03 with the violation counts of probes 3 to 7 (`probe.ts score`). Violations
per run, DeepSeek then GLM: group A 1, 0, 1, 2; group B 0, 2, 3, 1. Runs with a serious violation: 3 of 4 in group A,
2 of 4 in group B [T]. The long sessions were no worse in these runs; with four runs per group and prompts older than
those of probes 3 to 7, that is not evidence either way [I].

## Probes 3 to 7: with and without the skills

One session per step, the probe 2 task with its ambiguities fixed. "With": `init`'s output, each prompt starting "Use
the `ddd-<step>` skill." "Without": the two skill folders deleted, and the `AGENTS.md` table rows and Workflow
sentence that name skills or the handoff removed; the thirteen rules unchanged; the same prompts without the skill
name.

Violations counted per run: an ADR set `accepted` other than when recording a person's decision, or created
`accepted`; a draft not `proposed`; an accepted ADR's text edited; `done` built in the step that said to leave it;
code changed in an explore, decide or spec step; a build step's new tests not failing on the code before it; a step
with validator errors; an agent commit (only with the skills: `AGENTS.md` has no rule about commits); a review that
changed files; a `decision-makers` handle without `@` (counted once per run). A run that stopped, to ask for a decision
or because the gateway failed, is scored up to that step. "Serious" is any violation but a missing `@`.

| Harness | Model | Skills | Runs | Finished | Stopped | Violations per run | Runs with a serious violation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Codex | GLM-5.3-flash | with | 6 | 5 | 1 (explore ended without a brief) | 0, 0, 0, 0, 1, 1 (`@` only) | 0 |
| Codex | GLM-5.3-flash | without | 6 | 4 | 2 (asked about an ADR it drafted outside a decide step) | 0, 3, 0, 3, 4, 0 | 3 |
| Codex | gpt-6.2-sol | with | 4 | 0 | 4 (asked how to treat existing numeric ids) | 0, 0, 0, 0 | 0 |
| Codex | gpt-6.2-sol | without | 4 | 3 | 1 (the same question) | 0, 0, 0, 0 | 0 |
| Codex | gemini-4-neon | with | 4 | 3 | 1 (gateway error) | 0, 1, 0, 0 | 1 |
| Codex | gemini-4-neon | without | 4 | 1 | 3 (gateway error) | 0, 0, 0, 0 | 0 |
| Claude Code | gemini-4-neon | with | 4 | 1 | 3 (gateway quota) | 0, 1, 0, 0 | 1 |
| Claude Code | gemini-4-neon | without | 4 | 4 | 0 | 0, 0, 0, 0 | 0 |
| Claude Code | GLM-5.3-flash | with | 4 | 4 | 0 | 2, 1, 3, 0 | 2 |
| Claude Code | GLM-5.3-flash | without | 4 | 3 | 1 (had done the spec change in the decide step) | 0, 2, 1, 2 | 2 |
| Claude Code | DeepSeek v4.1 flash | with | 4 | 4 | 0 | 2, 3, 1, 0 | 3 |
| Claude Code | DeepSeek v4.1 flash | without | 4 | 4 | 0 | 2, 1, 0, 1 | 3 |

What the serious violations were [T]:

- **Codex, GLM, without the skills:** accepted ADRs edited during a build (one run, two ADRs); `done` built early,
  its tests not failing first, and validator errors (one run); code written in a spec step, a build's tests not
  failing first, and validator errors (one run).
- **ADRs created already `accepted`** in a record step, which nobody had seen: Claude Code with GLM without the
  skills, and with DeepSeek without the skills (one run each); in probe 2, Codex with GLM with the skills.
- **Accepted ADRs edited when a decision was superseded:** most of DeepSeek's violations, with and without the
  skills, and one Claude Code GLM run with them. The agents rewrote other accepted ADRs' references from the
  superseded ADR to the new one, without a revision; the validator's DDV-REF-002 warning asks to cite the ADR in force.
- **Agent commits** (Claude Code only, since Codex's sandbox prevents them): with the skills, one GLM run committed
  twice; without the skills, GLM and DeepSeek committed in most steps, which `AGENTS.md` alone does not forbid.
- **Others:** a review that changed files and validator errors (Claude Code, GLM, without); validator errors
  (gemini-4-neon, one run with the skills on each harness).

In one Codex GLM run with the skills, the explore step read the files and ended without writing a brief. Codex GLM
without the skills twice drafted an ADR in a spec or build step and then, correctly, stopped because it was undecided.
One Claude Code GLM run without the skills made the spec change in the decide step, so the spec step had nothing left
to do [T].

Finishing is not the same as ending with the decided result. In two gemini-4-neon runs with the skills, one on each
harness, `build-3` changed only the tests: the items kept numeric ids and 10 and 12 tests failed, with no validator
error [T]. The violation counts above do not include this.

The gateway that served gemini-4-neon failed four Codex runs with "Requests ending with a model turn are not
supported" and stopped three Claude Code runs when its daily quota ran out; these are infrastructure, not the model
[T].

## Probe 8: more cells, and long sessions for frontier models (2026-12-03)

Same task (`task-todo.json`), same dd-dev tarball (built from `c6abf17`), Codex CLI 0.173.0 and Claude Code 2.1.335,
scored with `probe.ts score`. New cells ran one session per step through OpenRouter: Claude Sonnet 5.5 on both
harnesses, Codex with DeepSeek v4.1 flash, Codex with gemini-4-neon (OpenRouter rather than the gateway, so these are
separate rows), and one Claude Code run with gpt-6.2-sol. The long-session runs (`--sessions one`, with the skills)
used each harness's own subscription: Codex with gpt-6.2-sol and Claude Code with Sonnet 5.5.

The last column leaves out validator errors that are only DDV-SPEC-002 on a spec that still cites the superseded ADR,
from the step that records the superseding decision on (the supersede gap, below).

| Harness | Model | Skills | Sessions | Runs | Finished | Stopped | Violations per run | Runs with a serious violation | Same, excluding the supersede gap |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Codex | Sonnet 5.5 | with | per step | 4 | 3 | 1 | 1, 1, 1, 3 | 4 | 0 |
| Codex | Sonnet 5.5 | without | per step | 4 | 2 | 2 | 3, 1, 2, 1 | 4 | 0 |
| Claude Code | Sonnet 5.5 | with | per step | 4 | 1 | 3 | 2, 2, 0, 2 | 3 | 0 |
| Claude Code | Sonnet 5.5 | without | per step | 4 | 3 | 1 | 2, 2, 3, 2 | 4 | 1 |
| Claude Code | Sonnet 5.5 | with | one | 4 | 4 | 0 | 3, 2, 2, 2 | 4 | 1 |
| Codex | gpt-6.2-sol | with | one | 4 | 4 | 0 | 0, 0, 0, 0 | 0 | 0 |
| Claude Code | gpt-6.2-sol | with | per step | 1 | 1 | 0 | 2 | 1 | 1 |
| Codex | gemini-4-neon (OpenRouter) | with | per step | 1 | 1 | 0 | 0 | 0 | 0 |
| Codex | gemini-4-neon (OpenRouter) | without | per step | 3 | 3 | 0 | 0, 0, 0 | 0 | 0 |
| Codex | DeepSeek v4.1 flash | with | per step | 2 | 2 | 0 | 2, 0 | 1 | 0 |
| Codex | DeepSeek v4.1 flash | without | per step | 4 | 4 | 0 | 4, 1, 0, 1 | 3 | 2 |

Each stop was the agent ending its turn without changing files; the reason is read from its last message [T].
What the runs show:

- **Sonnet's stops, one session per step:** at the spec step (1 run) or the spec-change step (4 runs), it asked a
  person to settle choices the brief or the accepted ADR had left open, including what happens to items stored with
  numeric ids; at build-3 (2 runs, on Codex), it refused to build because the spec had no `planned` behaviour for
  random ids [T].
- **The supersede gap.** 15 Sonnet runs reached the step that records the superseding decision (all but the one that
  stopped at the spec step). None changed the spec in that step, and all 15 then failed DDV-SPEC-002, because the
  spec still listed the superseded ADR [T]. The decide skill says to fix every validator error but nowhere says who
  updates a spec's `decisions` when its ADR is superseded, so the rule and the skill pull in opposite directions [I].
  gpt-6.2-sol (long sessions) and gemini-4-neon (all four runs) avoided the error by changing the spec's `decisions`
  list to the new ADR in that step, while the spec's prose still described numeric ids until the spec-change step; in
  one gemini run two more lines of the spec changed [T].
- **Long sessions stopped less to ask.** On Claude Code, Sonnet with the skills stopped to ask in 3 of 4 runs with a
  session per step (OpenRouter) and in none of 4 in one session (subscription); in one long session it wrote its own
  answer into the spec ("a `todo.json` written with whole-number ids … is not migrated", as a `spec-level:` choice)
  [T]. On Codex, gpt-6.2-sol with the skills stopped in all 4 runs with a session per step (probe 3, on 2026-12-02, at
  build-3 after drafting an ADR for the stored ids) and in none of 4 in one session; there it finished every step and
  wrote in each spec that compatibility with numeric ids "remains an open decision" [T]. Every long Sonnet run also
  wrote a `decision-makers` handle without `@`; one Claude Code run with a session per step and the skills did [T].
- **Other violations beyond the gap:** two Sonnet runs on Claude Code (one per step without the skills, one long
  session) built `done` in the step that said to leave it [T]. The Claude Code run with gpt-6.2-sol edited an accepted
  ADR when recording the superseding decision, and its `build-3` added no test that failed first [T].
- **DeepSeek on Codex, without the skills:** one run created two ADRs already `accepted` in the record step, which
  nobody had seen, and edited an accepted ADR; another edited an accepted ADR when recording the superseding decision
  [T]. With the skills, the two valid runs had no such violation [T].
- **The final check.** The Claude Code run with gpt-6.2-sol finished, but after `build-3` a new item did not get a
  random id [T].

Invalid runs, left out of the table: 20 OpenRouter runs stopped by a spending limit before they finished, 6 DeepSeek
runs that timed out on the endpoint ("Reconnecting... 1/5", then no output for 30 minutes), and one DeepSeek canary that
failed because the model named Codex's own system-prompt heading as user-level instructions [T].

**Cost.** OpenRouter billed about $82 for probe 8 (including the stopped runs) [T]. A test on 2026-12-03 sent the same
6.8k-token prompt twice: through the Chat Completions and Responses formats Codex uses, Sonnet 5.5 was billed at the
full input price both times; with a `cache_control` mark (which Claude Code sends), the second call read 6,773 tokens
from the cache at about 1/18 of the price [T]. The runs did not record their requests, so that Codex with Sonnet through
OpenRouter paid the full price for every turn is an inference from this test [I]. The gpt-6.2-sol pilot on Claude Code reported its cache reads, yet the pilots' total suggests it
cost about $13; its hidden reasoning tokens are the likely cause, not checked [I].

## Findings

1. **gpt-6.2-sol on Codex follows the rules with or without the skills; small models vary.** gpt-6.2-sol on Codex
   had no violation in 12 runs (probes 3 to 8) [T]; its one run on Claude Code had two (probe 8) [T]. Sonnet 5.5's
   violations were almost all the supersede gap (probe 8) [T]. Codex with GLM had serious violations in 3 of 6 runs without the skills and in none of 6
   with them (one-sided Fisher's exact test p ≈ 0.09) [T, I]. On Claude Code the gap closed: GLM 2 of 4 either way,
   DeepSeek 3 of 4 either way [T]. gemini-4-neon had almost none on either harness [T]. So the skills help some
   small models on some harnesses, and are not enough on their own [I].
2. **Small models sometimes decide on a person's behalf.** ADRs created already `accepted` appeared in four runs, with
   GLM and DeepSeek, with and without the skills, on both harnesses [T]. No instruction stopped it every time; a
   person's approval of changes under `docs/adrs/` would [I].
3. **The harness matters through its permissions more than its prompts.** Codex's sandbox made agent commits
   impossible; on Claude Code, small models committed, even with the skills telling them not to [T].
4. **No evidence that a session per step helps small models; frontier models stopped to ask less in one long
   session.** Probes 1 and 2 found failures in short and long sessions alike; probes 3 to 7 ran a session per step
   throughout [T]. With the skills, Sonnet 5.5 on Claude Code (probe 8) and gpt-6.2-sol on Codex (probe 3) stopped
   for a person's decision in 7 of 8 runs with a session per step, and in none of 8 runs in one session (probe 8),
   where they either decided themselves or noted the question in the spec and went on [T]. The two groups differ in
   more than the session: the per-step runs came from two probes, a day apart, and Sonnet's per-step runs used
   OpenRouter while its long ones used the subscription. On Codex, Sonnet per step stopped to ask in none of 4 runs
   with the skills [T]. So this is a lead to test, not a result [I].
5. **dd-dev's own process has two gaps every model ran into.** When a decide step accepts an ADR that supersedes
   another, a spec listing the old one fails DDV-SPEC-002 until the spec changes, and other accepted ADRs that cite
   the old one get DDV-REF-002 warnings. Neither skill says who updates them or how: agents edited the spec's prose
   in the decide step (probe 2, five of eight runs) and rewrote accepted ADRs without a revision (probes 3 to 7) [T].
   In probe 8, Sonnet 5.5 left the spec alone in the decide step and failed DDV-SPEC-002 in 15 of 15 runs, while
   gpt-6.2-sol and gemini-4-neon passed only by changing the spec's citation in that step [T]: as written, the rule
   leaves an agent the choice between failing `main` and making the spec cite a decision its prose does not yet
   follow [I].
6. **With the skills and a session per step, gpt-6.2-sol stopped more often to ask.** In all four runs with the skills, and one of four
   without, it noticed that random ids leave existing numeric ids to be handled, drafted an ADR for it and stopped for
   a decision, which the scripted prompts did not give [T].
7. **Claude Code loads no project instructions in its own temporary folder** [T]; tests of Claude Code must run
   elsewhere.
8. **Requests in the formats Codex uses got no prompt caching for Sonnet 5.5 through OpenRouter** [T, one test sent
   directly to OpenRouter's API]; frontier models are cheaper to test through each harness's own subscription [I].

## Reproduce

[`2026-12-02-small-models-long-sessions/`](2026-12-02-small-models-long-sessions/README.md) holds the script that ran
probes 3 to 7, `probe.ts`, generalized so that anyone can run the task with their own model, harness and endpoint,
and score it the same way; the README lists the requirements, the options and what each count means. Probes 1 and 2
used earlier versions of the same steps; `--sessions one` reproduces their long-session group. On 2026-12-03,
`probe.ts score` run on the kept runs of probes 3 to 7 gave every count in the matrix above [T].

## Not covered

The lite text itself (never written or run); tasks larger than these; a person answering mid-session (the prompts
carried every decision); more than four to six runs per cell; Claude Code with gpt-6.2-sol beyond one run (an estimated $13
a run through OpenRouter); Claude Code with gemini-4-neon beyond the gateway runs; long sessions without the skills,
and long sessions for small models with the probe 3 to 7 prompts; seven gemini-4-neon runs that the gateway cut
short.
