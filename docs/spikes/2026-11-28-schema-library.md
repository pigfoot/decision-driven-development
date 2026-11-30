# Spike: schema library and YAML parser for front matter, verdicts and config

- Date: 2026-11-28
- Method: official docs, npm registry and source; local measurements on Node 26.13.1 and Bun 1.4.5 with each
  library bundled (`bun build --minify --target=node`), in a scratch folder outside this repository.
- Tags: [V] official doc, source or registry; [L] measured locally; [S] secondary; [I] inference.
- Related decisions: ADR-shared-00001 (front matter), ADR-shared-00019 (TypeScript, Bun, also runs under Node).

## Requirements

R1 runs on Node LTS and Bun; R2 TypeScript types inferred from the schema; R3 exports JSON Schema (editors,
other-language tools, a published `schema.json`); R4 reports every violation with a precise field path (the
validator reports all errors in one run; YAML line numbers come from the YAML parser); R5 small footprint for a
`bunx` / `npx` CLI; R6 maturity (maintenance, downloads, major-version churn, licence); R7 Standard Schema support.

## Comparison (registry figures from 2026-11-28)

| | Zod | Valibot (+ to-json-schema) | ArkType | TypeBox | Ajv (+ json-schema-to-ts) | Effect Schema |
| --- | --- | --- | --- | --- | --- | --- |
| Version | 4.6.7 | 1.5.0 / 1.8.0 | 2.2.10 (3.0.0-rc.12 on `next`) | `typebox` 1.4.7 | 8.20.0 / 3.1.1 | `effect` 4.1.7 |
| Licence | MIT | MIT | MIT | MIT | MIT | MIT |
| Weekly downloads | 438M | 33M / 8.8M | 3.0M | 16M (old name 158M) | 508M / 64M | 66M |
| Tarball | 1.14 MB | 189 KB + 30 KB | ~0.35 MB + deps | 274 KB | 1.0 MB + deps | 12.3 MB |
| Validate-only bundle, gzip [L] | 24.8 KB (`zod/mini` 7.1 KB) | 2.3 KB | 48.2 KB | 34.4 KB | 40.6 KB | 28.5 KB |
| Added start-up time [L] | not measurable | not measurable | +59 ms | not measurable | +22 ms | not measurable |
| R3 JSON Schema | built in (`z.toJSONSchema`, draft 2020-12 default) | official package (draft-07 default) | built in | the schema is JSON Schema | the schema is JSON Schema | lost `pattern` in a quick test |
| R4 all errors with path [L] | yes; key array; stable codes | yes; path items need `.key` | yes | yes; unknown key reported twice; JSON Pointer | only with `allErrors: true`; JSON Pointer | yes, no codes |
| R6 churn | v4 since 2025-07 | v1 since 2025-03 | v3 in release candidate | 1.x since 2025-09 under a new name; needs TypeScript 6-7 | json-schema-to-ts last published 2024-08 | v4 since 2026-10 |
| R7 Standard Schema / Standard JSON Schema | yes / yes | yes / yes | yes / yes | example only | no / no | adapter / no |

Notes: Zod's export kept `pattern`, `enum`, the nullable `anyOf` and `additionalProperties: false` [L]; an
unknown key is reported at the parent object with the key names in `keys` [L]. Valibot collects every issue by
default and its converter output matched Zod's [V][L]. ArkType 3.0 is about to ship, so 2.x means an early
migration [V]. Ajv's docs warn against `allErrors` with untrusted input [V], which matters less for repository
files [I].

Sources: zod.dev/json-schema, zod.dev/error-formatting, valibot.dev/guides/json-schema,
github.com/open-circle/valibot (to-json-schema), registry.npmjs.org/arktype, github.com/sinclairzx81/typebox,
github.com/ajv-validator/ajv (docs/security.md), effect.website/docs/v4/schema, standardschema.dev,
github.com/eemeli/yaml (docs/03_options.md).

## YAML parser

`yaml` 2.9.1 (ISC, 312M weekly downloads): `parseDocument(src, { lineCounter, uniqueKeys: true })`, then
`doc.getIn(path, true)` for the node, `node.range[0]` for its offset and `lineCounter.linePos(offset)` for line
and column [V]. All five test issues mapped to the right line and column, with the front-matter offset added [L].
Under the default YAML 1.2 core schema an unquoted `2026-11-28` stays a string [V][L]. Avoid gray-matter (last
modified 2023-07, pins `js-yaml ^3`) [V].

The schema library only changes how its error path becomes a `getIn` path: key arrays (Zod, ArkType, Effect)
pass straight through; Valibot needs `.key`; Ajv and TypeBox need JSON Pointer decoding; a missing required key
falls back to the parent map; a Zod unknown key is found through the issue's `keys`.

## Recommendation (for a decision)

**Zod 4 (full API) with `yaml`.** Zod and Valibot tie on R2, R3, R4 and R7. Zod wins on R6 (about 13 times the
downloads, no major release since 2025-07) and has JSON Schema export and Standard JSON Schema built in. Its size
disadvantage is smaller than the `yaml` bundle itself and its start-up cost is not measurable once bundled.
Generate `schema.json` at build time; bundle dependencies into the published file so `npx` does not download
Zod's tarball.

Runner-up: Valibot, if install or bundle size becomes the main constraint (set `target: 'draft-2020-12'`).

## Still to test

1. Cold-cache `npx` / `bunx` start-up with dependencies bundled versus installed.
2. Bundles on Node 22 and 24.
3. Where duplicate keys and malformed YAML are reported (`doc.errors` positions).
4. TypeScript type-check time with the real schemas.
