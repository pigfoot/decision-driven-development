---
id: ADR-shared-00051
title: "Configure test files with test-files extend-include and extend-exclude globs, applied on top of the default rule"
status: accepted
scope: shared
applies-to: ["src/**", "schema/**", "docs/specs/validator/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-shared-00031, ADR-shared-00033, ADR-shared-00041, ADR-shared-00042, ADR-shared-00043, ADR-shared-00048, ADR-validator-00006, ADR-validator-00007, ADR-validator-00009]
---

# ADR-shared-00051: Configure test files with test-files extend-include and extend-exclude globs, applied on top of the default rule

## Context and Problem Statement

A test cites a behaviour by containing its ID, and only test files count (ADR-shared-00033). Which files are test
files is fixed today by ADR-shared-00041's default rule, which ADR-shared-00033 says the config file can change. The
config file is decided (`.dd-dev/config.yaml`, ADR-shared-00042; which file applies, ADR-shared-00043; an invalid one,
ADR-shared-00048), but it has no key yet; this is the first.

The default rule misses common layouts. Checked with `isTestFile` on 2026-12-01: RSpec's
`spec/models/user_spec.rb`, Cypress's `cypress/e2e/login.cy.ts`, `e2e/login.ts` and `integration/api_check.py` are
not test files. It can also count a file a team does not want counted, such as a helper under `test/` that mentions
behaviour IDs.

Parts of the default rule cannot be written as globs, which have no negation (ADR-shared-00031): a Gradle source
set counts only directly inside `src/` when it is not `testFixtures`, its name pattern has an optional suffix, and
folders named `fixtures` or `testdata` are left out at any depth. Other parts could be approximated only with long
entries, such as `**/[Tt][Ee][Ss][Tt]/**` for a test folder compared without case.

Tools that select files usually take an include list and an exclude list, and the exclude list filters what the
include list finds: TypeScript's `tsconfig.json`, Vitest's `test.include` and `test.exclude`, Jest's `testMatch` and
`testPathIgnorePatterns`, SonarQube's `sonar.test.inclusions` and `sonar.test.exclusions`, Ruff's `include` and
`exclude`. In Vitest, Jest and Ruff an `include` replaces the tool's default; Ruff adds to its defaults through
separate keys, `extend-include` and `extend-exclude`. GitHub Linguist instead sets attributes per path in
`.gitattributes`, where a later line can undo a default (sources in More Information).

## Decision Drivers

* A repository that needs no change writes nothing; one that needs a change writes only the difference.
* A team can both add files the default rule misses and remove files it counts.
* Globs mean what they mean elsewhere in dd-dev (ADR-shared-00031), with no second glob language.
* The names and precedence match what users know from other tools, so a reader does not misjudge the result.
* The setting is a gate setting: it lives where ADR-shared-00042 puts the config, so `CODEOWNERS` and the base-only
  rule of ADR-shared-00043 protect it.
* Every key is a public interface that is removed only in a major release (ADR-shared-00048), so the key is small and
  leaves room for later keys.

## Considered Options

* `test-files` with `extend-include` and `extend-exclude`, added to the default rule, exclude winning
* The same, with the keys named `include` and `exclude`
* The same, with the keys named `add` and `remove`
* The same, with include winning: the default rule minus the excludes, plus the includes
* `test-files` as a list of globs that replaces the default rule
* `test-files` with include, exclude and a `defaults: false` switch
* A git attribute, such as `dd-dev-test`, set in `.gitattributes`
* No key; widen the default rule instead

## Decision Outcome

Chosen option: "`test-files` with `extend-include` and `extend-exclude`, added to the default rule, exclude winning",
because a team writes only what differs from the default rule, which keeps the parts of that rule globs cannot
express, the names say that the default rule stays, as Ruff's keys of the same names do, and the exclude list filters
as it does in every tool above except Linguist.

* **Shape.**

  ```yaml
  test-files:
    extend-include: ["**/*_spec.rb", "**/*.cy.ts"]
    extend-exclude: ["test/helpers/**"]
  ```

  `test-files` is a mapping with two optional keys, `extend-include` and `extend-exclude`, each a list of strings; no
  other key is allowed. An empty list, or a missing key, adds or removes nothing.
* **Entries.** Each entry is a glob with ADR-shared-00031's meaning and its rejected forms; a rejected entry makes the
  config invalid (ADR-shared-00048).
* **Meaning.** A file is a test file when it is a repository file (the working tree's, ADR-validator-00007, or the
  base's, ADR-validator-00006), is not a Markdown file under
  `docs/` at the repository root, either the default rule (ADR-shared-00041) counts it or an `extend-include` entry
  matches it, and no `extend-exclude` entry matches it: the default rule's files plus the included ones, minus the
  excluded ones.
* **Include adds exactly what it matches.** The default rule's `fixtures` and `testdata` exclusion is part of the
  default rule and does not filter `extend-include` matches; a team that includes a folder holding fixtures excludes
  them with `extend-exclude`.
* **Docs are never test files.** Markdown under `docs/` cannot be included, so a spec, ADR or task file never cites
  itself (ADR-shared-00041).
* **Names left free.** `include` and `exclude` are not used, so a later key that replaces the default rule can take
  them without changing what these keys mean.
* **ADR-shared-00033** names "the test globs in the config file" with ADR-shared-00041's rule as their defaults; its
  r2 states that these keys add to and remove from that rule rather than replace it.
* **Which config applies** is ADR-shared-00043's rule: the base's under `--base`, the working tree's otherwise.
* **Matching** is decided in ADR-validator-00009.

### Consequences

* Good, because RSpec, Cypress and other layouts the default rule misses need one `extend-include` line.
* Good, because the default rule keeps finding Swift, Gradle and Django tests in a repository that also includes its
  own folders.
* Good, because a subfolder of an included folder can be excluded, such as `e2e/fixtures/**` under `e2e/**`.
* Good, because a repository without the key, or without a config, behaves as before.
* Bad, because the default rule cannot be dropped as a whole: `extend-exclude: ["**"]` also removes every included
  file, so a team removes the default rule's matches it does not want with entries that name them.
* Bad, because the test files are the result of three parts (the default rule, the includes, the excludes), which a
  reader must combine; the validator spec gives examples.
* Bad, because which files are test files also decides what the fails-on-base check keeps from the head
  (ADR-shared-00037), so an entry changes that check too; an excluded file is restored from the base like code.
* Bad, because an `extend-include` entry that reaches a fixtures folder counts fixture files as tests until they are
  excluded.
* Bad, because the key names are longer than `include` and `exclude`.

### Confirmation

The validator spec states the key, its meaning and the invalid cases with behaviours, and the tests cite them;
`schema/config.schema.json`, generated from the Zod schema (ADR-validator-00004), describes the key.

## Pros and Cons of the Options

### The same, with the keys named `include` and `exclude`

* Good, because the names are the shortest and the most common.
* Bad, because in Vitest, Jest and Ruff an `include` replaces the default, so a reader may think the default rule is
  gone when it still applies.
* Bad, because a later key that replaces the default rule could no longer be called `include`, and changing what
  `include` means needs a major release (ADR-shared-00048).

### The same, with the keys named `add` and `remove`

* Good, because the verbs do not suggest replacing the default rule.
* Bad, because no tool we found uses these names for file selection, so readers have no precedent to go by.

### The same, with include winning: the default rule minus the excludes, plus the includes

* Good, because `extend-exclude: ["**"]` with includes replaces the default rule, with no extra key.
* Bad, because a part of an included folder, such as `e2e/fixtures/`, cannot be excluded; the includes must be
  written narrower instead.
* Bad, because none of the tools above except Linguist lets an include override an exclude, so readers would misjudge
  the result.

### `test-files` as a list of globs that replaces the default rule

* Good, because the setting is one list, and the test files are exactly what it matches.
* Bad, because a team that writes one glob loses the default rule, and the parts globs cannot express (folders
  that exclude `testFixtures`, `fixtures` and `testdata`, the source-set name pattern) can only be approximated.
* Bad, because the only way to add one folder is to rewrite the whole default rule in globs.

### `test-files` with include, exclude and a `defaults: false` switch

* Good, because a team can drop the default rule explicitly and list its own test files.
* Bad, because it adds a third key, a public interface no adopter has asked for yet; the names left free allow it
  later.
* Bad, because with the switch off, the parts of the default rule globs cannot express are lost, as with a
  replacing list.

### A git attribute, such as `dd-dev-test`, set in `.gitattributes`

* Good, because it follows an existing convention (GitHub Linguist's `linguist-generated` and
  `linguist-documentation` attributes), and git does the matching.
* Bad, because `.gitattributes` may sit in any folder, so a pull request can add one deep in the tree that marks
  production code as tests, and `CODEOWNERS` cannot name every place such a file may appear.
* Bad, because gitattributes patterns follow gitignore rules, not ADR-shared-00031's pathspec rules, so dd-dev would
  have two glob languages.
* Bad, because it bypasses `.dd-dev/config.yaml`, so the setting is not where ADR-shared-00042 puts gate settings.

### No key; widen the default rule instead

* Good, because no public interface is added, and every adopter gets each new layout.
* Bad, because a layout the default rule misses blocks an adopter until a dd-dev release adds it.
* Bad, because broad entries such as `spec/` or `e2e/` would count non-test folders in other repositories, which
  ADR-shared-00041's spike avoided; a team's own folders are known only to the team.

## More Information

Session of 2026-12-01. Earlier that day @pigfoot chose test-file folders and names as the first config key. Claude
listed three shapes (adding to the default rule, replacing it, adding with a switch) and recommended adding; @pigfoot chose
it. Asked whether there was a better way, Claude weighed a git attribute and not adding the key, and found the
default rule's gaps listed in the context with `isTestFile`. While drafting, Claude found that it had wrongly said the
default rule could be dropped with an exclude of `**` plus includes, which holds only if includes win, and asked which
wins. @pigfoot asked for the industry convention; Claude looked up the tools below and recommended that excludes win;
@pigfoot chose it. Claude then pointed out that `include` replaces the default in Vitest, Jest and Ruff, and
recommended Ruff's `extend-include` and `extend-exclude`; @pigfoot chose them. That `extend-include` matches are not
filtered by the `fixtures`/`testdata` exclusion was proposed by Claude when drafting.

Sources, read on 2026-12-01: [TypeScript `tsconfig` reference](https://www.typescriptlang.org/tsconfig),
[Vitest `include`](https://vitest.dev/config/include), [Vitest `exclude`](https://main.vitest.dev/config/exclude),
[Jest configuration](https://archive.jestjs.io/docs/en/configuration),
[SonarQube, excluding files based on patterns](https://docs.sonarsource.com/sonarqube-server/project-administration/adjusting-analysis/setting-analysis-scope/excluding-files-based-on-patterns),
[Ruff settings](https://docs.astral.sh/ruff/settings/),
[Linguist overrides](https://github.com/github-linguist/linguist/blob/main/docs/overrides.md).

## Revisit when

* Many adopters write the same `extend-include` entries; the default rule should gain them (ADR-shared-00041).
* Adopters ask to drop the default rule entirely; a replacing `include` key can then be added.

## Revisions

* r1, 2026-12-01, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
