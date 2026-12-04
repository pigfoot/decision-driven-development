import { INDEX_FILE, type MarkdownFile, positionOf, type Repository } from "../load.ts";
import { AdrFrontMatter } from "../schema/adr.ts";
import { ADR_ID_IN_TEXT } from "../schema/ids.ts";
import type { Finding } from "../types.ts";
import { adrInfo, type AdrInfo, adrsById, finding, isPredecessor, maskInlineCode } from "./common.ts";

/** The accepted ADR at the end of a chain of `superseded-by` links, or undefined when the chain loops, names a
 * missing ADR or ends at an ADR that is not accepted; DDV-ADR-010 reports those chains (ADR-shared-00010). */
export function adrInForce(byId: Map<string, AdrInfo>, start: AdrInfo): string | undefined {
  const seen = new Set<AdrInfo>();
  let current: AdrInfo | undefined = start;
  while (current && !seen.has(current)) {
    seen.add(current);
    if (current.status === "accepted") return current.id;
    if (current.status !== "superseded" || !current.supersededBy) return undefined;
    current = byId.get(current.supersededBy);
  }
  return undefined;
}

/**
 * DDV-REF-001, DDV-REF-003 and DDV-REF-004: ADR mentions outside code must resolve. A superseded ADR warns outside
 * ADRs at every mention (DDV-REF-003); in ADRs only at a depends-on entry that is not a predecessor and at a proposed
 * ADR's follows-from entry (DDV-REF-004, ADR-shared-00055). Archived ADRs and the index are never edited again.
 */
export function refRules(repo: Repository): Finding[] {
  const out: Finding[] = [];
  const byId = adrsById(repo);
  const adrPaths = new Set(repo.adrs.map((f) => f.path));
  for (const file of repo.documents) {
    const isAdr = adrPaths.has(file.path);
    for (let i = 0; i < file.lines.length; i++) {
      if (file.body.fenced[i]) continue;
      const line = maskInlineCode(file.lines[i] ?? "");
      for (const m of line.matchAll(ADR_ID_IN_TEXT)) {
        const id = m[0];
        const at = { line: i + 1, column: (m.index ?? 0) + 1 };
        const target = byId.get(id);
        if (!target) {
          out.push(finding("DDV-REF-001", "error", file.path, at, `${id} does not exist.`,
            "Fix the ID, or write examples inside backticks."));
          continue;
        }
        if (isAdr || file.path === INDEX_FILE || target.status !== "superseded") continue;
        out.push(finding("DDV-REF-003", "warning", file.path, at, supersededMessage(byId, target),
          "Cite the ADR in force instead."));
      }
    }
  }
  for (const file of repo.adrs) entries(file, byId, out);
  return out;
}

function supersededMessage(byId: Map<string, AdrInfo>, target: AdrInfo): string {
  const inForce = adrInForce(byId, target);
  return inForce
    ? `${target.id} is superseded; the ADR in force is ${inForce}.`
    : `${target.id} is superseded, and its supersede chain does not end at an accepted ADR.`;
}

/** DDV-REF-004: superseded ADRs among an ADR's depends-on entries, and a proposed ADR's follows-from entries. */
function entries(file: MarkdownFile, byId: Map<string, AdrInfo>, out: Finding[]): void {
  if (!file.front || file.front.errors.length) return;
  const info = adrInfo(file);
  if (info.inSuperseded || info.inRejected) return;
  const data = (file.front.data ?? {}) as Record<string, unknown>;
  const keys = info.status === "proposed" ? ["depends-on", "follows-from"] : ["depends-on"];
  for (const key of keys) {
    const list = data[key];
    if (!Array.isArray(list) || !AdrFrontMatter.shape[key as "depends-on" | "follows-from"].safeParse(list).success) continue;
    list.forEach((id, i) => {
      const target = typeof id === "string" ? byId.get(id) : undefined;
      if (!target || target.status !== "superseded") return;
      if (key === "depends-on" && info.id && isPredecessor(byId, target, info.id)) return;
      const inForce = adrInForce(byId, target);
      out.push(finding("DDV-REF-004", "warning", file.path, positionOf(file.front!, [key, i]), supersededMessage(byId, target),
        inForce
          ? `Ask a person whether this decision still holds with ${inForce}, then revise or supersede it (dd-dev ADR-shared-00055); do not only replace the ID.`
          : "Fix the supersede chain first (DDV-ADR-010)."));
    });
  }
}
