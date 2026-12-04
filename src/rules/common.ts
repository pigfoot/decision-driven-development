import { type MarkdownFile, type Position, REJECTED_DIR, type Repository, SUPERSEDED_DIR } from "../load.ts";
import { ADR_ID } from "../schema/ids.ts";
import type { Finding, Severity } from "../types.ts";

export function finding(
  rule: string,
  severity: Severity,
  file: string,
  at: Position,
  message: string,
  hint?: string,
): Finding {
  return { rule, severity, file, line: at.line, column: at.column, message, ...(hint ? { hint } : {}) };
}

export const LINE1: Position = { line: 1, column: 1 };
export const lineAt = (line: number): Position => ({ line, column: 1 });

/** What the rules need to know about an ADR, read leniently from its front matter. */
export interface AdrInfo {
  file: MarkdownFile;
  id: string | undefined;
  validId: boolean;
  title: string | undefined;
  status: string | undefined;
  scope: string | undefined;
  appliesTo: string[];
  supersededBy: string | null | undefined;
  revision: number | undefined;
  inSuperseded: boolean;
  inRejected: boolean;
}

function str(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}

export function adrInfo(file: MarkdownFile): AdrInfo {
  const data = (file.front?.data ?? {}) as Record<string, unknown>;
  const id = str(data.id);
  const applies = Array.isArray(data["applies-to"]) ? data["applies-to"].filter((x): x is string => typeof x === "string") : [];
  const sb = data["superseded-by"];
  return {
    file,
    id,
    validId: id !== undefined && ADR_ID.test(id),
    title: str(data.title),
    status: str(data.status),
    scope: str(data.scope),
    appliesTo: applies,
    supersededBy: sb === null ? null : str(sb),
    revision: typeof data.revision === "number" ? data.revision : undefined,
    inSuperseded: file.path.startsWith(`${SUPERSEDED_DIR}/`),
    inRejected: file.path.startsWith(`${REJECTED_DIR}/`),
  };
}

/** ADRs whose front matter parsed, keyed by ID (first file in path order wins). */
export function adrsById(repo: Repository): Map<string, AdrInfo> {
  const map = new Map<string, AdrInfo>();
  for (const file of repo.adrs) {
    if (!file.front || file.front.errors.length) continue;
    const info = adrInfo(file);
    if (info.id && !map.has(info.id)) map.set(info.id, info);
  }
  return map;
}

/** Replace inline code spans with spaces so that columns stay the same. */
export function maskInlineCode(line: string): string {
  return line.replace(/``[^\n]*?``|`[^`\n]*`/g, (m) => " ".repeat(m.length));
}

/** Whether `start` is a predecessor of `target`: its chain of superseded-by links reaches `target`. */
export function isPredecessor(byId: Map<string, AdrInfo>, start: AdrInfo, target: string): boolean {
  const seen = new Set<AdrInfo>();
  let current: AdrInfo | undefined = start;
  while (current && !seen.has(current) && current.supersededBy) {
    if (current.supersededBy === target) return true;
    seen.add(current);
    current = byId.get(current.supersededBy);
  }
  return false;
}
