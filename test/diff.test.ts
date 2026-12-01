import { describe, expect, test } from "bun:test";
import { changedLines, unifiedDiff } from "../src/init/diff.ts";
import { compareVersions } from "../src/init/upgrade.ts";

/** Expected outputs are those of `diff -u -L old -L new` (Apple diff, which writes GNU's format), checked 2026-12-01. */
const diff = (a: string, b: string) => unifiedDiff(a, b, "old", "new");

describe("unifiedDiff, in the format of diff -u (spec:init, Edited team files)", () => {
  test("one changed line with context", () => {
    expect(diff("a\nb\nc\n", "a\nX\nc\n")).toBe("--- old\n+++ new\n@@ -1,3 +1,3 @@\n a\n-b\n+X\n c\n");
  });
  test("a count of 1 is left out", () => {
    expect(diff("only\n", "changed\n")).toBe("--- old\n+++ new\n@@ -1 +1 @@\n-only\n+changed\n");
  });
  test("an empty side starts one before the change, with count 0", () => {
    expect(diff("", "new\n")).toBe("--- old\n+++ new\n@@ -0,0 +1 @@\n+new\n");
    expect(diff("only\n", "")).toBe("--- old\n+++ new\n@@ -1 +0,0 @@\n-only\n");
  });
  test("hunks more than six unchanged lines apart stay apart", () => {
    const a = `${Array.from({ length: 20 }, (_, i) => i + 1).join("\n")}\n`;
    const b = a.replace("\n2\n", "\nX\n").replace("\n10\n", "\nY\n").replace("\n20\n", "\nZ\n");
    expect(diff(a, b)).toBe(
      [
        "--- old",
        "+++ new",
        "@@ -1,5 +1,5 @@",
        " 1",
        "-2",
        "+X",
        " 3",
        " 4",
        " 5",
        "@@ -7,7 +7,7 @@",
        " 7",
        " 8",
        " 9",
        "-10",
        "+Y",
        " 11",
        " 12",
        " 13",
        "@@ -17,4 +17,4 @@",
        " 17",
        " 18",
        " 19",
        "-20",
        "+Z",
        "",
      ].join("\n"),
    );
  });
  test("hunks whose context touches are merged", () => {
    const a = `${Array.from({ length: 10 }, (_, i) => i + 1).join("\n")}\n`;
    const b = a.replace("\n2\n", "\nX\n").replace("\n9\n", "\nY\n");
    expect(diff(a, b).split("\n")[2]).toBe("@@ -1,10 +1,10 @@");
  });
  test("a last line without a newline is marked", () => {
    expect(diff("a\nb", "a\nb\n")).toBe("--- old\n+++ new\n@@ -1,2 +1,2 @@\n a\n-b\n\\ No newline at end of file\n+b\n");
  });
  test("a removed line", () => {
    expect(diff("a\nb\nc\n", "a\nc\n")).toBe("--- old\n+++ new\n@@ -1,3 +1,2 @@\n a\n-b\n c\n");
  });
  test("equal texts give nothing", () => {
    expect(diff("a\n", "a\n")).toBe("");
  });
});

describe("changedLines", () => {
  test("counts added and removed lines", () => {
    expect(changedLines("a\nb\nc\n", "a\nX\nc\nd\n")).toBe(3);
    expect(changedLines("a\n", "a\n")).toBe(0);
  });
});

describe("compareVersions (SemVer 2.0.0, section 11)", () => {
  test("orders versions as the SemVer specification's example does", () => {
    const ordered = ["1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-alpha.beta", "1.0.0-beta", "1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0", "2.0.0", "2.1.0", "2.1.1"];
    for (let i = 0; i + 1 < ordered.length; i++) {
      expect(compareVersions(ordered[i]!, ordered[i + 1]!)).toBe(-1);
      expect(compareVersions(ordered[i + 1]!, ordered[i]!)).toBe(1);
    }
    expect(compareVersions("0.0.1", "0.0.1")).toBe(0);
  });
  test("compares numbers beyond 2^53 exactly", () => {
    expect(compareVersions("9007199254740993.0.0", "9007199254740992.0.0")).toBe(1);
  });
});
