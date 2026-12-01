/**
 * A line diff by longest common subsequence, written as a unified diff in the format of `diff -u` (spec:init, Edited
 * team files; dd-dev's own code rather than a dependency). Inputs are a few kilobytes, so the O(n·m) table is enough.
 */

interface Line {
  text: string;
  /** The file's last line, with no newline after it. */
  noNewline: boolean;
}

type Op = { kind: " " | "-" | "+"; line: Line; oldNo: number; newNo: number };

function lines(text: string): Line[] {
  if (text === "") return [];
  const parts = text.split("\n");
  const endsWithNewline = parts.at(-1) === "";
  if (endsWithNewline) parts.pop();
  return parts.map((t, i) => ({ text: t, noNewline: !endsWithNewline && i === parts.length - 1 }));
}

const same = (a: Line, b: Line) => a.text === b.text && a.noNewline === b.noNewline;

/** The edit script from `a` to `b`: removals before additions within each change, as `diff` writes them. */
function ops(a: Line[], b: Line[]): Op[] {
  const n = a.length;
  const m = b.length;
  // lcs[i * (m + 1) + j]: the length of the longest common subsequence of a[i..] and b[j..].
  const lcs = new Uint32Array((n + 1) * (m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      lcs[i * (m + 1) + j] = same(a[i]!, b[j]!)
        ? lcs[(i + 1) * (m + 1) + j + 1]! + 1
        : Math.max(lcs[(i + 1) * (m + 1) + j]!, lcs[i * (m + 1) + j + 1]!);
    }
  }
  const out: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && same(a[i]!, b[j]!)) {
      out.push({ kind: " ", line: a[i]!, oldNo: i++, newNo: j++ });
    } else if (j >= m || (i < n && lcs[(i + 1) * (m + 1) + j]! >= lcs[i * (m + 1) + j + 1]!)) {
      out.push({ kind: "-", line: a[i]!, oldNo: i++, newNo: j });
    } else {
      out.push({ kind: "+", line: b[j]!, oldNo: i, newNo: j++ });
    }
  }
  return out;
}

/** The number of added and removed lines between two texts. */
export function changedLines(a: string, b: string): number {
  return ops(lines(a), lines(b)).filter((o) => o.kind !== " ").length;
}

const CONTEXT = 3;

/** `start,count` as `diff -u` writes it: `,1` left out, and an empty side starting one before the change. */
function range(first: number, count: number): string {
  if (count === 0) return `${first},0`;
  return count === 1 ? `${first + 1}` : `${first + 1},${count}`;
}

/** A unified diff from `a` to `b`, with the two labels on the `---` and `+++` lines; LF line endings; empty when equal. */
export function unifiedDiff(a: string, b: string, labelA: string, labelB: string): string {
  const all = ops(lines(a), lines(b));
  const changes = all.flatMap((o, k) => (o.kind === " " ? [] : [k]));
  // Like diff, nothing at all for two equal texts.
  if (changes.length === 0) return "";
  const out = [`--- ${labelA}`, `+++ ${labelB}`];
  let c = 0;
  while (c < changes.length) {
    // A hunk runs from three lines before its first change to three after its last; changes whose context would
    // overlap or touch, at most 2 × 3 unchanged lines apart, share a hunk.
    let last = c;
    while (last + 1 < changes.length && changes[last + 1]! - changes[last]! - 1 <= 2 * CONTEXT) last++;
    const from = Math.max(0, changes[c]! - CONTEXT);
    const to = Math.min(all.length, changes[last]! + CONTEXT + 1);
    const hunk = all.slice(from, to);
    const oldCount = hunk.filter((o) => o.kind !== "+").length;
    const newCount = hunk.filter((o) => o.kind !== "-").length;
    const oldFirst = hunk[0]!.oldNo;
    const newFirst = hunk[0]!.newNo;
    out.push(`@@ -${range(oldFirst, oldCount)} +${range(newFirst, newCount)} @@`);
    for (const o of hunk) {
      out.push(`${o.kind}${o.line.text}`);
      if (o.line.noNewline) out.push("\\ No newline at end of file");
    }
    c = last + 1;
  }
  return `${out.join("\n")}\n`;
}
