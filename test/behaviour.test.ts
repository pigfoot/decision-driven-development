import { afterEach, describe, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { brief, makeRepo, type Repo, SPEC } from "./helpers.ts";

/*
 * Sample behaviours live in test/fixtures/valid; this file builds IDs at run time so that this repository's own
 * test sources cite no sample behaviour ID (validator spec, Acceptance 7).
 */
const bhv = (n: number, capability = "sample"): string => ["BHV", capability, String(n).padStart(3, "0")].join("-");
const TASK = "docs/tasks/2026-11-29-french-greeting.md";

let repo: Repo;
afterEach(() => repo?.cleanup());

function of(rule: string): string[] {
  return brief(repo.findings().filter((f) => f.rule === rule));
}

describe("baseline with behaviours and a task file", () => {
  test("the valid fixture has no findings", () => {
    repo = makeRepo();
    expect(brief(repo.findings())).toEqual([]);
  });
});

describe("DDV-BHV-001 behaviour headings", () => {
  test("BHV-validator-114: a heading without ': title'", () => {
    repo = makeRepo();
    repo.edit(SPEC, `### ${bhv(2)}: Greets`, `### ${bhv(2)} Greets`);
    expect(of("DDV-BHV-001")).toEqual([`DDV-BHV-001 error ${SPEC}:23`]);
  });
  test("BHV-validator-115: an ID that names another capability", () => {
    repo = makeRepo();
    repo.edit(SPEC, `### ${bhv(2)}:`, `### ${bhv(2, "other")}:`);
    expect(of("DDV-BHV-001")).toEqual([`DDV-BHV-001 error ${SPEC}:23`]);
  });
  test("BHV-validator-116: an ID with two digits", () => {
    repo = makeRepo();
    repo.edit(SPEC, `### ${bhv(2)}:`, `### ${bhv(2).slice(0, -1)}:`);
    expect(of("DDV-BHV-001")).toEqual([`DDV-BHV-001 error ${SPEC}:23`]);
  });
  test("BHV-validator-117: number 000 is not a behaviour number", () => {
    repo = makeRepo();
    repo.edit(SPEC, `### ${bhv(2)}:`, `### ${bhv(0)}:`);
    expect(of("DDV-BHV-001")).toEqual([`DDV-BHV-001 error ${SPEC}:23`]);
  });
  test("BHV-validator-118: a behaviour heading outside ## Behaviour", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- spec-level: internal layout.\n", `- spec-level: internal layout.\n\n### ${bhv(9)}: Misplaced\n`);
    expect(of("DDV-BHV-001")).toEqual([`DDV-BHV-001 error ${SPEC}:14`]);
  });
  test("BHV-validator-119: a heading at another level below ## is fine", () => {
    repo = makeRepo();
    repo.edit(SPEC, `### ${bhv(2)}:`, `#### ${bhv(2)}:`);
    expect(brief(repo.findings())).toEqual([]);
  });
});

describe("DDV-BHV-002 the four bullets", () => {
  test("BHV-validator-120: a missing Then", () => {
    repo = makeRepo();
    repo.edit(SPEC, '- Then: the app shows "Bonjour"\n', "");
    expect(of("DDV-BHV-002")).toEqual([`DDV-BHV-002 error ${SPEC}:23`]);
  });
  test("BHV-validator-121: Given and When in the wrong order", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- Given: a user whose language is French\n- When: the user opens the app\n",
      "- When: the user opens the app\n- Given: a user whose language is French\n");
    expect(of("DDV-BHV-002")).toEqual([`DDV-BHV-002 error ${SPEC}:23`]);
  });
  test("BHV-validator-122: an unknown status", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- Status: planned", "- Status: done");
    expect(of("DDV-BHV-002")).toEqual([`DDV-BHV-002 error ${SPEC}:25`]);
  });
  test("BHV-validator-123: retired without a reason", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- Status: retired: replaced by a fixed greeting", "- Status: retired:");
    expect(of("DDV-BHV-002")).toEqual([`DDV-BHV-002 error ${SPEC}:32`]);
  });
  test("BHV-validator-124: an empty value", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- When: the user opens the app\n- Then: the app shows \"Bonjour\"", "- When:\n- Then: the app shows \"Bonjour\"");
    expect(of("DDV-BHV-002")).toEqual([`DDV-BHV-002 error ${SPEC}:27`]);
  });
  test("BHV-validator-125: a paragraph between the heading and the bullets", () => {
    repo = makeRepo();
    repo.edit(SPEC, `### ${bhv(2)}: Greets in the user's language\n\n`, `### ${bhv(2)}: Greets in the user's language\n\nSome prose.\n\n`);
    expect(of("DDV-BHV-002")).toEqual([`DDV-BHV-002 error ${SPEC}:23`]);
  });
  test("BHV-validator-126: continuation lines and prose after the bullets are fine", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- Given: a user whose language is French\n", "- Given: a user whose language\n  is French\n");
    repo.edit(SPEC, '- Then: the app shows "Bonjour"\n', '- Then: the app shows "Bonjour"\n\nA note about this behaviour.\n');
    expect(brief(repo.findings())).toEqual([]);
  });
});

describe("DDV-BHV-003 and DDV-BHV-004 IDs", () => {
  test("BHV-validator-127: BHV-003 the same ID twice in a spec", () => {
    repo = makeRepo();
    repo.edit(SPEC, `### ${bhv(2)}:`, `### ${bhv(1)}:`);
    expect(of("DDV-BHV-003")).toEqual([`DDV-BHV-003 error ${SPEC}:23`]);
  });
  test("BHV-validator-128: BHV-004 a capability whose name ends in three digits", () => {
    repo = makeRepo();
    const spec = repo.read(SPEC).replace(/## Behaviour[\s\S]*$/, `## Behaviour\n\n### ${bhv(1, "api-404")}: Answers\n\n- Status: planned\n- Given: a request\n- When: it is sent\n- Then: it is answered\n`);
    repo.write("docs/specs/api-404/spec.md", spec);
    expect(of("DDV-BHV-004")).toEqual(["DDV-BHV-004 error docs/specs/api-404/spec.md:16"]);
  });
});

describe("DDV-BHV-005, -006 and -013 citations in test files", () => {
  test("BHV-validator-129: BHV-005 an active behaviour that no test cites", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- Status: planned", "- Status: active");
    expect(of("DDV-BHV-005")).toEqual([`DDV-BHV-005 error ${SPEC}:23`]);
  });
  test("BHV-validator-130: BHV-006 a test citing an ID no spec defines", () => {
    repo = makeRepo();
    repo.write("test/extra.txt", `ok\n  see ${bhv(7)}\n`);
    expect(brief(repo.findings())).toEqual(["DDV-BHV-006 error test/extra.txt:2"]);
    expect(repo.findings()[0]!.column).toBe(7);
  });
  test("BHV-validator-150: BHV-013 a test citing a retired behaviour is a warning", () => {
    repo = makeRepo();
    repo.write("test/extra.txt", `${bhv(3)}\n`);
    expect(brief(repo.findings())).toEqual(["DDV-BHV-013 warning test/extra.txt:1"]);
  });
  test("BHV-validator-131, BHV-validator-132: test names and folders at any depth count; other files and fixtures do not", () => {
    repo = makeRepo();
    const cite = `${bhv(7)}\n`;
    for (const p of ["packages/a/test/x.txt", "src/a.test.ts", "pkg/x_test.go", "web/a.spec.js", "tools/test_a.py", "__tests__/b.js"]) repo.write(p, cite);
    for (const p of ["src/a.ts", "test/fixtures/x.txt", "packages/a/testdata/y.txt", "docs/spec.md.txt"]) repo.write(p, cite);
    expect(of("DDV-BHV-006").map((s) => s.split(" ")[2])).toEqual([
      "__tests__/b.js:1", "packages/a/test/x.txt:1", "pkg/x_test.go:1", "src/a.test.ts:1", "tools/test_a.py:1", "web/a.spec.js:1",
    ]);
  });
  test("BHV-validator-179: BHV-005 an uncited active behaviour of a capability named tests", () => {
    repo = makeRepo();
    const spec = "docs/specs/tests/spec.md";
    repo.write(spec, repo.read(SPEC).replaceAll(bhv(1), bhv(1, "tests")).replaceAll(bhv(2), bhv(2, "tests")).replaceAll(bhv(3), bhv(3, "tests")));
    repo.remove("docs/specs/sample");
    repo.write(TASK, repo.read(TASK).replaceAll(bhv(2), bhv(2, "tests")));
    repo.remove("test/greeting.txt");
    expect(of("DDV-BHV-005")).toEqual([`DDV-BHV-005 error ${spec}:16`]);
    expect(of("DDV-BHV-013")).toEqual([]);
  });
  /** Write a citation of an undefined ID into each path; return the paths DDV-BHV-006 reports, sorted. */
  function cited(paths: string[]): string[] {
    repo = makeRepo();
    for (const p of paths) repo.write(p, `${bhv(7)}\n`);
    return of("DDV-BHV-006").map((s) => s.split(" ")[2]!.replace(/:1$/, "")).sort();
  }
  test("BHV-validator-180: test folder names compared without case", () => {
    const paths = ["Tests/a.swift", "pkg/TEST/b.txt"];
    expect(cited(paths)).toEqual([...paths].sort());
  });
  test("BHV-validator-181: test targets whose name ends in Tests", () => {
    const paths = ["CodeEditTests/a.swift", "ios/AppUITests/b.swift"];
    expect(cited(paths)).toEqual([...paths].sort());
  });
  test("BHV-validator-182: test source sets directly inside src", () => {
    const paths = [
      "app/src/test/a.kt", "app/src/androidTest/b.kt", "app/src/testDemo/c.kt", "app/src/androidTestDemoDebug/d.kt",
      "shared/src/commonTest/e.kt", "shared/src/iosArm64Test/f.kt",
    ];
    expect(cited(paths)).toEqual([...paths].sort());
  });
  test("BHV-validator-183: Django and Rust test module files", () => {
    const paths = ["blog/tests.py", "src/greet/tests.rs"];
    expect(cited(paths)).toEqual([...paths].sort());
  });
  test("BHV-validator-184: a test under docs that is not Markdown", () => {
    expect(cited(["docs/tests/test_a.py"])).toEqual(["docs/tests/test_a.py"]);
  });
  test("BHV-validator-185: folders that only look like tests", () => {
    expect(cited([
      "Sources/AppTestHelpers/a.swift", "src/app/TraceUpdatesTest/b.js", "src/testFixtures/c.java",
      "packages/react-test-renderer/d.js", "src/latest/e.ts", "Tests/Fixtures/f.swift", "tools/loadTest/g.js",
      "web/contests/h.js",
    ])).toEqual([]);
  });
  test("BHV-validator-133: a word character next to the ID means no citation", () => {
    repo = makeRepo();
    repo.write("test/extra.txt", `x${bhv(7)} ${bhv(7)}9 ${bhv(7)}_y\n`);
    expect(of("DDV-BHV-006")).toEqual([]);
  });
  test("BHV-validator-175: a test file that is not UTF-8 is skipped", () => {
    repo = makeRepo();
    writeFileSync(join(repo.root, "test", "blob.bin"), Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(bhv(7))]));
    expect(brief(repo.findings())).toEqual([]);
  });
});

describe("DDV-BHV-007 behaviour IDs in Markdown", () => {
  test("BHV-validator-134: an undefined ID in AGENTS.md", () => {
    repo = makeRepo();
    repo.write("AGENTS.md", `${repo.read("AGENTS.md")}\nSee ${bhv(8)}.\n`);
    expect(of("DDV-BHV-007")).toEqual(["DDV-BHV-007 error AGENTS.md:5"]);
  });
  test("BHV-validator-170: IDs in inline code or fenced code are examples", () => {
    repo = makeRepo();
    repo.write("AGENTS.md", `${repo.read("AGENTS.md")}\nSee \`${bhv(8)}\`.\n\n\`\`\`\n${bhv(8)}\n\`\`\`\n`);
    expect(of("DDV-BHV-007")).toEqual([]);
  });
  test("BHV-validator-176: behaviours are defined even when the spec's front matter has an error", () => {
    repo = makeRepo();
    repo.edit(SPEC, 'owner: "@alice"', "owner: [unclosed");
    repo.write("AGENTS.md", `${repo.read("AGENTS.md")}\nSee ${bhv(2)}.\n`);
    expect(of("DDV-BHV-007")).toEqual([]);
  });
});

describe("DDV-TASK rules", () => {
  test("BHV-validator-151: TASK-001 a missing owner", () => {
    repo = makeRepo();
    repo.edit(TASK, 'owner: "@alice"\n', "");
    expect(of("DDV-TASK-001")).toEqual([`DDV-TASK-001 error ${TASK}:1`]);
  });
  test("BHV-validator-152: TASK-001 no front matter", () => {
    repo = makeRepo();
    repo.write(TASK, "# French greeting\n");
    expect(of("DDV-TASK-001")).toEqual([`DDV-TASK-001 error ${TASK}:1`]);
  });
  test("BHV-validator-153, BHV-validator-154: TASK-001 an unknown key and an empty behaviours list", () => {
    repo = makeRepo();
    repo.edit(TASK, `behaviours: [${bhv(2)}]`, "behaviours: []\nstatus: open");
    expect(of("DDV-TASK-001")).toEqual([`DDV-TASK-001 error ${TASK}:4`, `DDV-TASK-001 error ${TASK}:5`]);
  });
  test("BHV-validator-155: TASK-002 a file name without a date", () => {
    repo = makeRepo();
    repo.write("docs/tasks/french.md", repo.read(TASK));
    repo.remove(TASK);
    expect(of("DDV-TASK-002")).toEqual(["DDV-TASK-002 error docs/tasks/french.md:1"]);
  });
  test("BHV-validator-156, BHV-validator-157, BHV-validator-158: TASK-002 an impossible date and a nested folder", () => {
    repo = makeRepo();
    repo.write("docs/tasks/2026-02-30-x.md", repo.read(TASK));
    repo.write("docs/tasks/sub/2026-01-01-y.md", repo.read(TASK));
    repo.write("docs/tasks/archive/sub/2026-01-01-z.md", repo.read(TASK));
    expect(of("DDV-TASK-002")).toEqual([
      "DDV-TASK-002 error docs/tasks/2026-02-30-x.md:1",
      "DDV-TASK-002 error docs/tasks/archive/sub/2026-01-01-z.md:1",
      "DDV-TASK-002 error docs/tasks/sub/2026-01-01-y.md:1",
    ]);
  });
  test("BHV-validator-159: TASK-003 a behaviour no spec defines", () => {
    repo = makeRepo();
    repo.edit(TASK, `behaviours: [${bhv(2)}]`, `behaviours: [${bhv(2)}, ${bhv(7)}]`);
    expect(of("DDV-TASK-003")).toEqual([`DDV-TASK-003 error ${TASK}:4`]);
  });
  test("BHV-validator-160: TASK-004 every behaviour is done, so the file belongs in the archive", () => {
    repo = makeRepo();
    repo.edit(TASK, `behaviours: [${bhv(2)}]`, `behaviours: [${bhv(1)}, ${bhv(3)}]`);
    repo.edit(TASK, `for ${bhv(2)} passes`, "passes");
    expect(brief(repo.findings())).toEqual([`DDV-TASK-004 warning ${TASK}:4`]);
  });
  test("BHV-validator-098: no rule reads docs/tasks/archive/", () => {
    repo = makeRepo();
    repo.write("docs/tasks/archive/2026-01-01-old.md", `# Old\n\nSee ADR-shared-00099 and ${bhv(8)}.\n`);
    expect(brief(repo.findings())).toEqual([]);
  });
});
