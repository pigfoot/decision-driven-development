# Spike: small models, long sessions and skills

- Date: 2026-12-02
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

The gateway that served gemini-4-neon failed four Codex runs with "Requests ending with a model turn are not
supported" and stopped three Claude Code runs when its daily quota ran out; these are infrastructure, not the model
[T].

## Findings

1. **A frontier model follows the rules with or without the skills; small models vary.** gpt-6.2-sol had no
   violation in 8 runs [T]. Codex with GLM had serious violations in 3 of 6 runs without the skills and in none of 6
   with them (one-sided Fisher's exact test p ≈ 0.09) [T, I]. On Claude Code the gap closed: GLM 2 of 4 either way,
   DeepSeek 3 of 4 either way [T]. gemini-4-neon had almost none on either harness [T]. So the skills help some
   small models on some harnesses, and are not enough on their own [I].
2. **Small models sometimes decide on a person's behalf.** ADRs created already `accepted` appeared in three runs, with
   GLM and DeepSeek, with and without the skills, on both harnesses [T]. No instruction stopped it every time; a
   person's approval of changes under `docs/adrs/` would [I].
3. **The harness matters through its permissions more than its prompts.** Codex's sandbox made agent commits
   impossible; on Claude Code, small models committed, even with the skills telling them not to [T].
4. **No evidence that a session per step helps.** Probes 1 and 2 found failures in short and long sessions alike;
   probes 3 to 7 ran a session per step throughout [T]. The lite profile's mechanism is not supported by these runs,
   and they do not rule it out [I].
5. **dd-dev's own process has two gaps every model ran into.** When a decide step accepts an ADR that supersedes
   another, a spec listing the old one fails DDV-SPEC-002 until the spec changes, and other accepted ADRs that cite
   the old one get DDV-REF-002 warnings. Neither skill says who updates them or how: agents edited the spec's prose
   in the decide step (probe 2, five of eight runs) and rewrote accepted ADRs without a revision (probes 3 to 7) [T].
6. **With the skills, gpt-6.2-sol stopped more often to ask.** In all four runs with the skills, and one of four
   without, it noticed that random ids leave existing numeric ids to be handled, drafted an ADR for it and stopped for
   a decision, which the scripted prompts did not give [T].
7. **Claude Code loads no project instructions in its own temporary folder** [T]; tests of Claude Code must run
   elsewhere.

## Reproduce

[`2026-12-02-small-models-long-sessions/`](2026-12-02-small-models-long-sessions/README.md) holds the script that ran
probes 3 to 7, `probe.ts`, generalized so that anyone can run the task with their own model, harness and endpoint,
and score it the same way; the README lists the requirements, the options and what each count means. Probes 1 and 2
used earlier versions of the same steps; `--sessions one` reproduces their long-session group.

## Not covered

The lite text itself (never written or run); tasks larger than these; a person answering mid-session (the prompts
carried every decision); more than four to six runs per cell; Codex with DeepSeek, and Claude Code with gpt-6.2-sol
or an Anthropic model, in probes 3 to 7; seven gemini-4-neon runs that the gateway cut short.
