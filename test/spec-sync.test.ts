import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");

function section(text: string, heading: string): string {
  const start = text.indexOf(`${heading}\n`);
  if (start < 0) throw new Error(`missing ${heading}`);
  const rest = text.slice(start + heading.length + 1);
  const next = rest.search(/^#{2,3} /m);
  return next < 0 ? rest : rest.slice(0, next);
}

/** Rule IDs in the first column of the Markdown tables of a section. */
function tableIds(text: string): Set<string> {
  return new Set([...text.matchAll(/^\| (DDV-[A-Z]+-\d{3}) \|/gm)].map((m) => m[1]!));
}

function sourceIds(): Set<string> {
  const dir = join(ROOT, "src", "rules");
  const ids = new Set<string>();
  for (const f of readdirSync(dir)) {
    for (const m of readFileSync(join(dir, f), "utf8").matchAll(/"(DDV-[A-Z]+-\d{3})"/g)) ids.add(m[1]!);
  }
  return ids;
}

describe("rule IDs stay in step (validator spec, acceptance 6)", () => {
  const spec = readFileSync(join(ROOT, "docs", "specs", "validator", "spec.md"), "utf8");
  const rules = tableIds(section(spec, "### Rules"));
  // The first column of the Retired rules table; the rest of the section may name the rules that replaced them.
  const retired = tableIds(section(spec, "### Retired rules"));

  test("every rule the code reports is in the spec's Rules table", () => {
    expect([...sourceIds()].filter((id) => !rules.has(id)).sort()).toEqual([]);
  });
  test("every rule in the spec's Rules table is reported by the code", () => {
    const source = sourceIds();
    expect([...rules].filter((id) => !source.has(id)).sort()).toEqual([]);
  });
  test("every rule heading under Retired rules is in its table", () => {
    const headings = [...section(spec, "### Retired rules").matchAll(/^#### (DDV-[A-Z]+-\d{3}):/gm)].map((m) => m[1]!);
    expect(headings.filter((id) => !retired.has(id))).toEqual([]);
  });
  test("a retired ID is neither in the Rules table nor in the code", () => {
    const source = sourceIds();
    expect([...retired].filter((id) => rules.has(id) || source.has(id)).sort()).toEqual([]);
  });
  test("the validator guide's rule table lists the same rules", () => {
    const guide = readFileSync(join(ROOT, "docs", "guide", "validator.md"), "utf8");
    expect([...tableIds(section(guide, "## Validator rules"))].sort()).toEqual([...rules].sort());
  });
});

describe("finding messages cite dd-dev's own ADRs as such (validator spec, Choices)", () => {
  test("every ADR ID cited in parentheses in a rule's message string starts with `dd-dev `", () => {
    const dir = join(ROOT, "src", "rules");
    const bare: string[] = [];
    for (const f of readdirSync(dir)) {
      for (const [i, line] of readFileSync(join(dir, f), "utf8").split("\n").entries()) {
        if (/^\s*(\/\/|\/?\*)/.test(line)) continue;
        for (const m of line.matchAll(/["`][^"`]*\((ADR-[a-z]+-\d{5})/g)) bare.push(`${f}:${i + 1} ${m[1]}`);
      }
    }
    expect(bare).toEqual([]);
  });
});
