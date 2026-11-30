---
title: "Pilot: state validator rules DDV-ADR-001 to -003 with behaviours as examples"
owner: "@pigfoot"
behaviours: [BHV-validator-001, BHV-validator-002, BHV-validator-003, BHV-validator-004, BHV-validator-005,
  BHV-validator-006, BHV-validator-007, BHV-validator-008, BHV-validator-009, BHV-validator-010, BHV-validator-011,
  BHV-validator-012, BHV-validator-013, BHV-validator-014, BHV-validator-015, BHV-validator-016]
---

# Pilot: state validator rules DDV-ADR-001 to -003 with behaviours as examples

The first batch of converting `docs/specs/validator/spec.md` to the structure of ADR-shared-00036: each rule under
its own heading, with one behaviour per condition that can fail on its own, cited by tests whose names start with the
IDs. The pilot tries the layout and the wording on three rules before the other batches. It takes two PRs
(ADR-shared-00035).

- [ ] Spec PR: DDV-ADR-001 to -003 under their own headings with BHV-validator-001 to -016 as `planned`, with
  ADR-shared-00036. Verified by `bun run validate` and `bun run src/cli.ts validate --base origin/main .` reporting
  0 errors.
- [ ] Test PR: the tests of BHV-validator-001 to -016 start their names with the IDs, a test is added for
  BHV-validator-003 (no test asserts DDV-ADR-001 on a YAML error yet), and the behaviours become `active`; the PR
  moves this file to `docs/tasks/archive/`. Verified by `bun test` and `validate --base origin/main` reporting 0
  errors, and `bun test -t BHV-validator-003` running one test.

## Next batches

Not part of this change; each batch gets its own task file in its spec PR, which carries this list on together with
what the pilot taught.

- DDV-ADR-004 to DDV-ADR-013.
- DDV-REF, DDV-SPEC and DDV-IDX rules.
- DDV-BHV and DDV-TASK rules, including the base/head rules.
- Commands, flags, exit codes and output; the `--base` and file-set cases of Acceptance 8.
- Edge cases: each one either moves under the rule it refines or becomes a behaviour outside a rule.
- Last: the Rules table shrinks to ID, severity and title; decide with @pigfoot whether Acceptance requires every rule
  to have a behaviour.
