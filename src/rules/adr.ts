import { type MarkdownFile, positionOf, keyPosition, type Repository, SPEC_DIR } from "../load.ts";
import { bullets, findH2, introOf, paragraphs, sectionOf } from "../markdown.ts";
import { globProblem } from "../glob.ts";
import { AdrFrontMatter } from "../schema/adr.ts";
import { ADR_FILE, ADR_ID, ADR_ID_IN_TEXT } from "../schema/ids.ts";
import type { Finding } from "../types.ts";
import { adrInfo, adrsById, finding, isPredecessor, LINE1, lineAt, maskInlineCode, type AdrInfo } from "./common.ts";

const H2_ORDER = [
  "Context and Problem Statement",
  "Decision Drivers",
  "Considered Options",
  "Decision Outcome",
  "Pros and Cons of the Options",
  "More Information",
  "Revisit when",
  "Revisions",
];
const OPTIONAL_H2 = new Set(["More Information"]);

export function adrRules(repo: Repository): Finding[] {
  const out: Finding[] = [];
  for (const path of repo.strayAdrFiles) {
    out.push(finding("DDV-ADR-003", "error", path, LINE1, "File in the ADR folder does not have an ADR file name.",
      "Rename it to <scope>-<NNNNN>-<slug>.md or move it out of docs/adrs/."));
  }
  const byId = adrsById(repo);
  const seen = new Map<string, string>();
  for (const file of repo.adrs) {
    if (!frontMatterParses(file, out)) continue;
    const info = adrInfo(file);
    schema(file, out);
    idAndNames(info, out);
    if (info.id) {
      const first = seen.get(info.id);
      if (first) {
        out.push(finding("DDV-ADR-004", "error", file.path, positionOf(file.front!, ["id"]),
          `ID ${info.id} is already used by ${first}.`, "Take the next free number in this scope."));
      } else {
        seen.set(info.id, file.path);
      }
    }
    sections(file, out);
    const options = chosenOption(file, out);
    prosAndCons(file, options, out);
    drivers(file, out);
    revisions(info, out);
    archive(info, byId, out);
    bundled(file, out);
    scope(info, repo, out);
    appliesTo(file, out);
    dependsOn(info, byId, out);
  }
  return out;
}

function frontMatterParses(file: MarkdownFile, out: Finding[]): boolean {
  if (!file.front) {
    out.push(finding("DDV-ADR-001", "error", file.path, LINE1, "The file does not start with a front-matter block.",
      "Start the file with --- , the front matter fields, and a closing --- ."));
    return false;
  }
  for (const e of file.front.errors) {
    out.push(finding("DDV-ADR-001", "error", file.path, e.position, `Front matter is not valid YAML: ${e.message}`));
  }
  return file.front.errors.length === 0;
}

function schema(file: MarkdownFile, out: Finding[]): void {
  const front = file.front!;
  const result = AdrFrontMatter.safeParse(front.data);
  if (result.success) return;
  for (const issue of result.error.issues) {
    const path = issue.path.filter((p): p is string | number => typeof p !== "symbol");
    if (issue.code === "unrecognized_keys") {
      for (const key of issue.keys) {
        out.push(finding("DDV-ADR-002", "error", file.path, keyPosition(front, key), `Unknown front-matter key "${key}".`,
          "Allowed keys: id, title, status, scope, applies-to, decision-makers, revision, superseded-by, consulted, informed, follows-from, depends-on."));
      }
      continue;
    }
    const name = path.length ? path.join(".") : "front matter";
    out.push(finding("DDV-ADR-002", "error", file.path, positionOf(front, path), `${name}: ${issue.message}.`));
  }
}

/** DDV-ADR-013: every string entry of applies-to is a glob ADR-shared-00031 accepts; other entries are DDV-ADR-002's. */
function appliesTo(file: MarkdownFile, out: Finding[]): void {
  const front = file.front!;
  const entries = (front.data as Record<string, unknown> | null)?.["applies-to"];
  if (!Array.isArray(entries)) return;
  entries.forEach((entry, i) => {
    if (typeof entry !== "string") return;
    const problem = globProblem(entry);
    if (!problem) return;
    const shown = entry.length > 60 ? `${entry.slice(0, 57)}...` : entry;
    out.push(finding("DDV-ADR-013", "error", file.path, positionOf(front, ["applies-to", i]),
      `applies-to entry ${JSON.stringify(shown)} ${problem.message}`, problem.hint));
  });
}

function idAndNames(info: AdrInfo, out: Finding[]): void {
  const { file } = info;
  const front = file.front!;
  if (info.id === undefined) return;
  const idPos = positionOf(front, ["id"]);
  const m = ADR_ID.exec(info.id);
  if (!m) {
    out.push(finding("DDV-ADR-003", "error", file.path, idPos, `ID "${info.id}" is not of the form ADR-<scope>-<NNNNN>.`,
      "Use a lowercase kebab-case scope and five digits, for example ADR-shared-00001."));
  } else {
    const [, scope, num] = m;
    if (info.scope !== undefined && info.scope !== scope) {
      out.push(finding("DDV-ADR-003", "error", file.path, positionOf(front, ["scope"]),
        `scope "${info.scope}" differs from the ID's scope "${scope}".`, `Set scope: ${scope}.`));
    }
    const name = file.path.slice(file.path.lastIndexOf("/") + 1);
    const f = ADR_FILE.exec(name);
    if (!f || f[1] !== scope || f[2] !== num) {
      out.push(finding("DDV-ADR-003", "error", file.path, idPos, `File name ${name} does not match ID ${info.id}.`,
        `Rename the file to ${scope}-${num}-<slug>.md.`));
    }
  }
  const h1 = file.body.headings.find((h) => h.level === 1);
  if (!h1 || !h1.text.startsWith(`${info.id}:`)) {
    out.push(finding("DDV-ADR-003", "error", file.path, h1 ? lineAt(h1.line) : lineAt(file.body.start),
      `The title heading must start with "# ${info.id}:".`));
  }
}

function sections(file: MarkdownFile, out: Finding[]): void {
  const h2s = file.body.headings.filter((h) => h.level === 2);
  const h1 = file.body.headings.find((h) => h.level === 1);
  const parent = h1 ? lineAt(h1.line) : lineAt(file.body.start);
  let last = -1;
  const present = new Set<string>();
  for (const h of h2s) {
    const idx = H2_ORDER.indexOf(h.text);
    if (idx < 0) {
      out.push(finding("DDV-ADR-005", "error", file.path, lineAt(h.line), `Unexpected section "## ${h.text}".`,
        `ADR sections are: ${H2_ORDER.join(", ")}.`));
    } else if (idx <= last) {
      out.push(finding("DDV-ADR-005", "error", file.path, lineAt(h.line), `Section "## ${h.text}" is out of order or repeated.`,
        `Order: ${H2_ORDER.join(", ")}.`));
    } else {
      last = idx;
      present.add(h.text);
    }
  }
  for (const name of H2_ORDER) {
    if (!OPTIONAL_H2.has(name) && !h2s.some((h) => h.text === name)) {
      out.push(finding("DDV-ADR-005", "error", file.path, parent, `Missing section "## ${name}".`));
    }
  }
  const outcome = findH2(file.body, "Decision Outcome");
  if (outcome) {
    const sec = sectionOf(file.body, outcome);
    const h3s = file.body.headings.filter((h) => h.level === 3 && h.line >= sec.from && h.line <= sec.to).map((h) => h.text);
    const ci = h3s.indexOf("Consequences");
    const fi = h3s.indexOf("Confirmation");
    if (ci < 0 || fi < 0) {
      const missing = [ci < 0 ? "Consequences" : "", fi < 0 ? "Confirmation" : ""].filter(Boolean).join(" and ");
      out.push(finding("DDV-ADR-005", "error", file.path, lineAt(outcome.line), `Decision Outcome is missing "### ${missing}".`));
    } else if (fi < ci) {
      out.push(finding("DDV-ADR-005", "error", file.path, lineAt(outcome.line), "Under Decision Outcome, Consequences must come before Confirmation."));
    }
  }
}

/** Returns the listed options and the chosen one, or undefined when they cannot be read. */
function chosenOption(file: MarkdownFile, out: Finding[]): { options: string[]; chosen: string | undefined } | undefined {
  const considered = findH2(file.body, "Considered Options");
  const outcome = findH2(file.body, "Decision Outcome");
  if (!considered || !outcome) return undefined;
  const cs = sectionOf(file.body, considered);
  const options = bullets(file.body, cs.from, cs.to).map((b) => b.text);
  const intro = introOf(file.body, sectionOf(file.body, outcome));
  const lines = paragraphs(file.body, intro.from, intro.to).filter((p) => p.text.startsWith("Chosen option:"));
  if (lines.length === 0) {
    out.push(finding("DDV-ADR-006", "error", file.path, lineAt(outcome.line), "Decision Outcome has no \"Chosen option:\" line.",
      'Add: Chosen option: "<one of the Considered Options>", because <reason>.'));
    return { options, chosen: undefined };
  }
  for (const extra of lines.slice(1)) {
    out.push(finding("DDV-ADR-006", "error", file.path, lineAt(extra.line), "More than one \"Chosen option:\" line.",
      "An ADR records one decision (dd-dev ADR-shared-00002); split the others into their own ADRs."));
  }
  const first = lines[0]!;
  const m = /^Chosen option: "(.+?)"(?:,|\s|$)/.exec(first.text);
  if (!m) {
    out.push(finding("DDV-ADR-006", "error", file.path, lineAt(first.line), "The \"Chosen option:\" line does not quote an option title.",
      'Write: Chosen option: "<title>", because <reason>.'));
    return { options, chosen: undefined };
  }
  const chosen = m[1]!;
  if (!options.includes(chosen)) {
    out.push(finding("DDV-ADR-006", "error", file.path, lineAt(first.line), `Chosen option "${chosen}" is not one of the Considered Options.`,
      "Use the exact text of one Considered Options bullet."));
    return { options, chosen: undefined };
  }
  return { options, chosen };
}

function prosAndCons(file: MarkdownFile, opts: { options: string[]; chosen: string | undefined } | undefined, out: Finding[]): void {
  const pc = findH2(file.body, "Pros and Cons of the Options");
  if (!pc || !opts || opts.chosen === undefined) return;
  const sec = sectionOf(file.body, pc);
  const h3s = file.body.headings.filter((h) => h.level === 3 && h.line >= sec.from && h.line <= sec.to);
  for (const option of opts.options) {
    if (option === opts.chosen) continue;
    const h = h3s.find((x) => x.text === option);
    if (!h) {
      out.push(finding("DDV-ADR-007", "error", file.path, lineAt(pc.line), `Rejected option "${option}" has no Pros and Cons subsection.`,
        `Add "### ${option}" with at least one "* Bad, because" line.`));
      continue;
    }
    const s = sectionOf(file.body, h);
    if (!bullets(file.body, s.from, s.to).some((b) => b.text.startsWith("Bad, because"))) {
      out.push(finding("DDV-ADR-007", "error", file.path, lineAt(h.line), `Rejected option "${option}" has no "* Bad, because" line.`,
        "Say why the option was rejected."));
    }
  }
  for (const h of h3s) {
    if (!opts.options.includes(h.text)) {
      out.push(finding("DDV-ADR-007", "error", file.path, lineAt(h.line), `Subsection "### ${h.text}" names an option that is not listed.`,
        "Use the exact text of a Considered Options bullet."));
    }
  }
}

function drivers(file: MarkdownFile, out: Finding[]): void {
  const h = findH2(file.body, "Decision Drivers");
  if (!h) return;
  const s = sectionOf(file.body, h);
  if (bullets(file.body, s.from, s.to).length === 0) {
    out.push(finding("DDV-ADR-008", "error", file.path, lineAt(h.line), "Decision Drivers lists no drivers.",
      "Add at least one bullet."));
  }
}

function revisions(info: AdrInfo, out: Finding[]): void {
  const h = findH2(info.file.body, "Revisions");
  if (!h || info.revision === undefined) return;
  const s = sectionOf(info.file.body, h);
  const nums = bullets(info.file.body, s.from, s.to)
    .map((b) => /^r(\d+),/.exec(b.text))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => Number(m[1]));
  const sequential = nums.every((n, i) => n === i + 1);
  if (nums.length !== info.revision || !sequential) {
    out.push(finding("DDV-ADR-009", "error", info.file.path, positionOf(info.file.front!, ["revision"]),
      `revision is ${info.revision}, but Revisions lists ${nums.length} revision line(s)${sequential ? "" : " out of sequence"}.`,
      "Add one \"* rN, <date>, <class>, <PR>\" line per revision, numbered from r1."));
  }
}

function archive(info: AdrInfo, byId: Map<string, AdrInfo>, out: Finding[]): void {
  const front = info.file.front!;
  const at = positionOf(front, ["status"]);
  const isSuperseded = info.status === "superseded";
  const isRejected = info.status === "rejected";
  if (isSuperseded && !info.inSuperseded) {
    out.push(finding("DDV-ADR-010", "error", info.file.path, at, "A superseded ADR must be in docs/adrs/superseded/.",
      "Move the file to docs/adrs/superseded/ (dd-dev ADR-shared-00008)."));
  }
  if (!isSuperseded && info.inSuperseded) {
    out.push(finding("DDV-ADR-010", "error", info.file.path, at, "Only superseded ADRs belong in docs/adrs/superseded/.",
      "Set status: superseded or move the file back to docs/adrs/."));
  }
  if (isRejected && !info.inRejected) {
    out.push(finding("DDV-ADR-010", "error", info.file.path, at, "A rejected ADR must be in docs/adrs/rejected/.",
      "Move the file to docs/adrs/rejected/ (dd-dev ADR-shared-00008)."));
  }
  if (!isRejected && info.inRejected) {
    out.push(finding("DDV-ADR-010", "error", info.file.path, at, "Only rejected ADRs belong in docs/adrs/rejected/.",
      "Set status: rejected or move the file back to docs/adrs/."));
  }
  if (isSuperseded) {
    const problem = chainProblem(info, byId);
    if (problem) {
      out.push(finding("DDV-ADR-010", "error", info.file.path, positionOf(front, ["superseded-by"]),
        `The superseded-by chain from this ADR does not end at an accepted ADR: ${problem}.`,
        "Point superseded-by at the ADR that replaced this one; the chain must end at an accepted ADR (dd-dev ADR-shared-00008)."));
    }
  } else if (info.supersededBy !== null && info.supersededBy !== undefined) {
    out.push(finding("DDV-ADR-010", "error", info.file.path, positionOf(front, ["superseded-by"]),
      "Only a superseded ADR may set superseded-by.", "Set superseded-by: null."));
  }
}

/** Follows superseded-by links; returns why the chain fails, or undefined when it ends at an accepted ADR. */
function chainProblem(start: AdrInfo, byId: Map<string, AdrInfo>): string | undefined {
  const seen = new Set<string>(start.id ? [start.id] : []);
  let current = start;
  for (;;) {
    const next = current.supersededBy;
    if (!next) return `${current.id ?? current.file.path} has no superseded-by`;
    if (seen.has(next)) return `it loops back to ${next}`;
    const target = byId.get(next);
    if (!target) return `${next} does not exist`;
    if (target.status !== "superseded") {
      return target.status === "accepted" ? undefined : `${next} is ${target.status ?? "without a status"}`;
    }
    seen.add(next);
    current = target;
  }
}

/** DDV-ADR-012: the scope is shared or a capability folder (ADR-shared-00030). */
function scope(info: AdrInfo, repo: Repository, out: Finding[]): void {
  if (info.scope === undefined || info.scope === "shared") return;
  const prefix = `${SPEC_DIR}/${info.scope}/`;
  if (repo.files.some((p) => p.startsWith(prefix))) return;
  out.push(finding("DDV-ADR-012", "warning", info.file.path, positionOf(info.file.front!, ["scope"]),
    `scope "${info.scope}" is neither shared nor a capability under docs/specs/.`,
    `Use shared, or the name of the capability folder docs/specs/<capability>/ (dd-dev ADR-shared-00030).`));
}

function bundled(file: MarkdownFile, out: Finding[]): void {
  const h = findH2(file.body, "Decision Outcome");
  if (!h) return;
  const s = sectionOf(file.body, h);
  for (let n = s.from; n <= s.to; n++) {
    if (file.body.fenced[n - 1]) continue;
    const line = file.body.lines[n - 1] ?? "";
    if (/^(#{1,6}\s+)?(\*\*)?(Decision\s+\d+|D\d+:)/.test(line)) {
      out.push(finding("DDV-ADR-011", "warning", file.path, lineAt(n), "Decision Outcome names a numbered decision; this ADR may bundle several decisions.",
        "Keep one decision per ADR (dd-dev ADR-shared-00002)."));
    }
  }
}

/**
 * DDV-ADR-014: every existing ADR mentioned outside code in the decision text (Decision Outcome before its first
 * sub-heading) is listed in depends-on, except the ADR's own ID and its predecessors (ADR-shared-00055). Archived ADRs
 * are not checked; a malformed depends-on is DDV-ADR-002's, and the check waits for it.
 */
function dependsOn(info: AdrInfo, byId: Map<string, AdrInfo>, out: Finding[]): void {
  if (info.inSuperseded || info.inRejected) return;
  const file = info.file;
  const listed = (file.front!.data as Record<string, unknown> | null)?.["depends-on"];
  if (listed !== undefined && !AdrFrontMatter.shape["depends-on"].safeParse(listed).success) return;
  const deps = new Set(Array.isArray(listed) ? (listed as string[]) : []);
  const h = findH2(file.body, "Decision Outcome");
  if (!h) return;
  const text = introOf(file.body, sectionOf(file.body, h));
  for (let n = text.from; n <= text.to; n++) {
    if (file.body.fenced[n - 1]) continue;
    const reported = new Set<string>();
    for (const m of maskInlineCode(file.lines[n - 1] ?? "").matchAll(ADR_ID_IN_TEXT)) {
      const id = m[0];
      const target = byId.get(id);
      if (id === info.id || deps.has(id) || reported.has(id) || !target || (info.id && isPredecessor(byId, target, info.id))) continue;
      reported.add(id);
      out.push(finding("DDV-ADR-014", "error", file.path, { line: n, column: (m.index ?? 0) + 1 },
        `${id} is mentioned in the decision text but not listed in depends-on.`,
        "List it in depends-on, or move the mention out of the decision text if this decision does not rest on it (dd-dev ADR-shared-00055)."));
    }
  }
}
