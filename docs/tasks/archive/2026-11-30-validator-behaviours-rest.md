---
title: "State the rest of the validator spec with behaviours as examples"
owner: "@pigfoot"
behaviours: [BHV-validator-017, BHV-validator-018, BHV-validator-019, BHV-validator-020, BHV-validator-021,
  BHV-validator-022, BHV-validator-023, BHV-validator-024, BHV-validator-025, BHV-validator-026, BHV-validator-027,
  BHV-validator-028, BHV-validator-029, BHV-validator-030, BHV-validator-031, BHV-validator-032, BHV-validator-033,
  BHV-validator-034, BHV-validator-035, BHV-validator-036, BHV-validator-037, BHV-validator-038, BHV-validator-039,
  BHV-validator-040, BHV-validator-041, BHV-validator-042, BHV-validator-043, BHV-validator-044, BHV-validator-045,
  BHV-validator-046, BHV-validator-047, BHV-validator-048, BHV-validator-049, BHV-validator-050, BHV-validator-051,
  BHV-validator-052, BHV-validator-053, BHV-validator-054, BHV-validator-055, BHV-validator-056, BHV-validator-057,
  BHV-validator-058, BHV-validator-059, BHV-validator-060, BHV-validator-061, BHV-validator-062, BHV-validator-063,
  BHV-validator-064, BHV-validator-065, BHV-validator-066, BHV-validator-067, BHV-validator-068, BHV-validator-069,
  BHV-validator-070, BHV-validator-071, BHV-validator-072, BHV-validator-073, BHV-validator-074, BHV-validator-075,
  BHV-validator-076, BHV-validator-077, BHV-validator-078, BHV-validator-079, BHV-validator-080, BHV-validator-081,
  BHV-validator-082, BHV-validator-083, BHV-validator-084, BHV-validator-085, BHV-validator-086, BHV-validator-087,
  BHV-validator-088, BHV-validator-089, BHV-validator-090, BHV-validator-091, BHV-validator-092, BHV-validator-093,
  BHV-validator-094, BHV-validator-095, BHV-validator-096, BHV-validator-097, BHV-validator-098, BHV-validator-099,
  BHV-validator-100, BHV-validator-101, BHV-validator-102, BHV-validator-103, BHV-validator-104, BHV-validator-105,
  BHV-validator-106, BHV-validator-107, BHV-validator-108, BHV-validator-109, BHV-validator-110, BHV-validator-111,
  BHV-validator-112, BHV-validator-113, BHV-validator-114, BHV-validator-115, BHV-validator-116, BHV-validator-117,
  BHV-validator-118, BHV-validator-119, BHV-validator-120, BHV-validator-121, BHV-validator-122, BHV-validator-123,
  BHV-validator-124, BHV-validator-125, BHV-validator-126, BHV-validator-127, BHV-validator-128, BHV-validator-129,
  BHV-validator-130, BHV-validator-131, BHV-validator-132, BHV-validator-133, BHV-validator-134, BHV-validator-135,
  BHV-validator-136, BHV-validator-137, BHV-validator-138, BHV-validator-139, BHV-validator-140, BHV-validator-141,
  BHV-validator-142, BHV-validator-143, BHV-validator-144, BHV-validator-145, BHV-validator-146, BHV-validator-147,
  BHV-validator-148, BHV-validator-149, BHV-validator-150, BHV-validator-151, BHV-validator-152, BHV-validator-153,
  BHV-validator-154, BHV-validator-155, BHV-validator-156, BHV-validator-157, BHV-validator-158, BHV-validator-159,
  BHV-validator-160, BHV-validator-161, BHV-validator-162, BHV-validator-163, BHV-validator-164, BHV-validator-165,
  BHV-validator-166, BHV-validator-167, BHV-validator-168, BHV-validator-169, BHV-validator-170, BHV-validator-171,
  BHV-validator-172, BHV-validator-173, BHV-validator-174, BHV-validator-175, BHV-validator-176, BHV-validator-177,
  BHV-validator-178]
---

# State the rest of the validator spec with behaviours as examples

The second and last batch of converting `docs/specs/validator/spec.md` to the structure of ADR-shared-00036, after the
pilot (`docs/tasks/archive/2026-11-30-validator-behaviours-pilot.md`). Every remaining rule moves under its own
heading, the Rules table becomes an index, and commands, flags, exit codes and edge cases get behaviours under their
own headings: BHV-validator-017 to -178, one per condition that can fail on its own. It takes two PRs
(ADR-shared-00035).

Left out on purpose: conditions that no test checks today (the git time-out among them), and cases that the tests
observe only through internal values (the file list of `repositoryFiles`, the change list of `loadBase`, a missing
git found by `execGit`). They can be added later as new behaviours.

- [ ] Spec PR: the rule headings, the index table and BHV-validator-017 to -178 as `planned`. Verified by
  `bun run validate` and `bun run src/cli.ts validate --base origin/main .` reporting 0 errors.
- [ ] Test PR: the tests start their names with the IDs they prove; new tests check each kind of invalid
  `applies-to` entry through `dd-dev validate`, and the git version and git failure cases through `validate`; the
  behaviours become `active`; the PR moves this file to `docs/tasks/archive/`. Verified by `bun test` and
  `validate --base origin/main` reporting 0 errors.
