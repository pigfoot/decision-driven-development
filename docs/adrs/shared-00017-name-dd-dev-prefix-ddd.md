---
id: ADR-shared-00017
title: "Publish the package as @decision-driven/dd-dev, with the dd-dev command and the ddd- skill prefix"
status: accepted
scope: shared
applies-to: ["package.json", "src/init/skills/**", "src/init/templates/**", ".agents/skills/**"]
decision-makers: ["@pigfoot"]
revision: 1
superseded-by: null
---

# ADR-shared-00017: Publish the package as @decision-driven/dd-dev, with the dd-dev command and the ddd- skill prefix

## Context and Problem Statement

The method is Decision-Driven Development. "DDD" usually means Domain-Driven Design, the npm names `ddd` and `settled` are taken, and skills share `.agents/skills/` with other tools. The toolkit needs a package name people install, a command name they type, and a prefix that marks its skills.

The first choice, the unscoped package `dd-dev`, was free on npm but could not be published: on 2026-11-30 the registry refused it with E403, "Package name too similar to existing package d3-dsv". npm documents only a check for names that match after removing punctuation (`dd-dev` and `d3-dsv` do not), so a short unscoped name cannot be known to pass before it is published. The scope `@dd-dev` belongs to another npm account.

## Decision Drivers

* Can be published: a name npm accepts, known before the release.
* Short to type where people type it: the command and the skill names (author).
* Owned by the project, not by one person, so other maintainers can be added.
* The skill prefix must mark which skills belong to the toolkit.

## Considered Options

* `@decision-driven/dd-dev`, command `dd-dev`, prefix `ddd-`
* `dd-dev`, unscoped
* `@pigfoot/dd-dev`
* `decision-driven-dev`, unscoped
* `settled`
* `@<author>/ddd`

## Decision Outcome

Chosen option: "`@decision-driven/dd-dev`, command `dd-dev`, prefix `ddd-`", because a scope the project owns can always be published, the npm organization `decision-driven` matches the repository's name and can take more maintainers and packages, and the command people type stays `dd-dev`.

* Package: `@decision-driven/dd-dev`, in the npm organization `decision-driven`. It is run as `npx @decision-driven/dd-dev@<version>`.
* Command: the package's only binary is `dd-dev`, so a global install or a project dependency runs `dd-dev`.
* Skills: `ddd-explore`, `ddd-decide`, `ddd-spec`, `ddd-build`, `ddd-review`.

### Consequences

* Good, because publishing does not depend on npm's undocumented similarity check.
* Good, because ownership can be shared through the organization.
* Bad, because `npx @decision-driven/dd-dev init` is longer to type than an unscoped name; `AGENTS.md` and the skills carry the full command, so agents type it, not people.
* Bad, because package name, command and skill prefix differ.
* Bad, because "DDD" collides with Domain-Driven Design; the README and skills spell out the full name at first use.

### Confirmation

`npm view @decision-driven/dd-dev` lists the published versions. The init spec states the command `AGENTS.md` and the skills run, and its tests check it.

## Pros and Cons of the Options

### `dd-dev`, unscoped

* Good, because short, in the style of EGM, and needs no scope.
* Bad, because the npm registry refused to publish it (E403, too similar to `d3-dsv`).
* Bad, because an exception would need npm support, with no documented process or time frame.

### `@pigfoot/dd-dev`

* Good, because it was this ADR's fallback, npm suggested it, and the scope already existed.
* Bad, because the package belongs to one person's account, so moving it to a team later means a new name in every adopter's `AGENTS.md`.

### `decision-driven-dev`, unscoped

* Good, because self-explanatory and needs no scope.
* Bad, because long, and whether npm's similarity check accepts it is known only by publishing.

### `settled`

* Good, because names the outcome (settled questions stay settled).
* Bad, because not intuitive (author); the unscoped npm name is taken.

### `@<author>/ddd`

* Good, because matches the DDD acronym.
* Bad, because tied to one person's scope, and `ddd` collides with Domain-Driven Design.

## More Information

The name `dd-dev` and the prefix `ddd-` were decided by the author in the explore session (2026-11-28); background in the [concept brief](../designs/dd-dev/concepts_brief.md). After npm refused `dd-dev`, Claude proposed the options above with `@decision-driven/dd-dev` as its recommendation, and @pigfoot chose it on 2026-11-30 and created the npm organization `decision-driven`. Sources: [npm's package name rules](https://blog.npmjs.org/post/168978377570/new-package-moniker-rules).

## Revisit when

The project moves to another registry, or npm documents a way to publish the unscoped name.

## Revisions

* r1, 2026-11-28, initial. Accepted by @pigfoot on 2026-11-28 by direct commit to `main`, before a PR flow existed; edited on 2026-11-30 before the first npm publish, when npm refused `dd-dev`: package name changed to `@decision-driven/dd-dev` by @pigfoot.
