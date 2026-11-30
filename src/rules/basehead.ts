import type { Repository } from "../load.ts";
import type { Finding } from "../types.ts";
import { behaviourModel, citations } from "./bhv.ts";
import { finding, LINE1, lineAt } from "./common.ts";

/** A path the change adds, deletes or modifies (ADR-validator-00006). */
export interface Change {
  status: "A" | "D" | "M";
  path: string;
}

const isDocsMarkdown = (p: string): boolean => p.startsWith("docs/") && p.endsWith(".md");

/** DDV-BHV-008 to -012: behaviours compared between the merge base and the head (ADR-shared-00035). */
export function baseHeadRules(base: Pick<Repository, "specs">, head: Repository, change: Change[]): Finding[] {
  const out: Finding[] = [];
  const before = behaviourModel(base).byId;
  const after = behaviourModel(head).byId;
  const outsideDocs = change.find((c) => !isDocsMarkdown(c.path));
  const touchedTests = head.tests.filter((t) => change.some((c) => c.status !== "D" && c.path === t.path));

  for (const [id, b] of after) {
    const old = before.get(id);
    const at = lineAt(b.line);
    if (!old) {
      // DDV-BHV-008
      if (b.state && b.state !== "planned") {
        out.push(finding("DDV-BHV-008", "error", b.file, at, `${id} is new and must start as planned, not ${b.state}.`,
          "Add it as planned; a later change with its tests makes it active (dd-dev ADR-shared-00035)."));
      }
      continue;
    }
    const textChanged = old.text !== undefined && b.text !== undefined && old.text !== b.text;
    if (old.state === "retired") {
      // DDV-BHV-012, second half
      if (old.status !== b.status || textChanged) {
        out.push(finding("DDV-BHV-012", "error", b.file, at, `${id} is retired and must not change.`,
          "Restore its status line and its Given, When and Then (dd-dev ADR-shared-00035)."));
      }
      continue;
    }
    // DDV-BHV-009
    if (textChanged && b.state !== "planned" && b.state !== "retired") {
      out.push(finding("DDV-BHV-009", "error", b.file, at, `The Given, When or Then of ${id} changed, so it must be planned or retired.`,
        "Set the status to planned; a later change updates its tests and makes it active again (dd-dev ADR-shared-00035)."));
    }
    // DDV-BHV-010
    if (old.state !== "active" && b.state === "active") {
      if (textChanged) {
        out.push(finding("DDV-BHV-010", "error", b.file, at, `${id} becomes active in the same change that rewrites its Given, When or Then.`,
          "Change the text in one change and make it active in a later one (dd-dev ADR-shared-00035)."));
      } else if (!touchedTests.some((t) => citations(t.path, t.text).some((c) => c.id === id))) {
        out.push(finding("DDV-BHV-010", "error", b.file, at, `${id} becomes active, but the change adds or modifies no test file that cites it.`,
          "Add or update the test that proves it in this change (dd-dev ADR-shared-00035)."));
      }
    }
    // DDV-BHV-011
    if (old.state === "active" && b.state !== "active" && outsideDocs) {
      out.push(finding("DDV-BHV-011", "error", b.file, at, `${id} leaves active in a change that also touches ${outsideDocs.path}.`,
        "Take a behaviour out of active in a change to Markdown under docs/ only (dd-dev ADR-shared-00035)."));
    }
  }

  // DDV-BHV-012, first half
  for (const [id, old] of before) {
    if (after.has(id)) continue;
    out.push(finding("DDV-BHV-012", "error", old.file, LINE1, `${id} is defined on the base but no longer on the head.`,
      "Keep the block; retire the behaviour instead of deleting it (dd-dev ADR-shared-00035)."));
  }
  return out;
}
