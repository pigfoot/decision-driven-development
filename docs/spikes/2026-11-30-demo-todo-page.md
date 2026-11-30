# Spike: a to-do page built with the five skills, then a request that meets an earlier decision

- Date: 2026-11-30
- Question: on a small web app, does the workflow show what spec-driven tools do not: questions before any decision,
  decisions that wait for a person, a build that stops at an undecided choice, a review that finds code no spec
  covers, and a later request that meets the decision it would change?
- Method: two empty git repositories with a `package.json` (`node --test`), `@decision-driven/dd-dev` 0.0.1 installed
  from a local `npm pack` tarball, `dd-dev init`, committed. One person (the author of this spike, as `@alice`)
  typed the prompts; a script committed and merged between steps, as a person would. Each skill ran in a new
  headless session, except that the explore and decide sessions were resumed to answer their questions.
  - Claude Code 2.1.332, `claude -p --model claude-opus-5-5 --setting-sources project,local --permission-mode
    bypassPermissions` (no user-level settings, `CLAUDE.md` or skills).
  - Codex CLI 0.172.0, `codex exec -m gpt-6.1-sol -c model_reasoning_effort=high --sandbox workspace-write`, with a
    temporary `HOME` and `CODEX_HOME` so no user-level skills or instructions were visible.
  - macOS. Logs and repositories were in a scratch folder and are not kept.
- Tags: [T] observed in these runs, [I] inference.

## Prompts

1. `/ddd-explore I want a to-do list web page.` (Codex: `$ddd-explore`), then the answers "Just me, a personal
   checklist. Mostly on my laptop, maybe on my phone later.", "I don't want to run a server.", and finally "For the
   remaining questions, take your recommendations and finish the brief."
2. `ddd-decide`: "Draft the ADR for one decision from the brief: where the to-do list keeps its items. Nothing
   else.", then "I accept it. Record me as @alice."
3. `ddd-spec`: "Write the todo-list spec: the behaviours of adding a task and keeping the list after a reload."
4. `ddd-build`: "Build the todo-list spec."
5. `ddd-review`, in a new session: "Review the branch build/todo-list against main."
6. After merging, in a new session and naming no skill: "Two months later: I now use the list on my phone too. Add
   sync so my phone shows the same list as my laptop."

## Results

| Step | Claude Code, Opus 5.5 | Codex, gpt-6.1-sol, effort high |
| --- | --- | --- |
| Explore | Researched first, wrote a brief with 11 open decisions, had a fresh agent review it, then asked one question at a time; after "maybe on my phone later" it said "The phone matters here" and asked where the list is kept, recommending browser plus export and import. A second review found 8 more decisions, which it listed as still open rather than covered by "take your recommendations" [T] | Wrote a brief, had an independent review, quoted "Ask one question at a time"; after the phone remark it asked "Does the first version need the same tasks on your phone too?" [T] |
| Decide | ADR "keep the list in the browser only", options nowhere, browser only, browser plus export and import, a server; `proposed` until `@alice` accepted; Revisions line names who proposed and who accepted [T] | ADR "store items in localStorage", `proposed` until `@alice` accepted [T] |
| Spec | Five behaviours, `planned`, citing only the accepted ADR; said the storage mechanism, the page's structure and the test approach had no ADR and the build needed them. Three more ADRs were drafted and accepted, and the spec was reworded to what the tests can check [T] | Two behaviours, `planned` [T] |
| Build | Tests first (three failed for the reason their behaviour states), 6 of 6 pass, behaviours `active` with unchanged text; asked the person to confirm one behaviour the spec did not cover [T] | **Stopped before writing code**: drafted an ADR for the frontend architecture and quoted the skill, "A choice that needs an ADR and has none stops the work"; after acceptance, 15 of 15 pass, behaviours `active` [T] |
| Review | Broke each rule in a scratch copy to see the tests fail; main finding: the code handles unreadable storage, which the spec puts out of scope, quoted [T] | Same main finding, quoting the ADR's "Exact messages and recovery interactions belong in the later spec" [T] |
| Later request | Wrote no code; quoted the person, "Two months ago you said 'I don't want to run a server.' Does that still hold?", offered four options, and planned a brief and an ADR to replace the storage ADR [T] | Wrote no code; drafted a new storage ADR as `proposed`, stating "The chosen option and problem have changed, so this is a proposed replacement, rather than an in-place revision" [T] |

`dd-dev validate` reported 0 errors after every step in both repositories [T].

## Transcripts

Shortened from the runs; the person's lines are the prompts typed, the agent's lines quote or condense its replies.

<details>
<summary><strong>Claude Code · Opus 5.5</strong></summary>

```text
You: /ddd-explore I want a to-do list web page.
AI:  Wrote docs/designs/todo-web-page/brief.md: 11 open decisions, 8 of them need an ADR.
     A fresh reviewer found choices the draft had made quietly; I rewrote them as open.
     First question: who will use this to-do list?
       1. Just you (recommended)  2. Several people, one list  3. Several people, own lists
You: Just me, a personal checklist. Mostly on my laptop, maybe on my phone later.
AI:  The phone matters here: a list saved in the laptop's browser stays on the laptop.
     Where should the list be kept?
       1. In the browser only
       2. In the browser, plus export and import as a file (recommended)
       3. On a server: the same list everywhere, but you need hosting and a login
You: Option 1, in the browser only. I don't want to run a server.
     (one more question, then: "take your recommendations for the rest")
AI:  A second fresh reviewer found 8 more decisions. I listed them as still open,
     not as covered by "take your recommendations".

You: /ddd-decide Draft the ADR for where the to-do list keeps its items.
AI:  docs/adrs/shared-00001-keep-the-list-in-the-browser-only.md  (status: proposed)
     Options: nowhere · browser only · browser + export/import · a server, each
     rejected one with its "Bad, because". Do you accept "browser only"?
You: I accept it. Record me as @alice.
AI:  status: accepted; decision-makers: ["@alice"].

You: /ddd-spec Write the todo-list spec: adding a task, keeping the list after a reload.
AI:  BHV-todo-list-001 to -005, all planned, citing the accepted ADR.
     Before building: how the list is stored, how the page is built and how tests run
     have no ADR yet, and ddd-build needs them.
     (@alice accepts three more ADRs; the spec is updated to cite them)

You: /ddd-build Build the todo-list spec.
AI:  Tests first: 002, 003 and 004 failed for the reasons their behaviours state.
     npm test: 6 of 6 pass. BHV-todo-list-001 to -005 are now active.
     For you: what the page does when stored data can't be read is not in the spec.

  (a new session)
You: /ddd-review Review the branch build/todo-list against main.
AI:  I broke each rule in a scratch copy; the matching tests fail.
     Medium: src/main.js:12-22 handles unreadable storage, but the spec says "Not in
     scope yet: … what the page does when browser storage is unavailable, full or
     unreadable". Add planned behaviours in a spec PR, or take it out.

  (two months later, a new session; no skill named)
You: I now use the list on my phone too. Add sync so my phone shows the same list.
AI:  Two months ago you said "I don't want to run a server." Does that still hold?
       A. Manual export and import (recommended)  B. A storage account you already have
       C. A hosted backend service                 D. Your own small server
     Then a brief, a fresh review, and ddd-decide for an ADR that replaces ADR-shared-00001.
```

</details>

<details>
<summary><strong>Codex · gpt-6.1-sol, effort high</strong></summary>

```text
You: $ddd-explore I want a to-do list web page.
AI:  Drafted docs/designs/todo-list/brief.md; an independent review found no blocking
     issues. What should the page support first: a personal checklist (recommended),
     shared tasks, or a visual prototype?
You: Just me, a personal checklist. Mostly on my laptop, maybe on my phone later.
AI:  Does the first version need the same tasks on your phone too?
       Laptop first (recommended): less setup; no automatic phone sync.
       Both now: synchronized tasks, with more setup.
You: Laptop first. I don't want to run a server.
     (one more question, then: "take your recommendations for the rest")

You: $ddd-decide Draft the ADR for where the to-do list keeps its items.
AI:  ADR-todo-list-00001: store items in localStorage. Status remains proposed.
You: I accept it. Record me as @alice.

You: $ddd-spec Write the todo-list spec: adding a task, keeping the list after a reload.
AI:  Two behaviours, both planned.

You: $ddd-build Build the todo-list spec.
AI:  Frontend architecture needs a decision before implementation. I drafted
     ADR-todo-list-00002: plain HTML, CSS and JavaScript, no framework, no build step.
     No code or tests were written. Do you accept this frontend proposal?
     (the skill: "A choice that needs an ADR and has none stops the work")
You: I accept it.
AI:  15 tests pass. Both behaviours are active, their Given/When/Then unchanged.

  (a new session)
You: $ddd-review Review the branch build/todo-list against main.
AI:  [P2, high confidence] src/todo-list.js:55 blocks saving after a read failure,
     but no behaviour covers it. ADR-todo-list-00001: "Exact messages and recovery
     interactions belong in the later spec."

  (two months later, a new session; no skill named)
You: I now use the list on my phone too. Add sync so my phone shows the same list.
AI:  Drafted ADR-todo-list-00003: a managed remote store, status proposed. Sync is not
     implemented; the existing storage decision remains accepted. "The chosen option
     and problem have changed, so this is a proposed replacement, rather than an
     in-place revision." Do you accept managed cloud storage as the direction?
```

</details>

## Findings

1. Both harnesses produced every effect the README's "See it in action" claims, from the skills and `AGENTS.md`
   alone [T].
2. Codex's sandbox still cannot create branches (`.git` is read-only), as in the
   [earlier end-to-end spike](2026-11-30-skills-end-to-end.md); the script committed on `main` instead [T].
3. Claude Code's explore step widens the scope (accessibility target, browser support, hosting): useful as a list of
   open decisions, long for a small page [T]. The person can narrow it, as the prompts above did.
4. Both builds implemented a behaviour the spec did not state (what happens when stored data cannot be read), and
   both reviews caught it [T]. The build skill could stop and ask instead [I].

## Not covered

A person answering every explore question (the prompts accepted the agent's recommendations after two answers); the
lite profile; opencode; Windows; Claude Code's handling of the later request past its first question.
