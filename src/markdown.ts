/** Line-based Markdown reading: headings, sections, bullets and paragraphs, ignoring fenced code. */

export interface Heading {
  level: number;
  text: string;
  /** 1-based line number in the file. */
  line: number;
}

export interface Body {
  /** All lines of the file. */
  lines: string[];
  /** 1-based line number of the first body line (after front matter). */
  start: number;
  /** For each line, whether it is inside a fenced code block (fence lines included). */
  fenced: boolean[];
  headings: Heading[];
}

export function splitLines(text: string): string[] {
  return text.replace(/\r\n?/g, "\n").split("\n");
}

export function readBody(lines: string[], start: number): Body {
  const fenced: boolean[] = new Array(lines.length).fill(false);
  const headings: Heading[] = [];
  let fence: string | null = null;
  for (let i = start - 1; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const marker = /^\s*(```+|~~~+)/.exec(line);
    if (fence) {
      fenced[i] = true;
      if (marker && marker[1]!.startsWith(fence)) fence = null;
      continue;
    }
    if (marker) {
      fence = marker[1]!;
      fenced[i] = true;
      continue;
    }
    const h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (h) headings.push({ level: h[1]!.length, text: h[2]!, line: i + 1 });
  }
  return { lines, start, fenced, headings };
}

export interface Section {
  heading: Heading;
  /** 1-based line numbers of the section's content, excluding the heading itself. */
  from: number;
  to: number;
}

/** The section under a heading: until the next heading of the same or a higher level. */
export function sectionOf(body: Body, heading: Heading): Section {
  const next = body.headings.find((h) => h.line > heading.line && h.level <= heading.level);
  return { heading, from: heading.line + 1, to: next ? next.line - 1 : body.lines.length };
}

/** Lines of a section that come before its first sub-heading. */
export function introOf(body: Body, section: Section): Section {
  const sub = body.headings.find((h) => h.line > section.heading.line && h.line <= section.to);
  return { ...section, to: sub ? sub.line - 1 : section.to };
}

export function findH2(body: Body, text: string): Heading | undefined {
  return body.headings.find((h) => h.level === 2 && h.text === text);
}

export interface Item {
  /** Text with continuation lines joined by single spaces. */
  text: string;
  line: number;
}

/** Top-level bullets (`*` or `-`) in a range, with indented continuation lines joined. */
export function bullets(body: Body, from: number, to: number): Item[] {
  const items: Item[] = [];
  let open = false;
  for (let n = from; n <= to; n++) {
    const line = body.lines[n - 1] ?? "";
    if (body.fenced[n - 1]) {
      open = false;
      continue;
    }
    const m = /^[*-]\s+(.*)$/.exec(line);
    if (m) {
      items.push({ text: m[1]!.trim(), line: n });
      open = true;
    } else if (open && /^\s+\S/.test(line) && !/^\s*[*-]\s/.test(line)) {
      items[items.length - 1]!.text += ` ${line.trim()}`;
    } else {
      open = false;
    }
  }
  return items;
}

/** Paragraphs (runs of non-blank, non-heading, non-fenced lines) in a range, joined by spaces. */
export function paragraphs(body: Body, from: number, to: number): Item[] {
  const out: Item[] = [];
  let current: Item | null = null;
  for (let n = from; n <= to; n++) {
    const line = body.lines[n - 1] ?? "";
    const blank = line.trim() === "" || body.fenced[n - 1] || /^#{1,6}\s/.test(line);
    if (blank) {
      if (current) out.push(current);
      current = null;
    } else if (current) {
      current.text += ` ${line.trim()}`;
    } else {
      current = { text: line.trim(), line: n };
    }
  }
  if (current) out.push(current);
  return out;
}
