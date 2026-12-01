# Running dd-dev in CI

`dd-dev validate` belongs on every pull request, as a required check, so a pull request that breaks the workflow's
rules cannot merge ([ADR-shared-00009](../adrs/shared-00009-enforce-rules-with-ci-validator.md)). dd-dev gives two
GitHub Actions setups to copy; `dd-dev init` does not write them
([ADR-shared-00049](../adrs/shared-00049-two-github-ci-setups-from-the-base.md),
[ADR-shared-00050](../adrs/shared-00050-ci-setups-as-templates-in-the-guide.md)). Setup A's template below was run in
a public test repository; setup B's differs from the workflow run there only in its job name and the version check
([CI wiring spike](../spikes/2026-12-01-ci-wiring.md)). Other hosts are not covered yet.

Both setups run the dd-dev version pinned on the base branch, in `.dd-dev/version`, not the one in the pull request,
and with `--base` the base's `.dd-dev/config.yaml` applies. A pull request that upgrades dd-dev is therefore checked by
the version before it; the new version applies from the next pull request.

## Choosing a setup

| | A: `workflow_run`, two files | B: `pull_request`, one file |
| --- | --- | --- |
| Which copy of the workflow runs | The default branch's | The pull request's |
| A pull request that edits or deletes the workflows | Has no effect; deleting stage 1 leaves no `dd-dev` check, so the merge stays blocked | Changes the check: it can skip the validator and pass |
| A pull request that adds a workflow creating a `dd-dev` check | Forges the check, if its author has write access | Forges the check, if its author has write access |
| A pull request from a fork | Its token is read-only, so it cannot change the check (documented by GitHub; not tested) | Can edit the workflow like any other pull request |
| Where the output is | In the `dd-dev` check's summary on the pull request; the run itself is listed under the default branch | In the job log on the pull request |
| Needs | The Checks API (`checks: write`) and the pull request's merge commit | Nothing beyond the job |

Choose A when editing the workflows in a pull request should not change the check. Choose B when one short file
and plain job logs matter more, and pull requests come from people and agents you trust to leave the workflow alone.

### What neither setup stops

The checks catch mistakes and drift, such as an agent that skips a step or a spec that cites an ADR not yet accepted.
They are not a defence against someone who sets out to forge a result:

- **Anyone with write access can forge the check.** A workflow on any branch, inside the pull request or not, can
  create a check run named `dd-dev` with `success`, and the required check takes the latest one. An agent that pushes
  with your credentials has the same access. A `CODEOWNERS` review sees this only when the workflow is in the pull
  request. Only a source that write access cannot use, such as a dedicated GitHub App whose key only default-branch
  runs can read, would stop it; dd-dev does not provide one.
- **A repository owner can bypass the ruleset** if they are on its bypass list, and merge anyway.
- **A private repository on GitHub Free has no rulesets or branch protection**, personal or organisation-owned. There
  the check only reports; nothing blocks the merge.

## Setting it up

1. **Commit what `dd-dev init` wrote**, including `.dd-dev/version`, to the default branch. Both setups read the
   version from there and fail the check without it.
2. **Add the workflow files** below in a pull request and merge it. Setup A's stage 2 runs only once it is on the
   default branch, so that first pull request gets no `dd-dev` check.
3. **Require the check.** In a ruleset on the default branch (Settings → Rules → Rulesets), require the status check
   `dd-dev` with its source set to GitHub Actions. Without the source, a commit status set by anyone with write access,
   with a personal token, also satisfies it. With `gh`:

   ```bash
   gh api repos/OWNER/REPO/rulesets --method POST --input - <<'JSON'
   {"name": "dd-dev", "target": "branch", "enforcement": "active",
    "conditions": {"ref_name": {"include": ["~DEFAULT_BRANCH"], "exclude": []}},
    "rules": [{"type": "required_status_checks", "parameters": {
      "strict_required_status_checks_policy": false,
      "required_status_checks": [{"context": "dd-dev", "integration_id": 15368}]}}]}
   JSON
   ```

   `15368` is the GitHub Actions app. Add your other rules, such as required reviews, to the same ruleset.
4. **Make the workflows a gate path.** Add a `CODEOWNERS` line such as `/.github/workflows/ @your-team` and require
   code-owner review, so a pull request that changes a workflow needs an owner's approval
   ([ADR-shared-00009](../adrs/shared-00009-enforce-rules-with-ci-validator.md)).
5. **Pin the actions** the way your repository does, by commit SHA or with a lockfile. The templates name version
   tags.

## Setup A: `workflow_run`

Stage 1, `.github/workflows/dd-dev-pr.yml`, only has to complete:

```yaml
# dd-dev, setup A, stage 1. Runs the pull request's own copy and only has to complete;
# stage 2 (dd-dev.yml) runs when it does.
name: dd-dev-pr
on: pull_request
permissions: {}
jobs:
  pull-request:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Stage 2 validates this pull request from the default branch."
```

Stage 2, `.github/workflows/dd-dev.yml`, finds the pull request, fetches its merge commit as data, runs the base's
dd-dev on it and creates the `dd-dev` check run. When it cannot find the pull request or its merge commit, or the base
has no valid version, it creates a failing `dd-dev` that says why:

```yaml
# dd-dev, setup A, stage 2. Runs the default branch's copy of this file, reads the
# pull request as data, and creates the check run `dd-dev` on its head commit.
name: dd-dev
on:
  workflow_run:
    workflows: [dd-dev-pr]
    types: [completed]
permissions:
  contents: read
  checks: write
  pull-requests: read
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v7.1.0
        with:
          node-version: "24"
      - name: Validate the pull request with the base's dd-dev
        env:
          GH_TOKEN: ${{ github.token }}
          REPO: ${{ github.repository }}
          HEAD_SHA: ${{ github.event.workflow_run.head_sha }}
          HEAD_REPO: ${{ github.event.workflow_run.head_repository.full_name }}
          HEAD_BRANCH: ${{ github.event.workflow_run.head_branch }}
          PRS: ${{ toJson(github.event.workflow_run.pull_requests) }}
        run: |
          set -euo pipefail
          report() { # conclusion, title, text
            jq -n --arg sha "$HEAD_SHA" --arg c "$1" --arg t "$2" --arg s "$3" \
              '{name: "dd-dev", head_sha: $sha, status: "completed", conclusion: $c,
                output: {title: $t, summary: ("```\n" + $s + "\n```")}}' |
              gh api "repos/$REPO/check-runs" --input - > /dev/null
          }
          # The pull request: from the event, or, for a fork, by its head branch and commit.
          pick='[.[] | select(.head.sha == $sha)][0].number // empty'
          pr=$(jq -r --arg sha "$HEAD_SHA" "$pick" <<< "$PRS")
          if [ -z "$pr" ]; then
            pr=$(gh api -X GET "repos/$REPO/pulls" -f state=open -f head="${HEAD_REPO%%/*}:$HEAD_BRANCH" |
              jq -r --arg sha "$HEAD_SHA" "$pick" || true)
          fi
          if [ -z "$pr" ]; then
            report failure "dd-dev: no pull request" "No open pull request has the head commit $HEAD_SHA."
            exit 0
          fi
          # Its merge commit, as data. GitHub updates it shortly after a push.
          gh auth setup-git
          git init -q "$RUNNER_TEMP/pr" && cd "$RUNNER_TEMP/pr"
          merged=""
          for attempt in 1 2 3 4 5 6; do
            if git fetch -q --depth=2 "https://github.com/$REPO" "+refs/pull/$pr/merge:refs/pr/merge" 2> /dev/null &&
               [ "$(git rev-parse refs/pr/merge^2)" = "$HEAD_SHA" ]; then
              merged=yes; break
            fi
            sleep 10
          done
          if [ -z "$merged" ]; then
            report failure "dd-dev: no merge commit" \
              "Pull request #$pr has no merge commit for $HEAD_SHA. Resolve its conflicts, or re-run this workflow."
            exit 0
          fi
          git -c advice.detachedHead=false checkout -q refs/pr/merge
          # The version pinned on the base, the merge commit's first parent.
          version=$(git show HEAD^1:.dd-dev/version 2> /dev/null | tr -d '[:space:]' || true)
          if ! [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]]; then
            report failure "dd-dev: no version on the base" \
              "The base branch has no valid .dd-dev/version; merge the files dd-dev init wrote first."
            exit 0
          fi
          # Run outside the checkout, so no .npmrc or package.json from the pull request applies.
          mkdir "$RUNNER_TEMP/run" && cd "$RUNNER_TEMP/run"
          code=0
          npx --yes "@decision-driven/dd-dev@$version" validate --base HEAD^1 "$RUNNER_TEMP/pr" > out.txt 2>&1 || code=$?
          cat out.txt
          if [ "$code" -eq 0 ]; then conclusion=success; else conclusion=failure; fi
          report "$conclusion" "dd-dev $version: $(tail -n 1 out.txt)" "$(head -c 60000 out.txt)"
```

Notes:

- The workflow name in `workflows: [dd-dev-pr]` must match stage 1's `name`.
- A pull request with a merge conflict runs no `pull_request` workflow, so it gets no `dd-dev` check; GitHub blocks
  its merge until the conflict is resolved.
- For a pull request from a fork, the event lists no pull request, so stage 2 looks it up by the fork's branch and
  commit. This path was not tested. A first-time contributor's run waits for a maintainer's approval, and so does the
  check.
- Not tested: a private repository (stage 2 fetches with the workflow's token through `gh auth setup-git`), a merge
  commit that GitHub updates more than a minute after a push (stage 2 retries for a minute), and whether running
  `npx` outside the checkout keeps npm from reading the pull request's `.npmrc` in a live workflow; locally, npm read
  a `.npmrc` in the checkout and its subfolders, and not from a folder outside it (npm 11.20.0).
- A merge queue (`merge_group`) is not covered.

## Setup B: `pull_request`

`.github/workflows/dd-dev.yml`; the job's name, `dd-dev`, is the check's name. The same untested inference about
`.npmrc` applies:

```yaml
# dd-dev, setup B. Runs the pull request's own copy of this file.
name: dd-dev
on: pull_request
permissions:
  contents: read
jobs:
  dd-dev:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7.0.1
        with:
          fetch-depth: 2
          persist-credentials: false
      - uses: actions/setup-node@v7.1.0
        with:
          node-version: "24"
      - name: Validate with the base's dd-dev
        run: |
          set -euo pipefail
          # The version pinned on the base, the merge commit's first parent.
          version=$(git show HEAD^1:.dd-dev/version 2> /dev/null | tr -d '[:space:]' || true)
          if ! [[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]]; then
            echo "::error::The base branch has no valid .dd-dev/version; merge the files dd-dev init wrote first."
            exit 1
          fi
          # Run outside the checkout, so no .npmrc or package.json from the pull request applies.
          cd "$RUNNER_TEMP"
          npx --yes "@decision-driven/dd-dev@$version" validate --base HEAD^1 "$GITHUB_WORKSPACE"
```
