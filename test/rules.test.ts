import { afterEach, describe, expect, test } from "bun:test";
import { join } from "node:path";
import { validate } from "../src/validate.ts";
import { ADR1, ADR2, brief, makeRepo, type Repo, SPEC } from "./helpers.ts";

let repo: Repo;
afterEach(() => repo?.cleanup());

/** An ADR copied from ADR1 with another number, status and superseded-by. */
function adr(n: number, status: string, supersededBy: string | null): string {
  const id = `ADR-shared-0000${n}`;
  return repo
    .read(ADR1)
    .replaceAll("ADR-shared-00001", id)
    .replace("status: accepted", `status: ${status}`)
    .replace("superseded-by: null", `superseded-by: ${supersededBy ?? "null"}`);
}

/** "file:line:column" of a rule's findings, so a test sees which `decisions` entry a finding points at. */
function where(rule: string): string[] {
  return repo.findings().filter((f) => f.rule === rule).map((f) => `${f.file}:${f.line}:${f.column}`);
}

/** Line 4, column of the entry `id` in the spec's `decisions` list. */
const entry = (id: string): string => `${SPEC}:4:${repo.read(SPEC).split("\n")[3]!.indexOf(id) + 1}`;

/** Findings of one rule, as "RULE severity file:line". */
function of(rule: string): string[] {
  return brief(repo.findings().filter((f) => f.rule === rule));
}

describe("baseline", () => {
  test("the valid fixture has no findings", () => {
    repo = makeRepo();
    expect(brief(repo.findings())).toEqual([]);
  });

  test("this repository has no errors", () => {
    const result = validate(join(import.meta.dir, ".."));
    expect(brief(result.findings.filter((f) => f.severity === "error"))).toEqual([]);
  });
});

describe("DDV-ADR-001 front matter parses", () => {
  test("BHV-validator-001: missing front matter", () => {
    repo = makeRepo();
    repo.write(ADR1, repo.read(ADR1).replace(/^---[\s\S]*?\n---\n/, ""));
    expect(of("DDV-ADR-001")).toEqual([`DDV-ADR-001 error ${ADR1}:1`]);
  });
  test("BHV-validator-004: duplicate key", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'status: accepted\n', 'status: accepted\nstatus: proposed\n');
    expect(of("DDV-ADR-001")).toEqual([`DDV-ADR-001 error ${ADR1}:5`]);
  });
  test("BHV-validator-003: front matter that is not valid YAML", () => {
    repo = makeRepo();
    repo.edit(ADR1, "status: accepted", "status: [accepted");
    const found = repo.findings().filter((f) => f.rule === "DDV-ADR-001");
    expect(found.map((f) => `${f.severity} ${f.file}`)).toEqual([`error ${ADR1}`]);
    // Inside the front matter: after the opening --- (line 1), up to the closing --- (line 10).
    expect(found[0]!.line).toBeGreaterThan(1);
    expect(found[0]!.line).toBeLessThanOrEqual(10);
  });
});

describe("DDV-ADR-001 allowances", () => {
  test("BHV-validator-005: a UTF-8 byte-order mark before the front matter is allowed", () => {
    repo = makeRepo();
    repo.write(ADR1, `\uFEFF${repo.read(ADR1)}`);
    expect(brief(repo.findings())).toEqual([]);
  });
  test("BHV-validator-006: trailing spaces on the --- lines are allowed", () => {
    repo = makeRepo();
    repo.write(ADR1, repo.read(ADR1).replace(/^---\n/, "---  \n").replace("superseded-by: null\n---\n", "superseded-by: null\n--- \n"));
    expect(brief(repo.findings())).toEqual([]);
  });
});

describe("DDV-ADR-002 front matter schema", () => {
  test("BHV-validator-008: bad status value", () => {
    repo = makeRepo();
    repo.edit(ADR1, "status: accepted", "status: maybe");
    expect(of("DDV-ADR-002")).toEqual([`DDV-ADR-002 error ${ADR1}:4`]);
  });
  test("BHV-validator-009: unknown key", () => {
    repo = makeRepo();
    repo.edit(ADR1, "revision: 1\n", "revision: 1\nfoo: 1\n");
    expect(of("DDV-ADR-002")).toEqual([`DDV-ADR-002 error ${ADR1}:9`]);
  });
  test("BHV-validator-007: missing key", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'title: "Use one format"\n', "");
    expect(of("DDV-ADR-002")).toEqual([`DDV-ADR-002 error ${ADR1}:1`]);
  });
});

describe("DDV-ADR-002 follows-from (ADR-shared-00053)", () => {
  /** Give ADR2 the follows-from value `value`, and return the line it is on with its number. */
  function followsFrom(value: string): { line: number; text: string } {
    repo.edit(ADR2, "superseded-by: null\n", `superseded-by: null\nfollows-from: ${value}\n`);
    const lines = repo.read(ADR2).split("\n");
    const i = lines.findIndex((l) => l.startsWith("follows-from:"));
    return { line: i + 1, text: lines[i]! };
  }
  const where = (rule: string): string[] => repo.findings().filter((f) => f.rule === rule).map((f) => `${f.file}:${f.line}:${f.column}`);

  test("BHV-validator-241: a follows-from list that names an ADR", () => {
    repo = makeRepo();
    followsFrom("[ADR-shared-00001]");
    expect(brief(repo.findings())).toEqual([]);
  });
  test("BHV-validator-242: an empty follows-from list", () => {
    repo = makeRepo();
    const { line, text } = followsFrom("[]");
    expect(where("DDV-ADR-002")).toEqual([`${ADR2}:${line}:${text.indexOf("[") + 1}`]);
  });
  test("BHV-validator-243: a follows-from entry that is not an ADR ID", () => {
    repo = makeRepo();
    const { line, text } = followsFrom("[shared-00001]");
    expect(where("DDV-ADR-002")).toEqual([`${ADR2}:${line}:${text.indexOf("shared-00001") + 1}`]);
  });
  test("BHV-validator-244: a repeated follows-from entry", () => {
    repo = makeRepo();
    const { line, text } = followsFrom("[ADR-shared-00001, ADR-shared-00001]");
    expect(where("DDV-ADR-002")).toEqual([`${ADR2}:${line}:${text.lastIndexOf("ADR-shared-00001") + 1}`]);
  });
});

describe("DDV-ADR-002 depends-on (ADR-shared-00055)", () => {
  /** Give ADR2 the depends-on value `value`, and return the line it is on with its number. */
  function dependsOn(value: string): { line: number; text: string } {
    repo.edit(ADR2, "superseded-by: null\n", `superseded-by: null\ndepends-on: ${value}\n`);
    const lines = repo.read(ADR2).split("\n");
    const i = lines.findIndex((l) => l.startsWith("depends-on:"));
    return { line: i + 1, text: lines[i]! };
  }

  test("BHV-validator-254: a depends-on list that names an ADR", () => {
    repo = makeRepo();
    dependsOn("[ADR-shared-00001]");
    expect(brief(repo.findings())).toEqual([]);
  });
  test("BHV-validator-255: an empty depends-on list", () => {
    repo = makeRepo();
    const { line, text } = dependsOn("[]");
    expect(where("DDV-ADR-002")).toEqual([`${ADR2}:${line}:${text.indexOf("[") + 1}`]);
  });
  test("BHV-validator-256: a depends-on entry that is not an ADR ID", () => {
    repo = makeRepo();
    const { line, text } = dependsOn("[shared-00001]");
    expect(where("DDV-ADR-002")).toEqual([`${ADR2}:${line}:${text.indexOf("shared-00001") + 1}`]);
  });
  test("BHV-validator-257: a repeated depends-on entry", () => {
    repo = makeRepo();
    const { line, text } = dependsOn("[ADR-shared-00001, ADR-shared-00001]");
    expect(where("DDV-ADR-002")).toEqual([`${ADR2}:${line}:${text.lastIndexOf("ADR-shared-00001") + 1}`]);
  });
});

describe("DDV-ADR-014 decision text mentions are in depends-on (ADR-shared-00055)", () => {
  const CHOSEN = 'Chosen option: "Option A", because reason.';
  /** Make ADR2's decision text say `text` after its chosen option, and return the line of that text. */
  function decisionText(file: string, text: string): number {
    repo.edit(file, CHOSEN, `${CHOSEN}\n\n${text}`);
    return repo.read(file).split("\n").indexOf(text) + 1;
  }

  test("BHV-validator-258: a decision-text mention missing from depends-on", () => {
    repo = makeRepo();
    const line = decisionText(ADR2, "As ADR-shared-00001 says.");
    expect(where("DDV-ADR-014")).toEqual([`${ADR2}:${line}:4`]);
    expect(repo.findings().find((f) => f.rule === "DDV-ADR-014")?.message).toContain("ADR-shared-00001");
  });
  test("BHV-validator-259: a decision-text mention listed in depends-on", () => {
    repo = makeRepo();
    decisionText(ADR2, "As ADR-shared-00001 says.");
    repo.edit(ADR2, "superseded-by: null\n", "superseded-by: null\ndepends-on: [ADR-shared-00001]\n");
    expect(brief(repo.findings())).toEqual([]);
  });
  test("BHV-validator-260: mentions outside the decision text are not required", () => {
    repo = makeRepo();
    repo.edit(ADR2, "* Good, because good.", "* Good, because ADR-shared-00001 is kept.");
    expect(of("DDV-ADR-014")).toEqual([]);
  });
  test("BHV-validator-261: a predecessor, however far back, is not required", () => {
    repo = makeRepo();
    const [first, second, third] = [adr(1, "superseded", "ADR-shared-00002"), adr(2, "superseded", "ADR-shared-00003"), adr(3, "accepted", null)];
    repo.remove(ADR1);
    repo.remove(ADR2);
    repo.write("docs/adrs/superseded/shared-00001-first.md", first);
    repo.write("docs/adrs/superseded/shared-00002-first.md", second);
    repo.write("docs/adrs/shared-00003-first.md", third);
    decisionText("docs/adrs/shared-00003-first.md", "It replaces ADR-shared-00001 and ADR-shared-00002.");
    repo.writeIndex();
    expect(of("DDV-ADR-014")).toEqual([]);
  });
  test("BHV-validator-262: archived ADRs are not checked", () => {
    repo = makeRepo();
    const moved = "docs/adrs/superseded/shared-00003-first.md";
    repo.write(moved, adr(3, "superseded", "ADR-shared-00002"));
    decisionText(moved, "As ADR-shared-00001 says.");
    expect(of("DDV-ADR-014")).toEqual([]);
  });
  test("BHV-validator-263: the ADR's own ID, mentions in code and shortened IDs are ignored", () => {
    repo = makeRepo();
    decisionText(ADR2, "See `ADR-shared-00001`, and ADR-shared-00002, -00001.");
    expect(of("DDV-ADR-014")).toEqual([]);
  });
  test("BHV-validator-264: a mention of an ADR of any status is required", () => {
    repo = makeRepo();
    repo.write("docs/adrs/rejected/shared-00003-first.md", adr(3, "rejected", null));
    const line = decisionText(ADR2, "Unlike ADR-shared-00003.");
    expect(of("DDV-ADR-014")).toEqual([`DDV-ADR-014 error ${ADR2}:${line}`]);
    expect(repo.findings().find((f) => f.rule === "DDV-ADR-014")?.message).toContain("ADR-shared-00003");
  });
});

describe("DDV-ADR-003 ID, scope, file name and title", () => {
  test("BHV-validator-011: malformed ID", () => {
    repo = makeRepo();
    repo.edit(ADR1, "id: ADR-shared-00001", "id: ADR-shared-1");
    expect(of("DDV-ADR-003")).toContain(`DDV-ADR-003 error ${ADR1}:2`);
  });
  test("BHV-validator-012: scope differs from the ID", () => {
    repo = makeRepo();
    repo.edit(ADR1, "scope: shared", "scope: cache");
    expect(of("DDV-ADR-003")).toEqual([`DDV-ADR-003 error ${ADR1}:5`]);
  });
  test("BHV-validator-013: file name differs from the ID", () => {
    repo = makeRepo();
    const text = repo.read(ADR1);
    repo.remove(ADR1);
    repo.write("docs/adrs/shared-00009-first.md", text);
    expect(of("DDV-ADR-003")).toEqual(["DDV-ADR-003 error docs/adrs/shared-00009-first.md:2"]);
  });
  test("BHV-validator-014: title heading differs from the ID", () => {
    repo = makeRepo();
    repo.edit(ADR1, "# ADR-shared-00001: Use one format", "# Use one format");
    expect(of("DDV-ADR-003")).toEqual([`DDV-ADR-003 error ${ADR1}:12`]);
  });
  test("BHV-validator-015: stray file in docs/adrs", () => {
    repo = makeRepo();
    repo.write("docs/adrs/notes.md", "# Notes\n");
    expect(of("DDV-ADR-003")).toEqual(["DDV-ADR-003 error docs/adrs/notes.md:1"]);
  });
});

describe("DDV-ADR-004 unique IDs", () => {
  test("BHV-validator-053: two files with one ID", () => {
    repo = makeRepo();
    repo.write("docs/adrs/shared-00001-zcopy.md", repo.read(ADR1));
    expect(of("DDV-ADR-004")).toEqual(["DDV-ADR-004 error docs/adrs/shared-00001-zcopy.md:2"]);
  });
});

describe("DDV-ADR-005 sections in order", () => {
  test("BHV-validator-054: heading out of order", () => {
    repo = makeRepo();
    repo.edit(ADR1, "## More Information\n\nText.\n\n## Revisit when\n\nNever.\n", "## Revisit when\n\nNever.\n\n## More Information\n\nText.\n");
    expect(of("DDV-ADR-005")).toEqual([`DDV-ADR-005 error ${ADR1}:49`]);
  });
  test("BHV-validator-055: missing Confirmation", () => {
    repo = makeRepo();
    repo.edit(ADR1, "### Confirmation\n\nNone yet.\n\n", "");
    expect(of("DDV-ADR-005")).toEqual([`DDV-ADR-005 error ${ADR1}:27`]);
  });
});

describe("DDV-ADR-006 chosen option", () => {
  test("BHV-validator-056: chosen option not listed", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'Chosen option: "Option A"', 'Chosen option: "Option C"');
    expect(of("DDV-ADR-006")).toEqual([`DDV-ADR-006 error ${ADR1}:29`]);
  });
  test("BHV-validator-057: two chosen option lines", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'because reason.\n', 'because reason.\n\nChosen option: "Option B", because other.\n');
    expect(of("DDV-ADR-006")).toEqual([`DDV-ADR-006 error ${ADR1}:31`]);
  });
  test("BHV-validator-058: chosen option wrapped over two lines", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'Chosen option: "Option A", because reason.', 'Chosen option: "Option\nA", because reason.');
    expect(of("DDV-ADR-006")).toEqual([]);
  });
});

describe("DDV-ADR-007 pros and cons of rejected options", () => {
  test("BHV-validator-059: rejected option without a subsection", () => {
    repo = makeRepo();
    repo.edit(ADR1, "### Option B\n\n* Bad, because bad.\n\n", "");
    expect(of("DDV-ADR-007")).toEqual([`DDV-ADR-007 error ${ADR1}:39`]);
  });
  test("BHV-validator-060: subsection without a Bad line", () => {
    repo = makeRepo();
    repo.edit(ADR1, "* Bad, because bad.", "* Good, because fine.");
    expect(of("DDV-ADR-007")).toEqual([`DDV-ADR-007 error ${ADR1}:41`]);
  });
  test("BHV-validator-061: subsection for an option that is not listed", () => {
    repo = makeRepo();
    repo.edit(ADR1, "* Bad, because bad.\n", "* Bad, because bad.\n\n### Option Z\n\n* Bad, because odd.\n");
    expect(of("DDV-ADR-007")).toEqual([`DDV-ADR-007 error ${ADR1}:45`]);
  });
});

describe("DDV-ADR-008 decision drivers", () => {
  test("BHV-validator-062: no driver bullet", () => {
    repo = makeRepo();
    repo.edit(ADR1, "* Driver.\n", "Nothing listed.\n");
    expect(of("DDV-ADR-008")).toEqual([`DDV-ADR-008 error ${ADR1}:18`]);
  });
});

describe("DDV-ADR-009 revision count", () => {
  test("BHV-validator-063: revision does not match the Revisions lines", () => {
    repo = makeRepo();
    repo.edit(ADR1, "revision: 1", "revision: 2");
    expect(of("DDV-ADR-009")).toEqual([`DDV-ADR-009 error ${ADR1}:8`]);
  });
});

describe("DDV-ADR-010 superseded ADRs", () => {
  test("BHV-validator-064: superseded ADR outside superseded/", () => {
    repo = makeRepo();
    repo.edit(ADR1, "status: accepted", "status: superseded");
    repo.edit(ADR1, "superseded-by: null", "superseded-by: ADR-shared-00002");
    expect(of("DDV-ADR-010")).toEqual([`DDV-ADR-010 error ${ADR1}:4`]);
  });
  test("BHV-validator-065: superseded-by names a missing ADR", () => {
    repo = makeRepo();
    const text = repo.read(ADR1).replace("status: accepted", "status: superseded").replace("superseded-by: null", "superseded-by: ADR-shared-00099");
    repo.remove(ADR1);
    repo.write("docs/adrs/superseded/shared-00001-first.md", text);
    repo.edit(ADR2, "Builds on ADR-shared-00001.", "Text.");
    repo.edit(ADR2, "Builds on ADR-shared-00001.", "Text.");
    expect(of("DDV-ADR-010")).toEqual(["DDV-ADR-010 error docs/adrs/superseded/shared-00001-first.md:9"]);
  });
});

describe("DDV-ADR-010 rejected ADRs and supersede chains", () => {
  test("a rejected ADR in rejected/ is valid", () => {
    repo = makeRepo();
    repo.write("docs/adrs/rejected/shared-00003-first.md", adr(3, "rejected", null));
    repo.writeIndex();
    expect([...of("DDV-ADR-003"), ...of("DDV-ADR-010")]).toEqual([]);
  });
  test("BHV-validator-066: a rejected ADR outside rejected/", () => {
    repo = makeRepo();
    repo.write("docs/adrs/shared-00003-first.md", adr(3, "rejected", null));
    expect(of("DDV-ADR-010")).toEqual(["DDV-ADR-010 error docs/adrs/shared-00003-first.md:4"]);
  });
  test("BHV-validator-067: an accepted ADR in rejected/", () => {
    repo = makeRepo();
    repo.write("docs/adrs/rejected/shared-00003-first.md", adr(3, "accepted", null));
    expect(of("DDV-ADR-010")).toEqual(["DDV-ADR-010 error docs/adrs/rejected/shared-00003-first.md:4"]);
  });
  test("BHV-validator-068: a chain of supersedes that ends at an accepted ADR is valid", () => {
    repo = makeRepo();
    repo.write("docs/adrs/superseded/shared-00003-first.md", adr(3, "superseded", "ADR-shared-00004"));
    repo.write("docs/adrs/superseded/shared-00004-first.md", adr(4, "superseded", "ADR-shared-00002"));
    expect(of("DDV-ADR-010")).toEqual([]);
  });
  test("BHV-validator-069: a chain that ends at a proposed ADR", () => {
    repo = makeRepo();
    repo.edit(ADR2, "status: accepted", "status: proposed");
    repo.write("docs/adrs/superseded/shared-00003-first.md", adr(3, "superseded", "ADR-shared-00004"));
    repo.write("docs/adrs/superseded/shared-00004-first.md", adr(4, "superseded", "ADR-shared-00002"));
    expect(of("DDV-ADR-010")).toEqual([
      "DDV-ADR-010 error docs/adrs/superseded/shared-00003-first.md:9",
      "DDV-ADR-010 error docs/adrs/superseded/shared-00004-first.md:9",
    ]);
  });
  test("BHV-validator-070: superseded-by set to an empty string on an accepted ADR", () => {
    repo = makeRepo();
    repo.edit(ADR1, "superseded-by: null", 'superseded-by: ""');
    expect(of("DDV-ADR-010")).toEqual([`DDV-ADR-010 error ${ADR1}:9`]);
  });
  test("BHV-validator-071: a chain that loops", () => {
    repo = makeRepo();
    repo.write("docs/adrs/superseded/shared-00003-first.md", adr(3, "superseded", "ADR-shared-00004"));
    repo.write("docs/adrs/superseded/shared-00004-first.md", adr(4, "superseded", "ADR-shared-00003"));
    expect(of("DDV-ADR-010")).toEqual([
      "DDV-ADR-010 error docs/adrs/superseded/shared-00003-first.md:9",
      "DDV-ADR-010 error docs/adrs/superseded/shared-00004-first.md:9",
    ]);
  });
});

describe("DDV-ADR-011 bundled decisions", () => {
  test("BHV-validator-072: numbered decision in Decision Outcome", () => {
    repo = makeRepo();
    repo.edit(ADR1, "because reason.\n", "because reason.\n\nDecision 2: also do this.\n");
    expect(of("DDV-ADR-011")).toEqual([`DDV-ADR-011 warning ${ADR1}:31`]);
  });
});

describe("DDV-ADR-012 scope", () => {
  const BILLING = "docs/adrs/billing-00001-first.md";
  function billing(): string {
    return repo.read(ADR1).replaceAll("ADR-shared-00001", "ADR-billing-00001").replace("scope: shared", "scope: billing");
  }
  test("BHV-validator-073: a scope that names no capability", () => {
    repo = makeRepo();
    repo.write(BILLING, billing());
    expect(of("DDV-ADR-012")).toEqual([`DDV-ADR-012 warning ${BILLING}:5`]);
  });
  test("BHV-validator-074: a scope that names a capability folder", () => {
    repo = makeRepo();
    repo.write(BILLING, billing());
    repo.write("docs/specs/billing/spec.md", repo.read(SPEC));
    expect(of("DDV-ADR-012")).toEqual([]);
  });
});

describe("DDV-ADR-013 applies-to entries", () => {
  test("BHV-validator-075: an invalid entry in a flow list", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'applies-to: ["docs/**"]', 'applies-to: ["docs/**", ""]');
    expect(of("DDV-ADR-013")).toEqual([`DDV-ADR-013 error ${ADR1}:6`]);
  });
  test("BHV-validator-076: one finding per invalid entry, each at its own line", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'applies-to: ["docs/**"]', "applies-to:\n  - docs/**\n  - '**/**'\n  - 'src/cli.ts\\'");
    expect(of("DDV-ADR-013")).toEqual([`DDV-ADR-013 error ${ADR1}:8`, `DDV-ADR-013 error ${ADR1}:9`]);
  });
  test("BHV-validator-077: the message names the entry and the problem", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'applies-to: ["docs/**"]', 'applies-to: ["a**"]');
    const f = repo.findings().find((x) => x.rule === "DDV-ADR-013")!;
    expect(f.message).toContain('"a**"');
    expect(f.message).toContain("**");
    expect(f.hint).toBeDefined();
  });
  test("BHV-validator-078: an entry that is not a string is left to DDV-ADR-002", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'applies-to: ["docs/**"]', "applies-to: [42]");
    expect(of("DDV-ADR-013")).toEqual([]);
    expect(of("DDV-ADR-002")).toEqual([`DDV-ADR-002 error ${ADR1}:6`]);
  });
  test("BHV-validator-079, BHV-validator-080: a backslash inside double quotes is a YAML error, so hints point to single quotes", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'applies-to: ["docs/**"]', 'applies-to: ["app/\\[id\\]/**"]');
    expect(of("DDV-ADR-001")).toEqual([`DDV-ADR-001 error ${ADR1}:6`, `DDV-ADR-001 error ${ADR1}:6`]);
    repo.edit(ADR1, 'applies-to: ["app/\\[id\\]/**"]', 'applies-to: ["app/[id"]');
    const f = repo.findings().find((x) => x.rule === "DDV-ADR-013")!;
    expect(f.hint).toContain("single quotes");
  });
  test("BHV-validator-081: valid entries, including escapes and dot folders, give no finding", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'applies-to: ["docs/**"]', "applies-to: ['.github/**', 'app/(authed)/\\[id\\]/**', '**/a/**']");
    expect(of("DDV-ADR-013")).toEqual([]);
  });
});

describe("DDV-REF-001, DDV-REF-003 and DDV-REF-004 mentions", () => {
  test("BHV-validator-097: mention of a missing ADR", () => {
    repo = makeRepo();
    repo.write("AGENTS.md", "# AGENTS.md\n\nSee ADR-shared-00099.\n");
    expect(of("DDV-REF-001")).toEqual(["DDV-REF-001 error AGENTS.md:3"]);
  });
  test("BHV-validator-245: a follows-from entry that names no ADR", () => {
    repo = makeRepo();
    repo.edit(ADR2, "superseded-by: null\n", "superseded-by: null\nfollows-from: [ADR-shared-00099]\n");
    expect(of("DDV-REF-001")).toEqual([`DDV-REF-001 error ${ADR2}:10`]);
    expect(of("DDV-ADR-002")).toEqual([]);
  });
  test("BHV-validator-167: mentions inside code are ignored", () => {
    repo = makeRepo();
    repo.write("AGENTS.md", "# AGENTS.md\n\nUse `ADR-cache-00012`.\n\n```\nADR-cache-00013\n```\n");
    expect(of("DDV-REF-001")).toEqual([]);
  });
  test("BHV-validator-265: a depends-on entry that names no ADR", () => {
    repo = makeRepo();
    repo.edit(ADR2, "superseded-by: null\n", "superseded-by: null\ndepends-on: [ADR-shared-00099]\n");
    expect(of("DDV-REF-001")).toEqual([`DDV-REF-001 error ${ADR2}:10`]);
    expect(of("DDV-ADR-002")).toEqual([]);
  });
  test("BHV-validator-266: mentions of a superseded ADR warn outside ADRs only", () => {
    repo = makeRepo();
    const [first, third] = [adr(1, "superseded", "ADR-shared-00002"), adr(3, "accepted", null).replace("## Decision Drivers", "Builds on ADR-shared-00001.\n\n## Decision Drivers")];
    repo.remove(ADR1);
    repo.write("docs/adrs/superseded/shared-00001-first.md", first);
    repo.write("docs/adrs/shared-00003-first.md", third);
    repo.writeIndex();
    expect(of("DDV-REF-003")).toEqual(["DDV-REF-003 warning AGENTS.md:3", `DDV-REF-003 warning ${SPEC}:4`, `DDV-REF-003 warning ${SPEC}:11`]);
  });
  test("BHV-validator-267: REF-003 names the ADR at the end of a supersede chain", () => {
    repo = makeRepo();
    const [first, second, third] = [adr(1, "superseded", "ADR-shared-00002"), adr(2, "superseded", "ADR-shared-00003"), adr(3, "accepted", null)];
    repo.remove(ADR1);
    repo.remove(ADR2);
    repo.write("docs/adrs/superseded/shared-00001-first.md", first);
    repo.write("docs/adrs/superseded/shared-00002-first.md", second);
    repo.write("docs/adrs/shared-00003-first.md", third);
    repo.writeIndex();
    const atDecisions = repo.findings().filter((f) => f.rule === "DDV-REF-003" && f.file === SPEC && f.line === 4);
    expect(atDecisions.map((f) => f.message)).toEqual(["ADR-shared-00001 is superseded; the ADR in force is ADR-shared-00003."]);
  });
  test("BHV-validator-268: REF-003 names no ADR in force when the chain ends at a proposed ADR", () => {
    repo = makeRepo();
    const [first, second] = [adr(1, "superseded", "ADR-shared-00002"), repo.read(ADR2).replace("status: accepted", "status: proposed")];
    const moved = "docs/adrs/superseded/shared-00001-first.md";
    repo.remove(ADR1);
    repo.write(moved, first);
    repo.write(ADR2, second);
    repo.writeIndex();
    const atDecisions = repo.findings().filter((f) => f.rule === "DDV-REF-003" && f.file === SPEC && f.line === 4);
    expect(atDecisions.map((f) => f.message)).toEqual(["ADR-shared-00001 is superseded, and its supersede chain does not end at an accepted ADR."]);
    const line = first.split("\n").findIndex((l) => l.startsWith("superseded-by:")) + 1;
    expect(of("DDV-ADR-010")).toContain(`DDV-ADR-010 error ${moved}:${line}`);
  });

  /** ADR-shared-00001 superseded by an accepted (or `status`) ADR-shared-00003, both in place. */
  function supersedeFirstBy3(status = "accepted"): void {
    const [first, third] = [adr(1, "superseded", "ADR-shared-00003"), adr(3, status, null)];
    repo.remove(ADR1);
    repo.write("docs/adrs/superseded/shared-00001-first.md", first);
    repo.write("docs/adrs/shared-00003-first.md", third);
    repo.writeIndex();
  }
  /** Add `key: [ADR-shared-00001]` to a file's front matter; return "file:line:column" of the entry. */
  function listFirst(file: string, key: string): string {
    repo.edit(file, "revision: 1\n", `revision: 1\n${key}: [ADR-shared-00001]\n`);
    const lines = repo.read(file).split("\n");
    const i = lines.findIndex((l) => l.startsWith(`${key}:`));
    return `${file}:${i + 1}:${lines[i]!.indexOf("ADR-shared-00001") + 1}`;
  }

  test("BHV-validator-269: a depends-on entry that names a superseded ADR", () => {
    repo = makeRepo();
    supersedeFirstBy3();
    const at = listFirst(ADR2, "depends-on");
    expect(where("DDV-REF-004")).toEqual([at]);
    expect(repo.findings().find((f) => f.rule === "DDV-REF-004")?.message).toContain("ADR-shared-00003");
    expect(of("DDV-REF-003").filter((f) => f.includes(ADR2))).toEqual([]);
  });
  test("BHV-validator-270: a predecessor in depends-on does not warn", () => {
    repo = makeRepo();
    const first = adr(1, "superseded", "ADR-shared-00002");
    repo.remove(ADR1);
    repo.write("docs/adrs/superseded/shared-00001-first.md", first);
    listFirst(ADR2, "depends-on");
    expect(of("DDV-REF-004")).toEqual([]);
  });
  test("BHV-validator-271: a proposed ADR's follows-from entry that names a superseded ADR", () => {
    repo = makeRepo();
    const text = adr(4, "proposed", null);
    supersedeFirstBy3();
    const fourth = "docs/adrs/shared-00004-first.md";
    repo.write(fourth, text);
    repo.writeIndex();
    const at = listFirst(fourth, "follows-from");
    expect(where("DDV-REF-004")).toEqual([at]);
    expect(repo.findings().find((f) => f.rule === "DDV-REF-004")?.message).toContain("ADR-shared-00003");
  });
  test("BHV-validator-272: an accepted ADR's follows-from entry does not warn", () => {
    repo = makeRepo();
    const text = adr(4, "accepted", null);
    supersedeFirstBy3();
    const fourth = "docs/adrs/shared-00004-first.md";
    repo.write(fourth, text);
    repo.writeIndex();
    listFirst(fourth, "follows-from");
    expect(of("DDV-REF-004")).toEqual([]);
    expect(of("DDV-REF-003").filter((f) => f.includes(fourth))).toEqual([]);
  });
  test("BHV-validator-273: archived ADRs do not warn", () => {
    repo = makeRepo();
    const [four, five] = [adr(4, "superseded", "ADR-shared-00003").replace("Text.", "Rests on ADR-shared-00001."), adr(5, "rejected", null).replace("Text.", "Rests on ADR-shared-00001.")];
    supersedeFirstBy3();
    const archived = "docs/adrs/superseded/shared-00004-first.md";
    const rejected = "docs/adrs/rejected/shared-00005-first.md";
    repo.write(archived, four);
    repo.write(rejected, five);
    listFirst(archived, "depends-on");
    listFirst(rejected, "depends-on");
    const inArchive = (f: string) => f.includes("docs/adrs/superseded/") || f.includes("docs/adrs/rejected/");
    expect([...of("DDV-REF-004"), ...of("DDV-REF-003")].filter(inArchive)).toEqual([]);
  });
  test("BHV-validator-274: a depends-on entry names no ADR in force when the chain is broken", () => {
    repo = makeRepo();
    supersedeFirstBy3("proposed");
    const at = listFirst(ADR2, "depends-on");
    expect(where("DDV-REF-004")).toEqual([at]);
    expect(repo.findings().find((f) => f.rule === "DDV-REF-004")?.message).toContain("does not end at an accepted ADR");
    const moved = "docs/adrs/superseded/shared-00001-first.md";
    const line = repo.read(moved).split("\n").findIndex((l) => l.startsWith("superseded-by:")) + 1;
    expect(of("DDV-ADR-010")).toContain(`DDV-ADR-010 error ${moved}:${line}`);
  });
});

describe("DDV-SPEC rules", () => {
  test("BHV-validator-101: SPEC-001 missing owner", () => {
    repo = makeRepo();
    repo.edit(SPEC, 'owner: "@alice"\n', "");
    expect(of("DDV-SPEC-001")).toEqual([`DDV-SPEC-001 error ${SPEC}:1`]);
  });
  test("BHV-validator-102: SPEC-001 malformed decision ID", () => {
    repo = makeRepo();
    repo.edit(SPEC, "decisions: [ADR-shared-00001]", "decisions: [shared-1]");
    expect(of("DDV-SPEC-001")).toEqual([`DDV-SPEC-001 error ${SPEC}:4`]);
  });
  test("BHV-validator-231: SPEC-007 cites an ADR that is proposed", () => {
    repo = makeRepo();
    repo.edit(ADR1, "status: accepted", "status: proposed");
    repo.edit(SPEC, "decisions: [ADR-shared-00001]", "decisions: [ADR-shared-00002, ADR-shared-00001]");
    expect(of("DDV-SPEC-007")).toEqual([`DDV-SPEC-007 error ${SPEC}:4`]);
    expect(where("DDV-SPEC-007")).toEqual([entry("ADR-shared-00001")]);
  });
  test("BHV-validator-232: SPEC-007 cites an ADR that is rejected", () => {
    repo = makeRepo();
    const text = repo.read(ADR1).replace("status: accepted", "status: rejected");
    repo.remove(ADR1);
    repo.write("docs/adrs/rejected/shared-00001-first.md", text);
    repo.edit(SPEC, "decisions: [ADR-shared-00001]", "decisions: [ADR-shared-00002, ADR-shared-00001]");
    expect(of("DDV-SPEC-007")).toEqual([`DDV-SPEC-007 error ${SPEC}:4`]);
    expect(where("DDV-SPEC-007")).toEqual([entry("ADR-shared-00001")]);
  });
  test("BHV-validator-233: SPEC-007 accepts a cited ADR that is superseded; REF-003 warns", () => {
    repo = makeRepo();
    const text = repo.read(ADR1).replace("status: accepted", "status: superseded").replace("superseded-by: null", "superseded-by: ADR-shared-00002");
    repo.remove(ADR1);
    repo.write("docs/adrs/superseded/shared-00001-first.md", text);
    expect(of("DDV-SPEC-007")).toEqual([]);
    expect(of("DDV-REF-003")).toContain(`DDV-REF-003 warning ${SPEC}:4`);
  });
  test("BHV-validator-105: SPEC-003 design.md not linked", () => {
    repo = makeRepo();
    repo.write("docs/specs/sample/design.md", "# Design\n");
    expect(of("DDV-SPEC-003")).toEqual([`DDV-SPEC-003 error ${SPEC}:1`]);
  });
  test("BHV-validator-106: SPEC-004 Markdown directly in docs/specs", () => {
    repo = makeRepo();
    repo.write("docs/specs/notes.md", "# Notes\n");
    expect(of("DDV-SPEC-004")).toEqual(["DDV-SPEC-004 error docs/specs/notes.md:1"]);
  });
  test("BHV-validator-107: SPEC-004 capability name not kebab-case", () => {
    repo = makeRepo();
    repo.write("docs/specs/Bad_Name/spec.md", repo.read(SPEC));
    expect(of("DDV-SPEC-004")).toEqual(["DDV-SPEC-004 error docs/specs/Bad_Name/spec.md:1"]);
  });
  test("BHV-validator-108: SPEC-004 spec.md nested too deep", () => {
    repo = makeRepo();
    repo.write("docs/specs/sample/extra/spec.md", repo.read(SPEC));
    expect(of("DDV-SPEC-004")).toEqual(["DDV-SPEC-004 error docs/specs/sample/extra/spec.md:1"]);
  });
  test("BHV-validator-109: SPEC-005 missing Choices section", () => {
    repo = makeRepo();
    repo.edit(SPEC, "## Choices\n\n- Format: ADR-shared-00001.\n- spec-level: internal layout.\n", "Body.\n");
    expect(of("DDV-SPEC-005")).toEqual([`DDV-SPEC-005 error ${SPEC}:7`]);
  });
  test("BHV-validator-110: SPEC-005 choice without an ADR or spec-level", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- spec-level: internal layout.", "- internal layout.");
    expect(of("DDV-SPEC-005")).toEqual([`DDV-SPEC-005 error ${SPEC}:12`]);
  });
});

describe("DDV-SPEC-005 and DDV-SPEC-006 Choices citations", () => {
  test("BHV-validator-111: SPEC-005 spec-level: without a reason", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- spec-level: internal layout.", "- spec-level:");
    expect(of("DDV-SPEC-005")).toEqual([`DDV-SPEC-005 error ${SPEC}:12`]);
  });
  test("BHV-validator-168: SPEC-005 an ID inside inline code does not count as a citation", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- Format: ADR-shared-00001.", "- Format: `ADR-shared-00001`.");
    expect(of("DDV-SPEC-005")).toEqual([`DDV-SPEC-005 error ${SPEC}:11`]);
  });
  test("BHV-validator-112: SPEC-006 a Choices citation missing from decisions", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- Format: ADR-shared-00001.", "- Format: ADR-shared-00001 and ADR-shared-00002.");
    expect(of("DDV-SPEC-006")).toEqual([`DDV-SPEC-006 error ${SPEC}:11`]);
  });
  test("BHV-validator-113: SPEC-006 also checks nested bullets and paragraphs in Choices", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- spec-level: internal layout.\n", "- spec-level: internal layout.\n  - see ADR-shared-00002\n\nAlso ADR-shared-00002.\n");
    expect(of("DDV-SPEC-006")).toEqual([`DDV-SPEC-006 error ${SPEC}:13`, `DDV-SPEC-006 error ${SPEC}:15`]);
  });
  test("BHV-validator-169: SPEC-006 ignores IDs inside inline code", () => {
    repo = makeRepo();
    repo.edit(SPEC, "- Format: ADR-shared-00001.", "- Format: ADR-shared-00001, not `ADR-shared-00002`.");
    expect(of("DDV-SPEC-006")).toEqual([]);
  });
});

describe("DDV-IDX-001 index", () => {
  test("BHV-validator-161: stale index", () => {
    repo = makeRepo();
    repo.edit(ADR1, 'title: "Use one format"', 'title: "Use another format"');
    repo.edit(ADR1, "# ADR-shared-00001: Use one format", "# ADR-shared-00001: Use another format");
    expect(of("DDV-IDX-001")).toEqual(["DDV-IDX-001 error docs/adrs/index.md:1"]);
  });
  test("BHV-validator-162: missing index", () => {
    repo = makeRepo();
    repo.remove("docs/adrs/index.md");
    expect(of("DDV-IDX-001")).toEqual(["DDV-IDX-001 error docs/adrs/index.md:1"]);
  });
});

describe("edge cases", () => {
  test("BHV-validator-103: empty spec front matter is a finding, not a crash", () => {
    repo = makeRepo();
    repo.write(SPEC, repo.read(SPEC).replace(/^---[\s\S]*?\n---\n/, "---\n---\n"));
    expect(of("DDV-SPEC-001")).toEqual([`DDV-SPEC-001 error ${SPEC}:1`]);
  });
  test("BHV-validator-010: empty ADR front matter is a finding, not a crash", () => {
    repo = makeRepo();
    repo.write(ADR1, repo.read(ADR1).replace(/^---[\s\S]*?\n---\n/, "---\n---\n"));
    expect(of("DDV-ADR-002")).toEqual([`DDV-ADR-002 error ${ADR1}:1`]);
  });
  test("BHV-validator-016: ADR in an unexpected subfolder is reported", () => {
    repo = makeRepo();
    repo.write("docs/adrs/cache/cache-00001-rule.md", repo.read(ADR1));
    expect(of("DDV-ADR-003")).toEqual(["DDV-ADR-003 error docs/adrs/cache/cache-00001-rule.md:1"]);
  });
  test("BHV-validator-163: an empty docs/adrs/ is valid", () => {
    repo = makeRepo();
    repo.remove("docs/adrs");
    repo.remove("docs/specs");
    repo.remove("docs/tasks");
    repo.remove("test");
    repo.write("AGENTS.md", "# AGENTS.md\n");
    expect(brief(repo.findings())).toEqual([]);
  });
  test("BHV-validator-002: front matter opened but never closed is DDV-ADR-001", () => {
    repo = makeRepo();
    repo.edit(ADR1, "superseded-by: null\n---\n", "superseded-by: null\n");
    expect(of("DDV-ADR-001")).toEqual([`DDV-ADR-001 error ${ADR1}:1`]);
  });
  test("BHV-validator-164: a YAML error in an ADR makes it absent for the reference rules", () => {
    repo = makeRepo();
    repo.edit(ADR1, "status: accepted", "status: [accepted");
    expect(of("DDV-REF-001")).toContain("DDV-REF-001 error AGENTS.md:3");
  });
  test("BHV-validator-165: DDV-IDX-001 waits while an ADR has a DDV-ADR-001 finding", () => {
    repo = makeRepo();
    repo.edit(ADR1, "status: accepted", "status: [accepted");
    expect(of("DDV-IDX-001")).toEqual([]);
  });
  test("BHV-validator-166: a YAML error in a spec stops DDV-SPEC-007 and DDV-SPEC-006", () => {
    repo = makeRepo();
    repo.edit(ADR1, "status: accepted", "status: proposed");
    repo.edit(SPEC, "- Format: ADR-shared-00001.", "- Format: ADR-shared-00001 and ADR-shared-00002.");
    repo.edit(SPEC, 'owner: "@alice"', 'owner: ["@alice"');
    expect([...of("DDV-SPEC-007"), ...of("DDV-SPEC-006")]).toEqual([]);
  });
  test("BHV-validator-171: + bullets are not recognised", () => {
    repo = makeRepo();
    repo.edit(ADR1, "* Driver.", "+ Driver.");
    expect(of("DDV-ADR-008")).toEqual([`DDV-ADR-008 error ${ADR1}:18`]);
  });
  test("BHV-validator-172: underlined (setext) headings are not recognised", () => {
    repo = makeRepo();
    repo.edit(ADR1, "## Decision Drivers", "Decision Drivers\n----------------");
    expect(of("DDV-ADR-005")).toContain(`DDV-ADR-005 error ${ADR1}:12`);
  });
  test("BHV-validator-173: text inside HTML comments is read as ordinary text", () => {
    repo = makeRepo();
    repo.write("AGENTS.md", "# AGENTS.md\n\n<!-- ADR-shared-00099 -->\n");
    expect(of("DDV-REF-001")).toEqual(["DDV-REF-001 error AGENTS.md:3"]);
  });
  test("BHV-validator-174: CRLF files give the same findings and lines", () => {
    repo = makeRepo();
    repo.edit(ADR1, "revision: 1", "revision: 2");
    repo.write(ADR1, repo.read(ADR1).replace(/\n/g, "\r\n"));
    expect(brief(repo.findings())).toEqual([`DDV-ADR-009 error ${ADR1}:8`]);
  });
});
