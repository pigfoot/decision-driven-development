/** Behaviour blocks in specs (ADR-shared-00033, -00034). */
import type { MarkdownFile } from "../load.ts";
import { bullets, findH2, type Heading, sectionOf } from "../markdown.ts";
import { BHV_ID } from "../schema/ids.ts";

export type BehaviourState = "planned" | "active" | "retired";

export interface Behaviour {
  id: string;
  capability: string;
  title: string;
  /** The spec file that defines it. */
  file: string;
  /** Line of the heading. */
  line: number;
  /** The status value as written, white space collapsed; undefined when the Status bullet is missing. */
  status: string | undefined;
  /** Undefined when the status is not one of the allowed values. */
  state: BehaviourState | undefined;
  /** Given, When and Then, each with white space collapsed, joined by newlines; undefined when one is missing. */
  text: string | undefined;
}

export interface BehaviourProblem {
  rule: "DDV-BHV-001" | "DDV-BHV-002";
  line: number;
  message: string;
  hint?: string;
}

const LABELS = ["Status", "Given", "When", "Then"] as const;
const collapse = (s: string): string => s.replace(/\s+/g, " ").trim();

function parseStatus(value: string): BehaviourState | undefined {
  if (value === "planned" || value === "active") return value;
  if (/^retired:\s*\S/.test(value)) return "retired";
  return undefined;
}

/** Reads the behaviours of one spec, and the problems that DDV-BHV-001 and -002 report. */
export function readBehaviours(file: MarkdownFile, capability: string): { behaviours: Behaviour[]; problems: BehaviourProblem[] } {
  const behaviours: Behaviour[] = [];
  const problems: BehaviourProblem[] = [];
  const body = file.body;
  const h2 = findH2(body, "Behaviour");
  const section = h2 ? sectionOf(body, h2) : undefined;
  const inSection = (h: Heading): boolean => !!section && h.level > 2 && h.line > section.heading.line && h.line <= section.to;

  for (const h of body.headings) {
    if (!h.text.startsWith("BHV-")) continue;
    if (!inSection(h)) {
      problems.push({ rule: "DDV-BHV-001", line: h.line, message: "A behaviour heading is outside the ## Behaviour section.",
        hint: "Move it under ## Behaviour (dd-dev ADR-shared-00033)." });
      continue;
    }
    const m = /^(\S+): (.*\S.*)$/.exec(h.text);
    const id = m?.[1];
    const parsed = id ? BHV_ID.exec(id) : null;
    if (!m || !parsed) {
      problems.push({ rule: "DDV-BHV-001", line: h.line, message: `Behaviour heading "${h.text}" does not read "<ID>: <title>" with an ID such as BHV-${capability}-001.`,
        hint: "Write BHV-<capability>-<three digits>, a colon and a title (dd-dev ADR-shared-00034)." });
      continue;
    }
    if (parsed[1] !== capability) {
      problems.push({ rule: "DDV-BHV-001", line: h.line, message: `${id} names capability "${parsed[1]}", but this spec is "${capability}".`,
        hint: `Use BHV-${capability}-NNN (dd-dev ADR-shared-00034).` });
    }

    // The block: from the heading to the next heading.
    const next = body.headings.find((x) => x.line > h.line);
    const to = next ? next.line - 1 : body.lines.length;
    const items = bullets(body, h.line + 1, to);
    const firstText = (() => {
      for (let n = h.line + 1; n <= to; n++) if ((body.lines[n - 1] ?? "").trim() !== "") return n;
      return undefined;
    })();
    const values: Partial<Record<(typeof LABELS)[number], { value: string; line: number }>> = {};
    let shapeOk = firstText !== undefined && items[0]?.line === firstText;
    for (let i = 0; i < LABELS.length && shapeOk; i++) {
      const item = items[i];
      const lm = item ? /^(Status|Given|When|Then):(.*)$/.exec(item.text) : null;
      if (!item || !lm || lm[1] !== LABELS[i]) {
        shapeOk = false;
        break;
      }
      values[LABELS[i]!] = { value: collapse(lm[2]!), line: item.line };
    }
    let state: BehaviourState | undefined;
    if (!shapeOk) {
      problems.push({ rule: "DDV-BHV-002", line: h.line, message: `${id} is not followed directly by the bullets Status, Given, When and Then, in this order.`,
        hint: "Write the four bullets right under the heading (dd-dev ADR-shared-00033)." });
    } else {
      const empty = LABELS.find((l) => values[l]!.value === "");
      if (empty) {
        problems.push({ rule: "DDV-BHV-002", line: values[empty]!.line, message: `${id}: ${empty} has no value.` });
      } else {
        state = parseStatus(values.Status!.value);
        if (!state) {
          problems.push({ rule: "DDV-BHV-002", line: values.Status!.line, message: `${id}: status "${values.Status!.value}" is not planned, active or "retired: <reason>".`,
            hint: "Use planned, active, or retired: followed by the reason (dd-dev ADR-shared-00033)." });
        }
      }
    }
    const complete = shapeOk && LABELS.every((l) => values[l]!.value !== "");
    behaviours.push({
      id: id!,
      capability: parsed[1]!,
      title: m[2]!,
      file: file.path,
      line: h.line,
      status: values.Status?.value,
      state,
      text: complete ? [values.Given!.value, values.When!.value, values.Then!.value].join("\n") : undefined,
    });
  }
  return { behaviours, problems };
}
