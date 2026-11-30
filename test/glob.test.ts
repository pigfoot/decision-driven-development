import { afterEach, describe, expect, test } from "bun:test";
import { globProblem } from "../src/glob.ts";
import { ADR1, makeRepo, type Repo } from "./helpers.ts";

// ADR-shared-00031: entries that git's :(glob) pathspec accepts and dd-dev keeps.
const VALID = [
  "docs/**",
  "**",
  "**/x.md",
  "a/**/b",
  "**/a/**",
  "src",
  ".github/**",
  "src/*.ts",
  "src/?li.ts",
  "src/[cl]li.ts",
  "src/[!a]*.ts",
  "src/[^a]*.ts",
  "src/[]a]",
  "src/[!]a]",
  "app/(authed)/\\[id\\]/**",
  "a\\*b",
  "a\\\\",
  "a!b",
  "src\\/cli.ts",
  "x".repeat(512),
  "é".repeat(512),
];

// Each invalid entry with the problem the validator must name first.
const INVALID: [string, string][] = [
  ["", "empty"],
  [":(exclude)src", "magic"],
  [":src", "magic"],
  ["/src", "absolute"],
  ["./src", "dot-segment"],
  [".", "dot-segment"],
  ["a/./b", "dot-segment"],
  ["**/./**", "dot-segment"],
  ["docs//adrs", "empty-segment"],
  ["src/", "empty-segment"],
  ["**//**", "empty-segment"],
  ["..", "dotdot"],
  ["a/../b", "dotdot"],
  ["../a", "dotdot"],
  ["a\\/..\\/b", "dotdot"],
  ["**\\/**", "consecutive-double-star"],
  ["docs/adrs/shared-0001[0-2*", "unclosed-bracket"],
  ["[", "unclosed-bracket"],
  ["src/[]li.ts", "unclosed-bracket"],
  ["src/[a\\]", "unclosed-bracket"],
  ["src/[[:alpha:]]", "posix-class"],
  ["src/cli.ts\\", "trailing-backslash"],
  ["a\\\\\\", "trailing-backslash"],
  ["a**", "double-star-in-segment"],
  ["**.ts", "double-star-in-segment"],
  ["a/***/b", "double-star-in-segment"],
  ["**/**", "consecutive-double-star"],
  ["a/**/**/b", "consecutive-double-star"],
  ["**/a/**/b/**", "too-many-double-star"],
  ["x".repeat(513), "too-long"],
  ["é".repeat(513), "too-long"],
  // The first problem in the spec's order wins.
  ["/a**", "absolute"],
  ["a/../[", "dotdot"],
  ["[a**", "unclosed-bracket"],
];

describe("applies-to glob syntax (ADR-shared-00031, DDV-ADR-013)", () => {
  for (const entry of VALID) {
    test(`accepts ${JSON.stringify(entry.length > 40 ? `${entry.slice(0, 20)}…(${entry.length})` : entry)}`, () => {
      expect(globProblem(entry)).toBeNull();
    });
  }
  for (const [entry, code] of INVALID) {
    test(`rejects ${JSON.stringify(entry.length > 40 ? `${entry.slice(0, 20)}…(${entry.length})` : entry)} as ${code}`, () => {
      expect(globProblem(entry)?.code).toBe(code);
    });
  }
  test("every problem has a message and a hint", () => {
    for (const [entry] of INVALID) {
      const p = globProblem(entry)!;
      expect(p.message.length).toBeGreaterThan(0);
      expect(p.hint.length).toBeGreaterThan(0);
    }
  });
  test("a long entry of repeated **/ is rejected without matching", () => {
    const start = performance.now();
    expect(globProblem("**/".repeat(150) + "x")?.code).toBe("consecutive-double-star");
    expect(performance.now() - start).toBeLessThan(100);
  });
});

// Each kind of invalid entry, seen through `dd-dev validate`: one DDV-ADR-013 finding naming the problem.
const THROUGH_VALIDATE: [string, string, string][] = [
  ["BHV-validator-082", "", "empty"],
  ["BHV-validator-083", ":src", "magic"],
  ["BHV-validator-084", "/src", "absolute"],
  ["BHV-validator-085", "a/./b", "dot-segment"],
  ["BHV-validator-086", "docs//adrs", "empty-segment"],
  ["BHV-validator-087", "src/", "empty-segment"],
  ["BHV-validator-088", "a/../b", "dotdot"],
  ["BHV-validator-089", "src/[]li.ts", "unclosed-bracket"],
  ["BHV-validator-090", "src/[[:alpha:]]", "posix-class"],
  ["BHV-validator-091", "src/cli.ts\\", "trailing-backslash"],
  ["BHV-validator-092", "a**", "double-star-in-segment"],
  ["BHV-validator-093", "**/**", "consecutive-double-star"],
  ["BHV-validator-094", "**/a/**/b/**", "too-many-double-star"],
  ["BHV-validator-095", "x".repeat(513), "too-long"],
  ["BHV-validator-096", "/a**", "absolute"],
];

describe("invalid applies-to entries through dd-dev validate (DDV-ADR-013)", () => {
  let repo: Repo;
  afterEach(() => repo?.cleanup());
  for (const [id, entry, code] of THROUGH_VALIDATE) {
    test(`${id}: ${JSON.stringify(entry.length > 40 ? `${entry.slice(0, 20)}…(${entry.length})` : entry)} is reported as ${code}`, () => {
      repo = makeRepo();
      repo.edit(ADR1, 'applies-to: ["docs/**"]', `applies-to: ['${entry}']`);
      const found = repo.findings().filter((f) => f.rule === "DDV-ADR-013");
      expect(found.map((f) => `${f.severity} ${f.file}:${f.line}`)).toEqual([`error ${ADR1}:6`]);
      const problem = globProblem(entry)!;
      expect(problem.code).toBe(code);
      expect(found[0]!.message).toContain(problem.message);
    });
  }
});
