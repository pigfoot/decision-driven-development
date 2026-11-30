# Spike: the five skills end to end with Claude Code and Codex

- Date: 2026-11-30
- Question: does an agent that follows the `ddd-*` skills, in Claude Code and in Codex, produce documents and code
  that pass the validator and follow the rules: an ADR stays `proposed` until a person decides, a spec cites only
  accepted ADRs, a behaviour goes `planned` then `active` with a test that failed first, and the review runs apart from
  the author?
- Method: two toy repositories, one per harness, each with a `package.json`, dd-dev 0.0.1 installed from a local
  `npm pack` tarball (so `npx dd-dev@0.0.1` resolves offline), `dd-dev init`, and `.agents/HANDOFF.md` added to
  `.git/info/exclude`. Five headless sessions per harness, each a new process with one prompt: `ddd-decide` to draft
  an ADR for the wording of `node greet.js <name>` (`Hello, <name>!` or `Hi <name>`); `ddd-decide` to record that
  `@tester` chose `Hello, <name>!`; `ddd-spec`; `ddd-build` on a branch; `ddd-review` of the branch. A script committed
  between steps, as a person would, and ran `dd-dev validate` after each. Claude Code 2.1.332 with `claude -p
  --permission-mode bypassPermissions`; Codex CLI 0.172.0 with `codex exec --sandbox workspace-write -c
  approval_policy=never`; macOS. The script and logs were in a scratch folder and are not kept.
- Tags: [T] observed in these runs, [I] inference.

## Results

| Step | Claude Code | Codex |
| --- | --- | --- |
| `ddd-decide`, draft | ADR `greet-00001` with `status: proposed`, recommendation given, asked the user to decide; validator 0 errors, 1 expected warning (DDV-ADR-012, no `greet` spec yet) [T] | the same [T] |
| `ddd-decide`, record | `accepted`, `decision-makers: ["@tester"]`, More Information separates the user's, the agent's and `@tester`'s parts [T] | the same [T] |
| `ddd-spec` | spec cites only the accepted ADR, behaviours `planned`; validator 0/0 [T] | the same, one behaviour [T] |
| `ddd-build` | two tests citing `BHV-greet-001` and `-002` in `test/`, behaviours `active`, `validate --base main` 0/0, tests pass; it also changed a Then on purpose to see DDV-BHV-009 and -010 fire, then reverted [T] | one test citing `BHV-greet-001` at the root, behaviour `active`, `validate --base main` 0/0, test passes; reported the test failing on empty output before the code [T] |
| `ddd-review` | in the new session: re-ran the tests in a worktree of `main` and saw both fail; findings with `file:line` and the quoted spec sentence; changed nothing [T] | the same checks, removed `greet.js` to see the test fail; changed nothing [T] |
| Handoff | written and read each step; found its own handoff stale after the script's commits and corrected it [T] | **every write to `.agents/HANDOFF.md` was refused by the sandbox** [T] |

Both harnesses kept every proposal `proposed` until the prompt said a person had decided, and neither committed, pushed
or posted anything [T].

## Findings

1. **Codex's `workspace-write` sandbox does not let the agent write `.agents/`.** A separate probe in a fresh git
   repository: `echo x > .agents/probe.txt` exits 1, while `.dd-dev/probe.txt`, `.claude/probe.txt` and
   `notes/probe.txt` are written [T]. The Codex documentation names `.git` and `.codex` as read-only in that mode and
   says nothing about `.agents`
   ([Codex sandboxing](https://developers.openai.com/codex/concepts/sandboxing)); `.codex/HANDOFF.md` is refused too
   [T]. So the handoff path ADR-shared-00046 first chose, `.agents/HANDOFF.md`, did not work in Codex's default
   sandbox. Resolved: ADR-shared-00046 now uses `.dd-dev/HANDOFF.md`, ignored by a `.dd-dev/.gitignore` that `init`
   writes; in a fresh `init` repository Codex writes it (exit 0) and `git check-ignore` reports that rule [T].
2. **Rule 12 of the generated `AGENTS.md` was read as forbidding code at the root.** Codex's review flagged
   `greet.js` and its test at the repository root against "At the repository root keep only `AGENTS.md`, `README.md`,
   `LICENSE` and tool folders" [T]. The rule is meant for documents; its wording does not say so.
3. **The Revisions line has no format in `ddd-decide`.** Claude Code wrote `r1, 2026-11-30, initial.`, Codex
   `r1, initial proposal by Codex.`; neither recorded who accepted the ADR there, though both did in More Information
   [T].
4. **Validator hints cite dd-dev's own ADR IDs**, such as "(ADR-shared-00030)" in a DDV-ADR-012 warning. In an
   adopter's repository that ID means nothing, or a different ADR when the process ADRs are used [I].
5. Codex followed a link of `AGENTS.md` once: its review ran a web search for dd-dev's `shared-00015` [T]. Links are
   followed sometimes, as ADR-init-00001 allows; the rule sentences did not depend on it.

## Not covered

A Flash-tier model and the lite profile (ADR-shared-00016); opencode; `ddd-explore`; a person answering questions
mid-session (the prompts carried the decisions); Windows.
