import { type MarkdownFile, positionOf, type Repository } from "../load.ts";
import type { Finding } from "../types.ts";
import { behaviourModel, citations } from "./bhv.ts";
import { adrsById, finding, LINE1, lineAt } from "./common.ts";

/** A path the change adds, deletes or modifies (ADR-validator-00006). */
export interface Change {
  status: "A" | "D" | "M";
  path: string;
}

const isDocsMarkdown = (p: string): boolean => p.startsWith("docs/") && p.endsWith(".md");

/** The `decisions` of a spec whose front matter parses, with their indexes; none otherwise. */
function decisionsOf(file: MarkdownFile | undefined): { id: string; index: number }[] {
  const data = file?.front && !file.front.errors.length ? file.front.data : undefined;
  const list = data && typeof data === "object" ? (data as { decisions?: unknown }).decisions : undefined;
  if (!Array.isArray(list)) return [];
  return list.flatMap((id, index) => (typeof id === "string" ? [{ id, index }] : []));
}

/** DDV-SPEC-008: a superseded ADR that the change adds to a spec's decisions (ADR-shared-00010). A spec the base does
 * not have, a renamed one included, or whose front matter does not parse on the base, lists nothing there. */
function newSupersededCitations(base: Pick<Repository, "specs">, head: Repository): Finding[] {
  const out: Finding[] = [];
  const byId = adrsById(head);
  for (const spec of head.specs) {
    const front = spec.front;
    if (!front) continue;
    const before = new Set(decisionsOf(base.specs.find((s) => s.path === spec.path)).map((d) => d.id));
    for (const { id, index } of decisionsOf(spec)) {
      if (byId.get(id)?.status !== "superseded" || before.has(id)) continue;
      out.push(finding("DDV-SPEC-008", "error", spec.path, positionOf(front, ["decisions", index]),
        `${id} is superseded, and this change adds it to the spec's decisions.`,
        "Cite the ADR in force instead (dd-dev ADR-shared-00010)."));
    }
  }
  return out;
}

/** DDV-SPEC-009: a spec the change adds or modifies cites an ADR that a proposed ADR names in `follows-from`
 * (ADR-shared-00053). Everything is read from the head; the change only says which specs to check. */
function openFollowUps(head: Repository, change: Change[]): Finding[] {
  const out: Finding[] = [];
  const followUps = new Map<string, string[]>();
  for (const adr of adrsById(head).values()) {
    if (adr.status !== "proposed" || !adr.id) continue;
    const origins = (adr.file.front!.data as Record<string, unknown>)["follows-from"];
    if (!Array.isArray(origins)) continue;
    for (const origin of new Set(origins.filter((o): o is string => typeof o === "string"))) {
      followUps.set(origin, [...(followUps.get(origin) ?? []), adr.id]);
    }
  }
  if (followUps.size === 0) return out;
  const changed = new Set(change.filter((c) => c.status !== "D").map((c) => c.path));
  for (const spec of head.specs) {
    if (!changed.has(spec.path) || !spec.front) continue;
    for (const { id, index } of decisionsOf(spec)) {
      const open = followUps.get(id);
      if (!open) continue;
      const names = [...open].sort().join(", ");
      const what = open.length === 1 ? `a proposed follow-up, ${names}` : `proposed follow-ups: ${names}`;
      out.push(finding("DDV-SPEC-009", "warning", spec.path, positionOf(spec.front, ["decisions", index]),
        `${id} has ${what}.`,
        `Ask a person whether to wait until each is accepted or rejected; meanwhile do not answer its question in this spec (dd-dev ADR-shared-00053).`));
    }
  }
  return out;
}

/** DDV-BHV-008 to -012: behaviours compared between the merge base and the head (ADR-shared-00035); DDV-SPEC-008:
 * superseded ADRs a change adds to a spec (ADR-shared-00010); DDV-SPEC-009: open follow-ups (ADR-shared-00053). */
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
  out.push(...newSupersededCitations(base, head));
  out.push(...openFollowUps(head, change));
  return out;
}
