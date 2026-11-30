# Spike: GitHub review, merge and check behaviour for the review flow

- Date: 2026-11-28
- Method: official GitHub documentation and changelog only; no repository, PR or setting was created or changed.
- Tags: [V] official doc, [S] secondary, [I] inference.
- Related decisions: ADR-shared-00004 (accepted = status on base branch), ADR-shared-00009 (validator from the base branch),
  ADR-shared-00012 (AI review, human approves), ADR-shared-00013 (verdict bound to blob IDs), ADR-shared-00014 (optional people rules).

## Results

1. **Code-owner review applies only to PRs that touch owned files.** "Any pull request that affects code with a
   code owner must be approved by that code owner" [V]. Required approvals can be 0 while code-owner review is on
   (rulesets `required_approving_review_count` minimum 0; classic "0 to not require reviewers") [V]. Without a `*`
   line, unmatched files have no owner [I]. CODEOWNERS is read from the PR's base branch [V].
2. **Rulesets and classic protection** can be combined; rulesets add bypass lists and visibility [V]. Both are
   available on public repos on Free, and on private repos only on Pro, Team or Enterprise Cloud: **a free
   personal private repository has neither** [V]. Path-based required reviewers are not available on user-owned
   repos [V].
3. **Merge queue is organization-only**: public org repos, or private org repos on Enterprise Cloud; personal
   repos are not eligible [V]. Workflows must also trigger on `merge_group`; `GITHUB_SHA` is the group commit,
   which contains the latest base plus PRs ahead in the queue [V]. A job can compare blob IDs with
   `git rev-parse <sha>:docs/adrs/X.md`; compare against the group head tree, not `base_sha` [I].
4. **"Require branches to be up to date before merging"** guarantees the PR head contains the base tip [V]; it
   is an acceptable substitute for the merge queue for the blob-ID check, at the cost of serialized merges and an
   Update click [I].
5. **Self-approval is impossible**: "Pull request authors cannot approve their own pull requests" [V]. Owners
   and admins can merge without an approving review unless "Do not allow bypassing" is set [V]. Bypass actors on
   classic protection need an organization; ruleset bypass can include repository admins, "Always" or "For pull
   requests only" [V].
6. **Auto-merge** needs the repo setting and write permission; it merges after required reviews and checks
   pass; a workflow can enable it with `gh pr merge --auto` [V]. It never uses bypass, so in a single-owner repo
   with approvals ≥ 1 it never fires [I].
7. **Posting results:** check runs need `checks: write` (summary up to 65,535 chars, 50 annotations per request)
   [V]. Job summaries cannot be required checks [V]. Anyone with write access can set a status check; a ruleset can
   pin the source app, which does not help when every poster is GitHub Actions [V/I]. **Artifacts, check runs and
   statuses expire** under the Actions retention policy (default 90 days; checks and statuses since 2026-10-01) [V].
8. **Fork PRs** get no secrets on `pull_request` [V]. `pull_request_target` gets secrets and runs the
   default-branch workflow, but is **blocked by default in public repos from 2026-12-02** unless an Actions event
   policy allows it [V]; `actions/checkout` refuses fork refs there since 2026-07-20 [V]. `workflow_run` has
   secrets and runs the default-branch workflow; its verdict must be posted to the PR head SHA through the Checks
   API [V].
9. **Validator from the base branch:** `pull_request` runs the workflow file from the PR merge commit, so a
   write-access author can rewrite the validator and keep the check name [V]. `merge_group` also runs workflow
   files from the group commit [I]. Only `pull_request_target` and `workflow_run` run the default-branch workflow
   [V]. "Require workflows to pass" exists only for org or enterprise rulesets [V].

Sources: docs.github.com pages on protected branches, rulesets (about, available rules, creating), code owners,
merge queue, events that trigger workflows (`merge_group`), approving PRs with required reviews, auto-merge,
Dependabot automation, `GITHUB_TOKEN`, Checks and Statuses REST APIs, workflow commands, Actions settings,
securely using `pull_request_target`; github.blog changelog 2025-11-07, 2026-06-18, 2026-07-17, 2026-11-02.

## Findings that change the design

1. **Baseline is "branch up to date", not merge queue** (ADR-shared-00013). Merge queue is optional for organization
   repos. The blob-ID check is its own cheap required check, separate from the AI job, so updating a branch does
   not re-run the model.
2. **Default people settings** (ADR-shared-00014): required approvals 0, code-owner review on, CODEOWNERS covering only
   `docs/adrs/`, `docs/specs/` and gate paths. Code PRs then need a human only when the team raises approvals
   to 1 or more. Single owner: repository admin on the ruleset bypass list "for pull requests only"; document that
   auto-merge cannot fire with approvals ≥ 1 in that setup.
3. **"Accepted" via code-owner review does not work for a sole owner** authoring their own ADR PR (ADR-shared-00004):
   the author cannot approve. Single-owner repos accept through bypass, and the docs must say so.
4. **Running the validator from the base branch is harder than ADR-shared-00009 assumed.** A `pull_request` job runs
   the PR's own workflow file. Options: `workflow_run` (runs the default-branch workflow, posts a check run to
   the PR head, reads the PR as data); `pull_request_target` (needs an explicit event policy from 2026-12-02 and
   carries the "pwn request" risk); or a CODEOWNERS entry on `.github/workflows/` and the tool path, which is
   partial. Recommended for phase 1: `workflow_run` plus CODEOWNERS on workflow and tool paths. This refines how
   ADR-shared-00009 is implemented; the decision stands.
5. **The verdict record cannot live only in GitHub checks or artifacts** (ADR-shared-00013), because they expire after
   90 days by default. A durable copy is needed (for example a verdict file committed after merge by a bot, or
   storage outside GitHub). Undecided; needs its own decision.
6. **Free personal private repositories have no branch protection at all.** The toolkit still works there as
   advice plus CI results, with no enforcement; the docs must say so.
7. **Admin bypass skips every gate.** Bypass merges should be listed after the fact (a later `status` feature).

## Needs a live test

1. Rulesets with approvals 0 plus code-owner review: does a PR touching only unowned files merge with no approval?
2. Can a ruleset on a personal repo list "Repository admin" as a bypass actor?
3. Can a personal repo set an Actions event policy that allows `pull_request_target`?
4. Can a PR-modified workflow with `checks: write` create or overwrite a same-named required check run?
5. Is a sole code owner who authors the PR blocked, and does "for pull requests only" bypass unblock them?
6. What happens in strict up-to-date mode when the base changes while the AI job runs?
