---
id: ADR-shared-00052
title: "Check the head's config against the config schema the head's pinned version publishes, when the versions differ"
status: accepted
scope: shared
applies-to: ["src/**", "schema/**", "package.json", "docs/specs/**", "docs/guide/**"]
decision-makers: ["@pigfoot"]
revision: 2
superseded-by: null
depends-on: [ADR-init-00005, ADR-shared-00031, ADR-shared-00043, ADR-shared-00047, ADR-shared-00048, ADR-shared-00049, ADR-validator-00003, ADR-validator-00004]
---

# ADR-shared-00052: Check the head's config against the config schema the head's pinned version publishes, when the versions differ

## Context and Problem Statement

An adopter pins the dd-dev version in `.dd-dev/version` (ADR-shared-00047), and CI runs the base's pinned version
(ADR-shared-00049). Under `--base`, the base's config applies (ADR-shared-00043), and the head's config is checked
against the schema of the dd-dev that runs; an unknown key is an error finding, and an invalid config that applies is
a tool failure (ADR-shared-00048).

A pull request that raises the pinned version and also adds a key only the new version knows is therefore judged by
the older version, which reports the key as unknown, and cannot merge. The opposite also breaks: a pull request that
raises the version to a major release that removed a key the config still uses passes, because the older version
knows the key; once merged, the base's config is invalid for the new version, and every later run is a tool failure,
including the one that fixes it, until someone with admin rights bypasses the check. ADR-shared-00048 left this to be
decided with the first key, `test-files` (ADR-shared-00051).

Once a pull request is merged, its config is read by the version it pins, so the check that matters is whether the
head's config is valid for that version. Running that version is not safe: in the `workflow_run` setup the validator
runs in a job holding a token with `checks: write`, and on GitHub-hosted runners any program run in a job can reach
what later steps of the job use, so a pull request that names a compromised release would get the token without
anyone merging it. What the older version needs from the newer one is data: its config schema.

Checked on 2026-12-01 with npm 11.20.0: the registry keeps custom `package.json` fields, nested ones included, in a
version's metadata (`npm view lodash-es@4.17.21 sideEffects` prints `false`); `npm view <package>@<version> version
<field> --json` prints an object with both fields when the field exists, only the version string when it does not
(0.0.1), and fails with `E404` and exit 1, with an error object on stdout, for a version that does not exist. Zod
4.6.7, which dd-dev bundles, can turn a JSON Schema back into a Zod schema (`z.fromJSONSchema`), but that adds about
61 KB to a minified bundle (a test file grew from 81 KB to 143 KB; `dist/cli.js` is 337 KB). Zod's `toJSONSchema`
drops `.refine` checks without a trace and turns other constructs into keywords such as `anyOf` and `minLength`.

## Decision Drivers

* A config the version it pins rejects never merges, so the base's config never stops every later run
  (ADR-shared-00048).
* An upgrade and the config change it needs fit in one pull request.
* No code chosen by a pull request runs in CI; everything except the head's config is still judged by the base's
  version and config (ADR-shared-00043, ADR-shared-00049).
* No new dependency and little package growth.

## Considered Options

* Check the head's config against the config schema the head's pinned version publishes in its registry metadata
* Read the head's pinned version's `schema/config.schema.json` from its tarball, fetched with `npm pack`
* Run the head's pinned version through `npx` to check the head's config
* Two pull requests: raise the version first, change the config after
* Under `--base`, report a key the running dd-dev does not know on the head as a warning
* A key in the config that states the lowest dd-dev version it needs; an older dd-dev skips checking the config

## Decision Outcome

Chosen option: "Check the head's config against the config schema the head's pinned version publishes in its registry
metadata", because the head's config is then checked against the version that will read it once merged, so an
upgrade, a new key and a removed key fit in one pull request, a misspelt key is still an error, and only data is
fetched.

* **Publishing.** Each release carries its config JSON Schema (`schema/config.schema.json`, ADR-validator-00004),
  emitted with Zod's `io: "input"` so that keys with defaults are not required, in `package.json` under
  `dd-dev.configSchema`. `bun run schema:write` writes both and `bun run schema:check` fails when either differs.
* **The schema subset.** The config schema uses only the keywords `type` (`object`, `array`, `string`, `boolean`,
  `integer`), `properties`, `required`, `additionalProperties: false`, `items`, `enum`, `const`, `minItems`,
  `maxItems`, `minLength` and `format: "dd-dev-glob-1"`, plus the annotations `$schema`, `title`, `description`,
  `default` and `examples`, which are not checked. `dd-dev-glob-1` marks a string that must pass ADR-shared-00031's
  syntax check as of that ADR's first revision; a change to the glob rules gets a new format name. `schema:check`
  fails when the config schema uses anything else, so a release cannot publish a schema older versions cannot read,
  and the config's Zod schema uses no `.refine`, which `toJSONSchema` would drop.
* **One checker.** dd-dev carries its own checker for this subset, not `z.fromJSONSchema`, and checks the head's
  config with it in every case: against the fetched schema when the versions differ, against its own emitted schema
  otherwise. Keys are looked up as own properties, so `constructor` or `toString` is an unknown key. A test runs the
  same configs through the Zod schema and the checker and expects the same verdicts.
* **A fetched schema outside the subset** (a keyword or format the running checker does not know) is an error finding
  at `.dd-dev/version` that names the keyword and says to upgrade through a release whose checker knows it. Releases
  add to the subset only in a major release.
* **When.** Under `--base`, when the head's `.dd-dev/version` holds a version other than the running dd-dev's. A head
  without the file, or with the running version, is checked against the running version's schema. Whether deleting
  the file is allowed is not this decision's. Without `--base`, the running dd-dev checks the working tree's config.
* **The version.** It must match the strict SemVer 2.0.0 pattern `dd-dev upgrade` uses; anything else is an error
  finding at `.dd-dev/version`, and nothing is fetched.
* **Fetching.** `npm view @decision-driven/dd-dev@<version> version dd-dev --json`, started from a new temporary folder
  outside the root, which is removed afterwards, so npm reads no `.npmrc` or `package.json` from the root (tested
  locally with npm 11.20.0 on 2026-12-01, `docs/spikes/2026-12-01-ci-wiring.md`). The environment is kept: in CI it
  comes from the workflow, not the pull request, and may name a registry mirror. On Windows, where `npm` is a `.cmd`
  file, the command is one string, as `dd-dev upgrade` runs `npx` (ADR-init-00005), which is safe because it holds only
  fixed words and the checked version. The run has a time-out of 60 seconds. The exit code is checked before the
  output is read.
* **Local runs are advisory.** When dd-dev itself is started by `npx` inside a checkout, npm passes that checkout's
  `.npmrc` settings to it as `npm_config_*` variables, which reach `npm view`; a pull request's `.npmrc` can then name
  a registry that serves any schema. The gate is CI, whose templates start `npx` outside the checkout.
* **The result.** Each problem is an error finding at the file and line, with the rule IDs ADR-shared-00048 gives the
  head's config. `E404` (no such version), any other failure, a time-out, or output that is neither form above is a
  tool failure (exit 2, ADR-validator-00003) naming the version.
* **A version without the schema.** dd-dev knows the first release that publishes `dd-dev.configSchema`. An earlier
  version reads no config, so the head's config is not checked, and a warning at `.dd-dev/version` says so. That
  release or a later one without the field is a tool failure.
* **The hint.** When the running dd-dev reports a key its own schema does not know, the finding says that the key may
  need a newer dd-dev than the one running, names the running version, and says that upgrading in the same pull
  request (`npx @decision-driven/dd-dev@latest upgrade`) has the head's config checked against the newer version's
  schema.
* **The guide** says, where it describes upgrading (`docs/guide/getting-started.md`), that an upgrade and the config
  change it needs go in one pull request.

### Consequences

* Good, because an upgrade, a key it adds and a key it removes fit in one pull request.
* Good, because a key a major release removed must be removed in the pull request that raises the version, or that
  pull request cannot merge, so the base's config never becomes invalid for its own version.
* Good, because a misspelt key is an error for every version, and no code of the version a pull request names runs.
* Good, because no CLI command or flag is added, and the bundle grows by a small checker rather than 61 KB.
* Bad, because `dd-dev.configSchema` and the schema subset are a public interface every release keeps: a release can
  widen the subset only in a major release, and an upgrade across such a widening goes through a release that knows
  it.
* Bad, because every config rule must be expressible in the subset; a rule that is not cannot be added to the config.
* Bad, because `package.json` holds a generated copy of the config schema, kept in step by `schema:check`.
* Bad, because a pull request that changes the version needs the registry, and a local `--base` run offline is a tool
  failure when the versions differ.
* Bad, because a local run started by `npx` inside a checkout can be pointed at another registry by the checkout's
  `.npmrc`.
* Bad, because a downgrade to a version released before this decision leaves the head's config unchecked.

### Confirmation

The validator spec states, with behaviours, the fetched schema's findings, a removed key, a misspelt key, a key named
like an object property, a version that is not a version, a failed fetch, a version without the schema and a keyword
outside the subset; the tests cite them, with a stand-in `npm` first on `PATH` as the upgrade tests use a stand-in
`npx`. A test compares the Zod schema's and the checker's verdicts. `schema:check` fails when `package.json`'s copy
differs or the schema leaves the subset. The guide's upgrade section states the one-pull-request upgrade.

## Pros and Cons of the Options

### Read the head's pinned version's `schema/config.schema.json` from its tarball, fetched with `npm pack`

* Good, because `package.json` needs no copy of the schema, npm checks the tarball's integrity, and `npm pack` of a
  registry package runs no scripts.
* Bad, because dd-dev must unpack a gzipped tar archive, code that the registry metadata does not need.
* Bad, because the whole package is downloaded to read one file.
* Bad, because the schema subset and its limits are the same as in the chosen option.

### Run the head's pinned version through `npx` to check the head's config

* Good, because the head's version applies all its checks, including ones a schema cannot express.
* Bad, because code a pull request names runs in the job that holds the `checks: write` token; a compromised release
  could then forge the check in every adopter's repository from any pull request, forks included, without a merge.
* Bad, because the older version needs a command to call in the newer one, a public interface every release keeps.
* Bad, because a job without permissions that could run it safely is the `pull_request` stage, whose workflow the
  pull request controls, so the pull request would control the result too.

### Two pull requests: raise the version first, change the config after

* Good, because nothing is built, fetched or run.
* Bad, because an upgrade that needs a new key takes two pull requests and two reviews.
* Bad, because a major release that removes a key needs the key removed in the version's pull request, which nothing
  enforces in CI; if it is forgotten, every run after the merge is a tool failure.

### Under `--base`, report a key the running dd-dev does not know on the head as a warning

* Good, because an upgrade and its new key fit in one pull request, with nothing fetched.
* Bad, because a misspelt key can merge with only a warning; once merged it is the base's config, which is invalid
  under ADR-shared-00048, so every later run is a tool failure until someone fixes it.
* Bad, because a removed key still passes, as in the two-pull-request option.

### A key in the config that states the lowest dd-dev version it needs; an older dd-dev skips checking the config

* Good, because an upgrade and its new key fit in one pull request, and a newer dd-dev still checks the key.
* Bad, because it adds a key and version comparison to every run.
* Bad, because the stated version is written by the pull request it excuses, so a wrong value turns off the check for
  any key.

## More Information

Session of 2026-12-01. ADR-shared-00048 had left the question to the first key. Claude listed three options (two pull
requests; unknown head keys as warnings; a minimum version in the config) and recommended two pull requests;
@pigfoot chose them, and a fresh-context review found the removed-key case. That text was accepted by @pigfoot and
then, before the file was committed, @pigfoot asked whether two pull requests were really needed. Claude proposed
running the head's version through `npx` with a new `check-config` command; @pigfoot chose it. A fresh-context review
found that this hands the `checks: write` token to code a pull request names; Claude confirmed it from the CI template
and recommended going back to two pull requests. @pigfoot asked for a better way; Claude found that the registry keeps
custom `package.json` fields and that Zod can read JSON Schema, measured the bundle cost, and recommended fetching the
published schema with a checker of its own; @pigfoot chose it. A further fresh-context review found that ignoring
keywords outside the subset, Zod's dropped refinements and unversioned glob rules let a config the new version rejects
merge, that Zod's default output does not fit the subset, and the `npm_config_*` path in local runs; Claude
reproduced the Zod findings and made the subset enforced at build time and failing closed when fetched. The file was
rewritten in place each time, with its status back to proposed. The field name, the subset, the single checker, the
time-out, the first-release rule and the hint were proposed by Claude when drafting.

## Revisit when

* A config key needs a rule that the subset cannot express.
* A registry outage often blocks pull requests that change the version.

## Revisions

* r1, 2026-12-01, initial. Proposed by Claude; accepted by @pigfoot on 2026-12-01.
* r2, 2026-12-04, editorial: adds `depends-on` (ADR-shared-00055), from the ADRs the decision text mentions and
  the premises decided by @pigfoot on 2026-12-04.
