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

function setup(): void {
  base = makeRepo();
  head = makeRepo();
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
