---
id: ADR-shared-00027
title: "License the toolkit under Apache-2.0"
status: accepted
scope: shared
applies-to: ["LICENSE", "package.json"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00027: License the toolkit under Apache-2.0

## Context and Problem Statement

The repository is public, and without a licence nobody may legally use, change or redistribute it. The toolkit is
meant for anyone to adopt, inside companies and in open source. It plans to borrow review-lens prompts from the
Elephant-Goldfish Model (EGM), which is licensed under Apache-2.0 (ADR-shared-00018 and the concept brief).

## Decision Drivers

* Anyone, including companies, may use, change and redistribute the toolkit.
* Contributors and adopters get clear patent terms.
* Borrowed Apache-2.0 material must be easy to include with attribution.

## Considered Options

* Apache-2.0
* MIT

## Decision Outcome

Chosen option: "Apache-2.0", because it is as permissive as MIT for adopters, adds an explicit patent grant from
contributors, and matches the licence of the EGM material the toolkit plans to borrow.

The official licence text is in `LICENSE` and `package.json` declares `"license": "Apache-2.0"`. Borrowed
material keeps its notices; a `NOTICE` file is added when the first borrowed file arrives.

### Consequences

* Good, because companies can adopt the toolkit with clear patent terms.
* Good, because borrowed Apache-2.0 files need only their notices kept.
* Bad, because the licence text is long, and changed files carried from other Apache-2.0 projects must say they were changed.

### Confirmation

None yet. Intended: CI checks that `LICENSE` matches the official Apache-2.0 text.

## Pros and Cons of the Options

### MIT

* Good, because it is the shortest and most common permissive licence.
* Bad, because it has no explicit patent grant, and borrowing Apache-2.0 files into an MIT project still requires keeping their Apache notices.

## More Information

Decided by the author on 2026-11-28, after the repository became public.

## Revisit when

A contributor or adopter needs a licence compatible with a project that cannot accept Apache-2.0.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed.
