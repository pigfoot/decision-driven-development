---
id: ADR-shared-00050
title: "Ship the CI setups as templates in the user guide, linked from the README; init does not write them"
status: accepted
scope: shared
applies-to: ["docs/guide/**", "README.md", "docs/i18n/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00026, ADR-shared-00028, ADR-shared-00049]
---

# ADR-shared-00050: Ship the CI setups as templates in the user guide, linked from the README; init does not write them

## Context and Problem Statement

ADR-shared-00049 gives adopters two GitHub Actions setups. They have to reach the adopter's repository somehow. `init`
writes files that a later upgrade command will manage (ADR-init-00002, ADR-init-00003); its commands and flags are a
public interface (ADR-shared-00028). The README says nothing about CI for adopters, and the guide says it is still
to be decided.

## Decision Drivers

* No new public interface while the setups are new and their limits are being learned.
* An adopter sees what each setup does and does not stop before choosing one.
* Someone reading the README learns that CI exists and where it is.
* Easy to change later, for example to let `init` write a setup.

## Considered Options

* Templates in the user guide, copied by the adopter, linked from the README
* `init` writes one setup by default, and a flag picks the other
* A published GitHub Action that the setups call
* A reusable workflow in dd-dev's repository that adopters call with `workflow_call`

## Decision Outcome

Chosen option: "Templates in the user guide, copied by the adopter, linked from the README", because it adds no
public interface and keeps each template next to the text that states its limits.

* `docs/guide/ci.md` holds both workflows of ADR-shared-00049 in full, when to choose each, what each does not stop,
  the required check to set, and the `CODEOWNERS` entry for `.github/workflows/`.
* The README says that CI setups exist and links to the page; its translations in `docs/i18n/` follow.
  `docs/guide/getting-started.md` and `docs/guide/validator.md` link to it instead of saying CI is undecided, and
  the validator page's comparison table describes the two setups and what each does not stop.
* The templates name actions by version tag. The guide says to pin them further as the adopter's repository does
  (commit SHAs or a lockfile); dd-dev's own lockfile tool (ADR-shared-00026) is not required.
* `init` writes no workflow. Whether it should is decided with the rest of `init` (pull request template,
  `CODEOWNERS`, config).

### Consequences

* Good, because no flag, file list or upgrade path is committed to yet.
* Good, because the limits are on the same page as the YAML.
* Bad, because a copied template does not change when the guide's does; an adopter must compare by hand.
* Bad, because a copy step can introduce mistakes that `init` would not.

### Confirmation

Review: the guide page exists, and the README and its translations link to it.

## Pros and Cons of the Options

### `init` writes one setup by default, and a flag picks the other

* Good, because a new repository gets CI in one command.
* Bad, because it adds a public flag and a default to decide now, and the upgrade command, not yet decided, would
  have to manage the workflow files.

### A published GitHub Action that the setups call

* Good, because the adopter's workflows shrink to a few lines and pick up fixes by changing a version.
* Bad, because it is another repository, release process and Marketplace listing to maintain.
* Bad, because the `workflow_run` setup must then also trust the Action's ref, a second thing to pin.

### A reusable workflow in dd-dev's repository that adopters call with `workflow_call`

* Good, because the adopter's workflow is a few lines, and GitHub runs the called workflow at the ref the caller
  names.
* Bad, because dd-dev's repository becomes part of every adopter's CI, at a ref they must pin and trust, and a change
  to it is a release.
* Bad, because the same reasons as the Action: the setups are new, and committing to an interface is premature.

## More Information

Session of 2026-12-01. Claude proposed the guide, `init` and a published Action, and recommended the guide; @pigfoot
chose it and asked that the README mention it. The reusable-workflow option was added after a fresh-context review.
The page name, the links from the other guide pages and the advice on pinning actions were proposed by Claude when
drafting.

## Revisit when

* The rest of `init` is specified (pull request template, `CODEOWNERS`, config).
* Adopters report copied templates drifting from the guide.

## Revisions

* r1, 2026-12-01, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
