---
id: ADR-shared-00049
title: "Offer adopters two GitHub Actions setups that run the base's dd-dev: workflow_run, whose workflows a pull request cannot edit, and pull_request, whose workflow it can"
status: accepted
scope: shared
applies-to: ["docs/guide/**"]
decision-makers: ["@pigfoot"]
revision: 3
superseded-by: null
depends-on: [ADR-shared-00009, ADR-shared-00025, ADR-shared-00043, ADR-shared-00047, ADR-validator-00006]
---

# ADR-shared-00049: Offer adopters two GitHub Actions setups that run the base's dd-dev: workflow_run, whose workflows a pull request cannot edit, and pull_request, whose workflow it can

## Context and Problem Statement

ADR-shared-00009 runs the validator in CI from the base branch, so that a pull request cannot edit the checks that
judge it. ADR-shared-00047 pins the version in `.dd-dev/version` and leaves to the CI wiring how CI reads it;
ADR-validator-00006 defines `--base <ref>` and the history it needs; ADR-shared-00043 applies the base's config under
`--base`. Adopters have no CI setup yet: the guide says how the job runs from the base branch is still to be decided.
This decision covers adopters on GitHub; this repository's own CI, which runs the validator from source, is not
changed by it.

On GitHub, a `pull_request` workflow runs the copy of the workflow file in the pull request's merge commit, so the
pull request can change it. Only `workflow_run` and `pull_request_target` run the default branch's copy, and
`pull_request_target` is blocked by default in public repositories from 2026-12-02. A live test
([CI wiring spike](../spikes/2026-12-01-ci-wiring.md)) found that a `workflow_run` setup ignores a pull request's
edits to the workflows, but that anyone with write access can still forge a required check from GitHub Actions: a
workflow pushed on any branch, in the pull request or not, can create a check run of the same name, and the required
check takes the latest one. Closing that needs a source that write access cannot use, such as a dedicated GitHub App.

## Decision Drivers

* A pull request's own files must not change the check that judges it (ADR-shared-00009).
* The version that runs, and the config, come from the base, so an upgrade is judged by the version before it
  (ADR-shared-00047, ADR-shared-00043).
* Works for pull requests from branches and from forks, in public and private repositories.
* An adopter can copy it and understand it; it needs no GitHub App, secret or organisation feature.
* What a setup does not stop is stated, not implied. The checks guard against mistakes and drift, as ADR-shared-00009
  describes (instructions that models drop); they are not a defence against a person or agent with write access who
  sets out to forge a result.

## Considered Options

* Two setups, the adopter picks: `workflow_run` in two stages, and one `pull_request` workflow
* `workflow_run` in two stages only
* One `pull_request` workflow only, with `CODEOWNERS` on the gate paths
* `pull_request_target`
* `workflow_run` with a dedicated GitHub App whose key only the default branch's runs can read

## Decision Outcome

Chosen option: "Two setups, the adopter picks: `workflow_run` in two stages, and one `pull_request` workflow", because
the `workflow_run` setup is the only one without an App or secret whose workflows a pull request's edits cannot
change, while the `pull_request` setup is one file that every repository can run, and the guide states what each does
not stop so the adopter can choose.

* **Both setups.** They read the version from the base: the first parent of the pull request's merge commit
  (`git show HEAD^1:.dd-dev/version`), fetched with a depth of 2 (ADR-validator-00006), and refuse a value that is not
  a version. They run `npx @decision-driven/dd-dev@<version> validate --base HEAD^1 <checkout>` on Node 24
  (ADR-shared-00025) from a folder outside the checkout, so that npm does not read a `.npmrc` or `package.json` from the
  pull request (tested locally with npm 11.20.0 on 2026-12-01; `docs/spikes/2026-12-01-ci-wiring.md`). With
  `--base`, the base's config applies (ADR-shared-00043). The check is named `dd-dev`; the adopter makes it a required
  status check with a ruleset or branch protection, with its source pinned to GitHub Actions, and only after the
  workflows are on the default branch.
* **`workflow_run`, two stages.** Stage 1 runs on `pull_request` with no permissions and only has to complete. Stage
  2 runs on `workflow_run` of stage 1, from the default branch's copy, with `contents: read`, `checks: write` and
  `pull-requests: read`, in a job not named `dd-dev`. It finds the pull request from the event, or, when the event
  lists none (as GitHub documents for forks), from the head repository and branch, keeping in both cases only a pull
  request whose head is the event's commit. It fetches `refs/pull/<n>/merge` into an empty folder as data, retrying
  for a minute until its second parent is that commit, runs the validator and creates the `dd-dev` check run on the
  head commit. When it finds no pull request or no such merge commit, it creates a failing `dd-dev` that says why. A
  pull request with a merge conflict runs no `pull_request` workflow, so it gets no `dd-dev`; GitHub blocks its merge
  anyway.
  * Stops: a pull request that edits or deletes either workflow, observed; deleting stage 1 leaves no `dd-dev`, so the
    merge is blocked. A pull request from a fork, whose token is read-only: documented by GitHub, not tested.
  * Does not stop: anyone with write access who creates a `dd-dev` check run from another workflow, in the pull
    request or on any other branch.
* **`pull_request`, one workflow.** One job named `dd-dev` checks out the merge commit and runs the validator.
  * Does not stop: any pull request that edits the workflow, forks included, nor the forging above.
* **Limits stated in the guide.** A `CODEOWNERS` entry for `.github/workflows/` with code-owner review catches an edit
  inside the pull request, not a check forged from another branch. A sole owner who bypasses review has neither, and a
  private repository on GitHub Free has no rulesets or branch protection, so there the check only reports. The App
  option is named as the way to close the gap, untested.

### Consequences

* Good, because the version and config that judge a pull request come from the base in both setups.
* Good, because the `workflow_run` setup ignores edits to the workflows and needs no App, secret or organisation.
* Good, because an adopter who wants one file and plain logs has a setup too.
* Bad, because in both setups anyone with write access can forge the check, by adding a workflow in the pull request
  or from another branch without a trace in the pull request; the checks catch mistakes, not intent.
* Bad, because the `pull_request` setup is also bypassed by editing it, from a fork too.
* Bad, because the `workflow_run` setup needs the Checks API, the merge ref and two workflows, and its run appears
  under the default branch rather than the pull request.
* Bad, because forks, a private repository, a merge ref updated more than a minute late and the `.npmrc` isolation
  were not tested live; the isolation was tested locally.

### Confirmation

The [CI wiring spike](../spikes/2026-12-01-ci-wiring.md) records the live test. The guide's `workflow_run` template
was run there as written; its `pull_request` template differs from the workflow run there only in the job name and
the version check. No test checks the guide's copies.

## Pros and Cons of the Options

### `workflow_run` in two stages only

* Good, because one setup to document, and the one whose workflows a pull request cannot edit.
* Bad, because it is two workflows and the Checks API for adopters who only want a report, and it does not stop
  anyone with write access either.

### One `pull_request` workflow only, with `CODEOWNERS` on the gate paths

* Good, because one short file that any repository can copy.
* Bad, because a pull request, including one from a fork, can edit the workflow that judges it, against
  ADR-shared-00009's second driver; only a review catches it. The chosen option keeps this setup as a choice with
  this limit stated, rather than as the only one.

### `pull_request_target`

* Good, because one workflow from the default branch, with the check on the pull request.
* Bad, because it is blocked by default in public repositories from 2026-12-02 unless an Actions event policy allows
  it.
* Bad, because it gets secrets and a write token next to the pull request's code, the "pwn request" pattern GitHub
  warns about.

### `workflow_run` with a dedicated GitHub App whose key only the default branch's runs can read

* Good, because the ruleset can require the check from that App, so neither a pull request nor another branch can
  forge it.
* Bad, because every adopter creates and installs an App and keeps its key in an environment secret limited to the
  default branch, which on private repositories may need a paid plan (not checked).
* Bad, because it was not tested.

## More Information

Session of 2026-12-01. Claude listed the options from the GitHub review and merge spike and the documentation, and
recommended `workflow_run`. @pigfoot chose to offer both `workflow_run` and `pull_request`, and let the adopter pick.
@pigfoot approved a live test with the `pigfoot` account; Claude ran it and found the check forged from a pull
request's added workflow. Claude recommended adding the GitHub App; @pigfoot chose to keep the setups as they are and
state their limits, because they are templates an adopter can harden. A fresh-context review then pointed out that a
workflow on another branch could forge the check too; Claude confirmed it in the probe and asked again; @pigfoot kept
the choice, with the checks stated as catching mistakes rather than intent, and the App option left for later. Reading the version from the
merge commit's first parent, checking it, running `npx` outside the checkout, the check name `dd-dev`, the fork
lookup, the failing check on a missing or stale merge ref, and stating the checks' purpose as catching mistakes were
proposed by Claude when drafting.

Edited after acceptance, before the file was committed, at @pigfoot's approval (2026-12-01), without a revision
bump: running the guide's templates showed that a pull request with a merge conflict runs no workflow, and a
fresh-context review of the guide led to `pull-requests: read`, renaming stage 2's job, picking the pull request by
its head commit, and stating which template was run.

## Revisit when

* Adopters report a forged or bypassed check.
* GitHub lets a required check be pinned to one workflow, or lets a repository stop workflows from getting
  `checks: write`.
* Adopters ask for another host.

## Revisions

* r1, 2026-12-01, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r2, 2026-12-01, clarifying: the `.npmrc` isolation, inferred in r1, was tested locally. Proposed by Claude;
  accepted by @pigfoot on 2026-12-01.
* r3, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
