import { type Behaviour, readBehaviours } from "./behaviours.ts";
import type { Repository } from "../load.ts";
import { splitLines } from "../markdown.ts";
import { BHV_ID_IN_TEXT } from "../schema/ids.ts";
import type { Finding } from "../types.ts";
import { finding, lineAt, maskInlineCode } from "./common.ts";

export const capabilityOf = (specPath: string): string => specPath.split("/")[2]!;

export interface BehaviourModel {
  /** Every behaviour whose heading parsed, in spec and line order. */
  all: Behaviour[];
  /** By ID; the first definition wins. */
  byId: Map<string, Behaviour>;
  findings: Finding[];
}

/** Reads every spec's behaviours and reports DDV-BHV-001 to -004. */
export function behaviourModel(repo: Pick<Repository, "specs">): BehaviourModel {
  const findings: Finding[] = [];
  const all: Behaviour[] = [];
  const byId = new Map<string, Behaviour>();
  for (const file of repo.specs) {
    const capability = capabilityOf(file.path);
    const { behaviours, problems } = readBehaviours(file, capability);
    for (const p of problems) findings.push(finding(p.rule, "error", file.path, lineAt(p.line), p.message, p.hint));
    const seen = new Set<string>();
    for (const b of behaviours) {
      if (seen.has(b.id)) {
        findings.push(finding("DDV-BHV-003", "error", file.path, lineAt(b.line), `${b.id} is defined twice in this spec.`,
          "Give the second behaviour the next free number (dd-dev ADR-shared-00034)."));
      }
      seen.add(b.id);
      if (/-[0-9]{3}$/.test(capability)) {
        findings.push(finding("DDV-BHV-004", "error", file.path, lineAt(b.line),
          `Capability "${capability}" ends in three digits, so its behaviour IDs are ambiguous.`,
          "Rename the capability before it gets behaviours (dd-dev ADR-shared-00034)."));
      }
      all.push(b);
      if (!byId.has(b.id)) byId.set(b.id, b);
    }
  }
  return { all, byId, findings };
}

export interface Citation {
  id: string;
  file: string;
  line: number;
  column: number;
}

/** Behaviour IDs cited in a test file: anywhere, code included. */
export function citations(path: string, text: string): Citation[] {
  const out: Citation[] = [];
  const lines = splitLines(text);
  for (let i = 0; i < lines.length; i++) {
    for (const m of (lines[i] ?? "").matchAll(BHV_ID_IN_TEXT)) {
      out.push({ id: m[0], file: path, line: i + 1, column: (m.index ?? 0) + 1 });
    }
  }
  return out;
}

/** DDV-BHV-001 to -007 and -013: the rules that read one checkout. */
export function bhvRules(repo: Repository): Finding[] {
  const model = behaviourModel(repo);
  const out = [...model.findings];

  // DDV-BHV-006 and -013: citations in test files.
  const cited = new Set<string>();
  for (const t of repo.tests) {
    for (const c of citations(t.path, t.text)) {
      const b = model.byId.get(c.id);
      if (!b) {
        out.push(finding("DDV-BHV-006", "error", c.file, c, `${c.id} is not defined in any spec.`,
          "Fix the ID, or add the behaviour to its spec (dd-dev ADR-shared-00033)."));
      } else if (b.state === "retired") {
        out.push(finding("DDV-BHV-013", "warning", c.file, c, `${c.id} is retired.`,
          "Remove the citation, or the test if it proves nothing else (dd-dev ADR-shared-00033)."));
      } else {
        cited.add(c.id);
      }
    }
  }

  // DDV-BHV-005: every active behaviour is cited.
  for (const b of model.all) {
    if (b.state === "active" && !cited.has(b.id) && model.byId.get(b.id) === b) {
      out.push(finding("DDV-BHV-005", "error", b.file, lineAt(b.line), `${b.id} is active, but no test file cites it.`,
        "Cite the ID in the test that proves it, or set the status back to planned (dd-dev ADR-shared-00033)."));
    }
  }

  // DDV-BHV-007: behaviour IDs mentioned in Markdown, outside code.
  for (const file of repo.documents) {
    for (let i = 0; i < file.lines.length; i++) {
      if (file.body.fenced[i]) continue;
      const line = maskInlineCode(file.lines[i] ?? "");
      for (const m of line.matchAll(BHV_ID_IN_TEXT)) {
        if (model.byId.has(m[0])) continue;
        out.push(finding("DDV-BHV-007", "error", file.path, { line: i + 1, column: (m.index ?? 0) + 1 }, `${m[0]} is not defined in any spec.`,
          "Fix the ID, or write examples inside backticks."));
      }
    }
  }
  return out;
}
