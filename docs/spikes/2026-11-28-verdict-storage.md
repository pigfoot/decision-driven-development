# Spike: where the review verdict record lives

- Date: 2026-11-28
- Method: official GitHub and git documentation, source files of public tools; nothing created or pushed.
- Tags: [V] official doc or source file, [S] secondary, [I] inference.
- Related decisions: ADR-shared-00013 (verdict bound to blob IDs), ADR-shared-00014 (optional people rules).
- Why it matters for every adopter: each repository's own review job writes the record, and GitHub check runs,
  statuses and Actions artifacts expire under the retention policy (default 90 days, at most 90 for public
  repos; checks and statuses included since 2026-10-01) [V].

## Requirements

R1 durable for years; R2 not editable by the PR author (R2f fork authors, R2w authors with write access);
R3 linked to the PR head SHA and the merge commit; R4 works on free personal and organization repos, public and
private, with no extra infrastructure; R5 writable from a default-branch `workflow_run` job, fork PRs included;
R6 readable with `git` or `gh`; R7 no noisy or conflict-prone history; R8 low cost.

## Comparison

Y meets, P partly or with conditions, N does not.

| Candidate | R1 | R2f | R2w | R3 | R4 | R5 | R6 | R7 | R8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| git notes (`refs/notes/verdicts`) | Y | Y | N | P | Y | P | Y | Y | Y |
| Orphan `verdicts` branch | Y | Y | P | Y | Y | Y | Y | P | Y |
| Bot commit to main | Y | Y | P | P | P | P | Y | N | Y |
| Bot PR comment or review | Y [I] | Y | N | P | Y | P | P | Y | Y |
| Artifact attestations (`actions/attest`) | P | Y | Y | P | N | Y | P | Y | Y |
| gittuf | Y | Y | Y | Y | P | P | P | Y | P |
| Merge-commit trailer (link only) | Y | Y | P | Y | P | P | Y | Y | Y |
| External object store | Y | Y | Y [I] | Y | N | P | P | Y | P |

## Facts that apply to every candidate

- **On free private repos nothing stops a write-access author from altering the record; it can only be
  tamper-evident.** Rulesets exist only on public repos (Free) or on paid plans [V]; on Free, environment
  secrets work only in public repos [V], so a write-access author can read any secret from a workflow on their
  own branch [I]. Every option stops fork authors, who have no write access.
- Ruleset targets are `branch`, `tag`, `push` [V]; nothing found that protects `refs/notes/*` or custom refs [I].
- GitHub Actions is not a valid bypass actor [V]; "only the workflow may write" needs a GitHub App or deploy key.
- `workflow_run` jobs have secrets and write tokens even for fork PRs [V]; `workflow_run.pull_requests` is empty
  for fork PRs [S], so the job looks the PR up from the head SHA and recomputes blob IDs itself rather than
  trusting the fork run's artifact [I].
- Concurrent writers: use `concurrency` with `queue: max` and a fetch-rebase-retry loop [V].

## Notes per candidate

- **git notes.** The SLSA source-tool pushes signed in-toto bundles to `refs/notes/*` from a workflow with
  `contents: write` [V] (slsa-framework/source-tool, `actions/store_note/action.yml`). Not fetched by default
  [I]; not displayed by GitHub since 2014 [V]; notes do not follow server-side squash or rebase merges [V/I], so a
  second write keyed by the merge commit is needed. No ruleset can protect the ref and force-pushes leave no
  visible trace [I].
- **Orphan branch.** One file per record (`verdicts/<pr>/<headsha>.json`) avoids content conflicts [I]. A branch
  ruleset blocking force pushes and deletions makes it append-only where rulesets exist [I], and the activity
  view lists force pushes [V]. Every clone fetches it and it appears in the branch list.
- **Bot commit to main.** Needs an App or deploy key to bypass protection [V]; one commit per PR, rebase races,
  extra CI runs.
- **PR comment.** Write-access users can delete comments and edit-history revisions; deletions leave a timeline
  event [V]. ~65,536-character limit [S]. No documented expiry [I]. Good human view, weak source of truth. This is
  how CodeRabbit and reviewdog persist results [S/V].
- **Artifact attestations.** Custom JSON predicates allowed, up to 16 MB [V]. Free, Pro and Team: public repos
  only; private repos need Enterprise Cloud [V]. Public repos use Sigstore's public transparency log [V]. The
  signing certificate names the workflow file and ref, which is what resists a write-access author [I];
  `gh attestation verify --predicate-type` checks it [V]. Subjects are sha256 digests, so finding a record from a
  commit needs an index [V/I].
- **gittuf.** Stores reference authorizations ("code review approvals") in `refs/gittuf/*` [V]; OpenSSF
  incubating, beta, v0.18.0 (2026-11-12) [V]. Needs keys and policy per adopter: too heavy as a default.
- **Trailer.** Only practical when a bot or the merge queue merges, since squash templates cannot add one [V].
- **Object store.** Write-once retention could meet R2w [I], but needs credentials and infrastructure.

Sources: github.blog changelog 2026-10-01 (retention) and 2014 (git notes display); docs.github.com pages on
rulesets (about, REST rules, creating), deployments and environments, events that trigger workflows,
concurrency, activity view, managing disruptive comments, artifact attestations (concept and how-to), attestations
REST API, pulls REST API; git-scm.com/docs/git-notes; github.com/slsa-framework/source-tool;
github.com/actions/attest; github.com/gittuf/gittuf; github.com/reviewdog/reviewdog; docs.coderabbit.ai;
github.com/sigstore/gitsign.

## Decision (author, 2026-11-28)

Phase 1 keeps no long-lived or tamper-evident record. The verdict lives in a check run, which only has to last
until merge for the blob-ID comparison (ADR-shared-00013), and in a PR comment that summarises the verdict and lists the
ADR and spec blob IDs, which serves day-to-day tracing. Reason: the long-lived record's main readers are defect
tracing and counter-metrics, which phase 1 does not do, and guarding the record against a team's own members is
too heavy for a foundation toolkit; teams that need audit can opt in later.

Candidates kept for later, in order of preference: an orphan `verdicts` branch with a ruleset blocking force
pushes and deletions (`verdicts/<pr>/<headsha>.json`, plus a merge-commit index); artifact attestations for
public repos or Enterprise Cloud (the only option that resists a write-access author without extra
infrastructure); git notes if a ruleset can protect `refs/notes/*`; an object store with write-once retention;
gittuf.

## Needs a live test

1. `GITHUB_TOKEN` pushing the orphan branch and `refs/notes/*` from a `workflow_run` started by a fork PR.
2. A ruleset that includes `refs/notes/*` or `refs/verdicts/*`: accepted, and enforced?
3. Whether force-pushes to notes or custom refs appear anywhere (activity view, audit log).
4. Looking up the PR from a fork PR's head SHA.
5. `actions/attest` on a free private repo: does it sign at all; can a bundle be produced and stored elsewhere?
6. Ten concurrent writes with `queue: max` plus retry: any records lost?
7. `gh attestation verify` with the custom predicate type and `--signer-workflow`.
8. Whether head-SHA commits stay reachable after the PR branch is deleted (`refs/pull/N/head`).
