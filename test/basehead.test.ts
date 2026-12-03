import { afterEach, describe, expect, test } from "bun:test";
import { loadRepository } from "../src/load.ts";
import { baseHeadRules, type Change } from "../src/rules/basehead.ts";
import { brief, makeRepo, type Repo, SPEC } from "./helpers.ts";

/* Base and head are copies of test/fixtures/valid; IDs are built at run time (validator spec, Acceptance 7). */
const bhv = (n: number): string => ["BHV", "sample", String(n).padStart(3, "0")].join("-");
const SPEC_ONLY: Change[] = [{ status: "M", path: SPEC }];

let base: Repo;
let head: Repo;
afterEach(() => {
  base?.cleanup();
  head?.cleanup();
});

function run(change: Change[], rule?: string): string[] {
  const findings = baseHeadRules(loadRepository(base.root), loadRepository(head.root), change);
  return brief(findings.filter((f) => !rule || f.rule === rule));
}

/** The head's own errors, to check a behaviour's Given that the head passes `dd-dev validate`. */
const headErrors = (): string[] => brief(head.findings().filter((f) => f.severity === "error"));

/** "file:line:column" of a rule's findings, so a test sees which `decisions` entry a finding points at. */
function at(change: Change[], rule: string): string[] {
  return baseHeadRules(loadRepository(base.root), loadRepository(head.root), change)
    .filter((f) => f.rule === rule)
    .map((f) => `${f.file}:${f.line}:${f.column}`);
}

/** Line 4, column of the entry `id` in the `decisions` list of `file` in the head. */
const entry = (file: string, id: string): string => `${file}:4:${head.read(file).split("\n")[3]!.indexOf(id) + 1}`;

function setup(): void {
  base = makeRepo();
  head = makeRepo();
}

/** Supersede ADR-shared-0000<n> in the head by a new accepted ADR-shared-00003, moving it to the archive. */
function supersedeInHead(n: 1 | 2): Change[] {
  const old = `docs/adrs/shared-0000${n}-${n === 1 ? "first" : "second"}.md`;
  const moved = old.replace("docs/adrs/", "docs/adrs/superseded/");
  head.write("docs/adrs/shared-00003-third.md", head.read(old)
    .replaceAll(`ADR-shared-0000${n}`, "ADR-shared-00003")
    .replace(/title: "[^"]*"/, 'title: "Use a third rule"')
    .replace(/^# ADR-shared-00003: .*$/m, "# ADR-shared-00003: Use a third rule"));
  head.write(moved, head.read(old).replace("status: accepted", "status: superseded").replace("superseded-by: null", "superseded-by: ADR-shared-00003"));
  head.remove(old);
  head.writeIndex();
  return [
    { status: "D", path: old },
    { status: "A", path: moved },
    { status: "A", path: "docs/adrs/shared-00003-third.md" },
    { status: "M", path: "docs/adrs/index.md" },
  ];
}

const newBehaviour = (status: string): string =>
  `\n### ${bhv(4)}: Says goodbye\n\n- Status: ${status}\n- Given: a user\n- When: the user closes the app\n- Then: the app says goodbye\n`;

describe("unchanged behaviours", () => {
  test("no findings when base and head are equal", () => {
    setup();
    expect(run(SPEC_ONLY)).toEqual([]);
  });
});

describe("DDV-BHV-008 a new behaviour starts planned", () => {
  test("a new planned behaviour is fine", () => {
    setup();
    head.write(SPEC, head.read(SPEC) + newBehaviour("planned"));
    expect(run(SPEC_ONLY)).toEqual([]);
  });
  test("BHV-validator-135: a new active behaviour", () => {
    setup();
    head.write(SPEC, head.read(SPEC) + newBehaviour("active"));
    expect(run(SPEC_ONLY, "DDV-BHV-008")).toEqual([`DDV-BHV-008 error ${SPEC}:37`]);
  });
});

describe("DDV-BHV-009 changed text goes back to planned", () => {
  test("BHV-validator-136: an active behaviour whose Given changed", () => {
    setup();
    head.edit(SPEC, "- Given: a user named Ada", "- Given: a user named Grace");
    expect(run(SPEC_ONLY, "DDV-BHV-009")).toEqual([`DDV-BHV-009 error ${SPEC}:16`]);
  });
  test("changed text with the status set back to planned is fine", () => {
    setup();
    head.edit(SPEC, "- Status: active\n- Given: a user named Ada", "- Status: planned\n- Given: a user named Grace");
    expect(run(SPEC_ONLY)).toEqual([]);
  });
  test("BHV-validator-137: a new title, white space and continuation lines are not a change", () => {
    setup();
    head.edit(SPEC, `### ${bhv(1)}: Greets a named user`, `### ${bhv(1)}: Greets the user by name`);
    head.edit(SPEC, "- Given: a user named Ada", "- Given: a user   named\n  Ada");
    expect(run(SPEC_ONLY)).toEqual([]);
  });
});

describe("DDV-BHV-010 activating keeps the text and touches a citing test", () => {
  const activate = (): void => head.edit(SPEC, "- Status: planned", "- Status: active");
  test("BHV-validator-138: activated with a new test that cites it", () => {
    setup();
    activate();
    head.write("test/french.txt", `${bhv(2)}\n`);
    expect(run([...SPEC_ONLY, { status: "A", path: "test/french.txt" }])).toEqual([]);
  });
  test("BHV-validator-139: activated with a modified test that cites it", () => {
    setup();
    activate();
    head.write("test/greeting.txt", `${head.read("test/greeting.txt")}// and ${bhv(2)}\n`);
    expect(run([...SPEC_ONLY, { status: "M", path: "test/greeting.txt" }])).toEqual([]);
  });
  test("BHV-validator-140: activated without a changed test", () => {
    setup();
    activate();
    head.write("test/french.txt", `${bhv(2)}\n`);
    expect(run(SPEC_ONLY, "DDV-BHV-010")).toEqual([`DDV-BHV-010 error ${SPEC}:23`]);
  });
  test("BHV-validator-141: activated with a changed test that does not cite it", () => {
    setup();
    activate();
    head.write("test/other.txt", "nothing\n");
    expect(run([...SPEC_ONLY, { status: "A", path: "test/other.txt" }], "DDV-BHV-010")).toEqual([`DDV-BHV-010 error ${SPEC}:23`]);
  });
  test("BHV-validator-142: activated with changed text", () => {
    setup();
    activate();
    head.edit(SPEC, '- Then: the app shows "Bonjour"', '- Then: the app shows "Salut"');
    head.write("test/french.txt", `${bhv(2)}\n`);
    expect(run([...SPEC_ONLY, { status: "A", path: "test/french.txt" }], "DDV-BHV-010")).toEqual([`DDV-BHV-010 error ${SPEC}:23`]);
  });
});

describe("DDV-BHV-011 leaving active is a docs-only change", () => {
  test("BHV-validator-143: active to planned in a change to the spec only is fine", () => {
    setup();
    head.edit(SPEC, "- Status: active", "- Status: planned");
    expect(run(SPEC_ONLY)).toEqual([]);
  });
  test("BHV-validator-143: active to retired in a change to the spec only is fine", () => {
    setup();
    head.edit(SPEC, "- Status: active", "- Status: retired: no longer wanted");
    expect(run(SPEC_ONLY)).toEqual([]);
  });
  test("BHV-validator-144: active to planned in a change that also touches a test", () => {
    setup();
    head.edit(SPEC, "- Status: active", "- Status: planned");
    expect(run([...SPEC_ONLY, { status: "M", path: "test/greeting.txt" }], "DDV-BHV-011")).toEqual([`DDV-BHV-011 error ${SPEC}:16`]);
  });
  test("BHV-validator-145: a deleted source file counts as a change outside docs", () => {
    setup();
    head.edit(SPEC, "- Status: active", "- Status: planned");
    expect(run([...SPEC_ONLY, { status: "D", path: "src/greet.ts" }], "DDV-BHV-011")).toEqual([`DDV-BHV-011 error ${SPEC}:16`]);
  });
});

describe("DDV-BHV-012 nothing disappears and retired stays", () => {
  test("BHV-validator-146: a deleted behaviour", () => {
    setup();
    head.write(SPEC, head.read(SPEC).replace(/\n### [^\n]*Greets with the time of day[\s\S]*$/, "\n"));
    expect(run(SPEC_ONLY, "DDV-BHV-012")).toEqual([`DDV-BHV-012 error ${SPEC}:1`]);
  });
  test("BHV-validator-147: a deleted spec", () => {
    setup();
    head.remove("docs/specs/sample");
    expect(run([{ status: "D", path: SPEC }], "DDV-BHV-012")).toEqual([
      `DDV-BHV-012 error ${SPEC}:1`, `DDV-BHV-012 error ${SPEC}:1`, `DDV-BHV-012 error ${SPEC}:1`,
    ]);
  });
  test("BHV-validator-148: a retired behaviour's reason changed", () => {
    setup();
    head.edit(SPEC, "retired: replaced by a fixed greeting", "retired: dropped");
    expect(run(SPEC_ONLY, "DDV-BHV-012")).toEqual([`DDV-BHV-012 error ${SPEC}:30`]);
  });
  test("BHV-validator-149: a retired behaviour's text changed", () => {
    setup();
    head.edit(SPEC, '- Then: it shows "Good morning"', '- Then: it shows "Morning"');
    expect(run(SPEC_ONLY, "DDV-BHV-012")).toEqual([`DDV-BHV-012 error ${SPEC}:30`]);
  });
  test("BHV-validator-178: moving a behaviour within its spec is not a change", () => {
    setup();
    const text = head.read(SPEC);
    const block = text.slice(text.indexOf(`### ${bhv(3)}`));
    head.write(SPEC, text.replace(block, "").replace("## Behaviour\n\n", `## Behaviour\n\n${block.trimEnd()}\n\n`));
    expect(run(SPEC_ONLY)).toEqual([]);
  });
});

describe("DDV-SPEC-008 no new citation of a superseded ADR", () => {
  test("BHV-validator-234: a superseded ADR that the change adds to a spec", () => {
    setup();
    const change = supersedeInHead(2);
    head.edit(SPEC, "decisions: [ADR-shared-00001]", "decisions: [ADR-shared-00001, ADR-shared-00002]");
    expect(headErrors()).toEqual([]);
    expect(at([...change, ...SPEC_ONLY], "DDV-SPEC-008")).toEqual([entry(SPEC, "ADR-shared-00002")]);
  });
  test("BHV-validator-235: a superseded citation the base already had", () => {
    setup();
    const change = supersedeInHead(1);
    expect(headErrors()).toEqual([]);
    expect(run(change, "DDV-SPEC-008")).toEqual([]);
  });
  test("BHV-validator-236: every superseded citation of a new spec is new", () => {
    setup();
    const change = supersedeInHead(1);
    const other = "docs/specs/other/spec.md";
    head.write(other, '---\ntitle: "Other"\nowner: "@alice"\ndecisions: [ADR-shared-00001]\n---\n\n# Other\n\n## Choices\n\n- Format: ADR-shared-00001.\n');
    expect(headErrors()).toEqual([]);
    expect(at([...change, { status: "A", path: other }], "DDV-SPEC-008")).toEqual([entry(other, "ADR-shared-00001")]);
  });
  test("BHV-validator-237: a renamed spec counts as new", () => {
    setup();
    const change = supersedeInHead(1);
    const renamed = "docs/specs/renamed/spec.md";
    head.write(renamed, head.read(SPEC).replaceAll("BHV-sample", "BHV-renamed"));
    head.remove("docs/specs/sample");
    for (const f of ["test/greeting.txt", "docs/tasks/2026-11-29-french-greeting.md"]) head.write(f, head.read(f).replaceAll("BHV-sample", "BHV-renamed"));
    expect(headErrors()).toEqual([]);
    expect(at([...change, { status: "D", path: SPEC }, { status: "A", path: renamed }], "DDV-SPEC-008")).toEqual([entry(renamed, "ADR-shared-00001")]);
  });
  test("BHV-validator-239: every superseded citation is new when the base spec does not parse", () => {
    setup();
    base.edit(SPEC, 'owner: "@alice"', 'owner: ["@alice"');
    const change = supersedeInHead(1);
    expect(headErrors()).toEqual([]);
    expect(at([...change, ...SPEC_ONLY], "DDV-SPEC-008")).toEqual([entry(SPEC, "ADR-shared-00001")]);
  });
  test("BHV-validator-240: a head spec whose front matter does not parse is skipped", () => {
    setup();
    const change = supersedeInHead(2);
    head.edit(SPEC, "decisions: [ADR-shared-00001]", "decisions: [ADR-shared-00001, ADR-shared-00002]");
    expect(run([...change, ...SPEC_ONLY], "DDV-SPEC-008")).toEqual([`DDV-SPEC-008 error ${SPEC}:4`]);
    head.edit(SPEC, 'owner: "@alice"', 'owner: ["@alice"');
    expect(run([...change, ...SPEC_ONLY], "DDV-SPEC-008")).toEqual([]);
  });
});

describe("DDV-SPEC-009 a changed spec cites no ADR with a proposed follow-up", () => {
  /** A proposed ADR-shared-0000<n> in `repo` that follows from ADR-shared-00001, with the index regenerated. */
  function followUp(repo: Repo, n: number, status = "proposed"): string {
    const path = `docs/adrs/shared-0000${n}-follow-up.md`;
    repo.write(path, repo.read("docs/adrs/shared-00002-second.md")
      .replaceAll("ADR-shared-00002", `ADR-shared-0000${n}`)
      .replace(/title: "[^"]*"/, `title: "Follow up ${n}"`)
      .replace(/^# ADR-shared-0000\d: .*$/m, `# ADR-shared-0000${n}: Follow up ${n}`)
      .replace("status: accepted", `status: ${status}`)
      .replace("superseded-by: null\n", "superseded-by: null\nfollows-from: [ADR-shared-00001]\n"));
    repo.writeIndex();
    return path;
  }
  const retitle = (): void => head.edit(SPEC, "\n# Sample\n", "\n# Sample capability\n");
  const messages = (change: Change[]): string[] =>
    baseHeadRules(loadRepository(base.root), loadRepository(head.root), change).filter((f) => f.rule === "DDV-SPEC-009").map((f) => f.message);

  test("BHV-validator-246: a modified spec that cites an ADR with a proposed follow-up", () => {
    setup();
    followUp(base, 3);
    followUp(head, 3);
    retitle();
    expect(headErrors()).toEqual([]);
    expect(at(SPEC_ONLY, "DDV-SPEC-009")).toEqual([entry(SPEC, "ADR-shared-00001")]);
    expect(messages(SPEC_ONLY)[0]).toContain("ADR-shared-00003");
    expect(run(SPEC_ONLY, "DDV-SPEC-009")).toEqual([`DDV-SPEC-009 warning ${SPEC}:4`]);
  });
  test("BHV-validator-247: an added spec that cites an ADR with a proposed follow-up", () => {
    setup();
    followUp(base, 3);
    followUp(head, 3);
    const other = "docs/specs/other/spec.md";
    head.write(other, '---\ntitle: "Other"\nowner: "@alice"\ndecisions: [ADR-shared-00001]\n---\n\n# Other\n\n## Choices\n\n- Format: ADR-shared-00001.\n');
    const change: Change[] = [{ status: "A", path: other }];
    expect(headErrors()).toEqual([]);
    expect(at(change, "DDV-SPEC-009")).toEqual([entry(other, "ADR-shared-00001")]);
    expect(messages(change)[0]).toContain("ADR-shared-00003");
    expect(run(change, "DDV-SPEC-009")).toEqual([`DDV-SPEC-009 warning ${other}:4`]);
  });
  test("BHV-validator-248: every proposed follow-up is named in one finding", () => {
    setup();
    for (const r of [base, head]) {
      followUp(r, 4);
      followUp(r, 3);
    }
    retitle();
    expect(headErrors()).toEqual([]);
    expect(at(SPEC_ONLY, "DDV-SPEC-009")).toEqual([entry(SPEC, "ADR-shared-00001")]);
    expect(messages(SPEC_ONLY)[0]).toMatch(/ADR-shared-00003.*ADR-shared-00004/);
    expect(run(SPEC_ONLY, "DDV-SPEC-009")).toEqual([`DDV-SPEC-009 warning ${SPEC}:4`]);
  });
  test("BHV-validator-250: a changed spec once the follow-up is accepted", () => {
    setup();
    followUp(base, 3);
    const path = followUp(head, 3, "accepted");
    retitle();
    expect(headErrors()).toEqual([]);
    expect(run([{ status: "M", path }, { status: "M", path: "docs/adrs/index.md" }, ...SPEC_ONLY], "DDV-SPEC-009")).toEqual([]);
  });
  test("BHV-validator-251: a changed spec once the follow-up is rejected", () => {
    setup();
    const path = followUp(base, 3);
    const moved = followUp(head, 3, "rejected");
    const rejected = moved.replace("docs/adrs/", "docs/adrs/rejected/");
    head.write(rejected, head.read(moved));
    head.remove(moved);
    head.writeIndex();
    retitle();
    expect(headErrors()).toEqual([]);
    const change: Change[] = [{ status: "D", path }, { status: "A", path: rejected }, { status: "M", path: "docs/adrs/index.md" }, ...SPEC_ONLY];
    expect(run(change, "DDV-SPEC-009")).toEqual([]);
  });
  test("BHV-validator-252: a changed spec whose front matter does not parse is skipped", () => {
    setup();
    followUp(base, 3);
    followUp(head, 3);
    retitle();
    expect(run(SPEC_ONLY, "DDV-SPEC-009")).toEqual([`DDV-SPEC-009 warning ${SPEC}:4`]);
    head.edit(SPEC, 'owner: "@alice"', 'owner: ["@alice"');
    expect(run(SPEC_ONLY, "DDV-SPEC-009")).toEqual([]);
  });
  test("BHV-validator-253: the rule does not run without --base", () => {
    setup();
    followUp(head, 3);
    expect(head.findings().filter((f) => f.rule === "DDV-SPEC-009")).toEqual([]);
  });
});
