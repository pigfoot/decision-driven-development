import { INDEX_FILE, REJECTED_DIR, type Repository, SUPERSEDED_DIR } from "../load.ts";
import { ADR_ID_IN_TEXT } from "../schema/ids.ts";
import type { Finding } from "../types.ts";
import { type AdrInfo, adrsById, finding, maskInlineCode } from "./common.ts";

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

/** DDV-REF-001 and DDV-REF-002: ADR mentions outside code must resolve; mentions of superseded ADRs warn,
 * except in the index and in archived ADRs, which are never edited again (ADR-shared-00008). */
export function refRules(repo: Repository): Finding[] {
  const out: Finding[] = [];
  const byId = adrsById(repo);
  for (const file of repo.documents) {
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
        if (target.status !== "superseded") continue;
        const successor = target.supersededBy ? byId.get(target.supersededBy) : undefined;
        const archived = file.path.startsWith(`${SUPERSEDED_DIR}/`) || file.path.startsWith(`${REJECTED_DIR}/`);
        const exempt = archived || file.path === target.file.path || file.path === successor?.file.path || file.path === INDEX_FILE;
        if (!exempt) {
          const inForce = adrInForce(byId, target);
          out.push(finding("DDV-REF-002", "warning", file.path, at,
            inForce ? `${id} is superseded; the ADR in force is ${inForce}.` : `${id} is superseded, and its supersede chain does not end at an accepted ADR.`,
            "Cite the ADR in force instead."));
        }
      }
    }
  }
  return out;
}
