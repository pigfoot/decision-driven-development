---
id: ADR-init-00009
title: "Write the pull request template to .github/pull_request_template.md as a team file, unless the repository has one"
status: accepted
scope: init
applies-to: ["src/init/**", "test/**", "docs/specs/init/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00002, ADR-init-00006, ADR-init-00008, ADR-init-00010, ADR-init-00012]
---

# ADR-init-00009: Write the pull request template to .github/pull_request_template.md as a team file, unless the repository has one

## Context and Problem Statement

The concept brief lists a pull request template among the files `init` creates, so that every pull request says in
plain words what it changes and what its approver decides. GitHub reads a single pull request template from
`pull_request_template.md` at the repository root, in `docs/` or in `.github/`, and several templates from a
`PULL_REQUEST_TEMPLATE/` folder in any of these, chosen with a `template` query parameter in the URL
([GitHub Docs](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/creating-a-pull-request-template-for-your-repository)).
Template file names "are not case sensitive, and can have an extension such as .md or .txt", and GitHub uses the
templates on the default branch
([About templates](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/about-issue-and-pull-request-templates)).
`init` keeps every file that already exists (spec:init, "Existing files are kept"), and an upgrade treats each file it
wrote as managed or as the team's (ADR-init-00008). The brief allows only `AGENTS.md`, `README.md`, `LICENSE` and tool
folders at the repository root, and the validator reads Markdown under `docs/` as the repository's documents.

## Decision Drivers

* Every pull request in an adopting repository starts from the template, in the web UI and from `gh`.
* A repository's existing template is never overridden or shadowed.
* The root stays as the brief describes, and the validator reads no template as a document.
* The team can change the template, and an upgrade respects that.

## Considered Options

* `.github/pull_request_template.md`, skipped when the repository has any pull request template; a team file
* `pull_request_template.md` at the root or in `docs/`
* One template per kind of change in `.github/PULL_REQUEST_TEMPLATE/`

## Decision Outcome

Chosen option: "`.github/pull_request_template.md`, skipped when the repository has any pull request template; a team
file", because it is the single template GitHub applies by default, it lives in a tool folder, and it leaves a
repository's own template alone.

* **The file.** `init` writes `.github/pull_request_template.md` from the copy shipped in the dd-dev package; its
  content is ADR-init-00010's.
* **An existing template.** When the repository already has a pull request template in any place GitHub reads one
  (`pull_request_template` with any extension, such as `.md` or `.txt`, at the root, in `docs/` or in `.github/`, or a
  `PULL_REQUEST_TEMPLATE/` folder in any of these, names compared without case), `init` writes none and its output
  names the template it found. `init` looks at the folder it runs on, the working tree, not at the default branch
  GitHub reads. GitHub's choice between two templates is not documented, so dd-dev adds no second one.
* **A team file with its own upgrade rule.** Like `AGENTS.md` and the templates in `.dd-dev/templates/`
  (ADR-init-00002), it belongs to the team once written; how an upgrade treats it is ADR-init-00012's decision, not
  ADR-init-00006's and -00008's.
* **Not read by the validator.** No rule reads the template or a pull request's description; the validator works from
  the change itself (concept brief, "Gate paths").

### Consequences

* Good, because a new pull request opens with dd-dev's sections, in the web UI and with `gh pr create` without a body.
* Good, because a repository with its own template keeps it and is told why dd-dev wrote none.
* Good, because the root and `docs/` hold nothing new.
* Bad, because a repository that already has a template does not get dd-dev's sections unless the team adds them.
* Bad, because a team that keeps its own template and wants dd-dev's sections must merge them by hand; dd-dev never
  edits the team's template.

### Confirmation

The init spec states the file, the skip and its output line with behaviours; the tests cite them, including a template
in each place GitHub reads one.

## Pros and Cons of the Options

### `pull_request_template.md` at the root or in `docs/`

* Good, because GitHub reads both.
* Bad, because a file at the root breaks the brief's rule that only `AGENTS.md`, `README.md`, `LICENSE` and tool
  folders sit there.
* Bad, because a file in `docs/` is read by the validator's Markdown rules as one of the repository's documents.

### One template per kind of change in `.github/PULL_REQUEST_TEMPLATE/`

* Good, because each template can ask only what its kind of change needs.
* Bad, because the web UI applies one of them only when the URL names it with a `template` query parameter, and
  `gh pr create` asks which one only when it runs in a terminal, which agents usually do not.
* Bad, because the author must know the kind of change before choosing, which one template can ask instead.

## More Information

Session of 2026-12-02. @pigfoot chose to start the rest of `init` with the pull request template. Claude read GitHub's
documentation on template locations, listed the three options and recommended `.github/` with the skip; @pigfoot
chose it. Matching any extension without case follows GitHub's documentation, found by a fresh-context review; the
output line naming the found template was proposed by Claude when drafting. How an upgrade treats the file was split
into ADR-init-00012.

## Revisit when

* GitHub documents which template it applies when there are several.
* Adopters ask for one template per kind of change.

## Revisions

* r1, 2026-12-02, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-02.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
