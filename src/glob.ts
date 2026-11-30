/**
 * Syntax check for `applies-to` entries (ADR-shared-00031, DDV-ADR-013).
 *
 * An entry means what git's `:(glob)` pathspec means; this module only rejects the forms dd-dev does not accept.
 * It never matches paths and builds no regular expression from the entry, so its running time is linear in the
 * entry's length. Matching runs git (ADR-validator-00005).
 */

export interface GlobProblem {
  code: string;
  message: string;
  hint: string;
}

const MAX_LENGTH = 512;
const MAX_DOUBLE_STAR = 2;

/** Problems in the order the validator spec lists them; the first one found is reported. */
const ORDER = [
  "empty",
  "magic",
  "absolute",
  "empty-segment",
  "dot-segment",
  "dotdot",
  "unclosed-bracket",
  "posix-class",
  "trailing-backslash",
  "double-star-in-segment",
  "consecutive-double-star",
  "too-many-double-star",
  "too-long",
] as const;
type Code = (typeof ORDER)[number];

const TEXT: Record<Code, [string, string]> = {
  empty: ["is empty, which git reads as every file.", 'Write "**" for the whole repository, or name the paths.'],
  magic: [
    'starts with ":", which git reads as pathspec magic.',
    "Remove the leading colon; dd-dev adds :(glob) itself.",
  ],
  absolute: ['starts with "/".', "Write the path relative to the repository root, without a leading slash."],
  "empty-segment": [
    'has an empty segment ("//" or a trailing "/"), which git drops.',
    'Remove the extra "/"; write "src" or "src/**" for a folder.',
  ],
  "dot-segment": [
    'has a "." segment, which git drops ("." alone means every file).',
    'Remove the "." segment; write "**" for the whole repository.',
  ],
  dotdot: ['has a ".." segment.', "Write the path from the repository root without .. segments."],
  "unclosed-bracket": [
    'has a "[" without a closing "]", so git matches nothing.',
    'Close the bracket expression, or write "\\[" for a literal bracket, inside single quotes in YAML.',
  ],
  "posix-class": ['uses a POSIX class such as "[:alpha:]".', "List the characters or a range, such as [a-z], instead."],
  "trailing-backslash": [
    'ends with an unescaped "\\", so git matches nothing.',
    'Remove it, or write "\\\\" for a literal backslash, inside single quotes in YAML.',
  ],
  "double-star-in-segment": [
    'uses "**" inside a path segment, which git calls invalid.',
    'Use "**" only as a whole segment, such as "a/**/b", or "*" within a segment.',
  ],
  "consecutive-double-star": [
    'has a "**" segment directly after another, which matches like one "**" but slowly.',
    'Replace "**/**" with "**".',
  ],
  "too-many-double-star": [
    `has more than ${MAX_DOUBLE_STAR} "**" segments.`,
    "Split it into several entries or name the folders.",
  ],
  "too-long": [`is longer than ${MAX_LENGTH} characters.`, "Shorten it or split it into several entries."],
};

/** Returns the first problem of an `applies-to` entry, or null when ADR-shared-00031 accepts it. */
export function globProblem(entry: string): GlobProblem | null {
  const found = new Set<Code>();
  const chars = Array.from(entry);

  if (chars.length === 0) found.add("empty");
  if (entry.startsWith(":")) found.add("magic");
  if (entry.startsWith("/")) found.add("absolute");
  if (chars.length > MAX_LENGTH) found.add("too-long");

  // Each segment is kept twice: its raw text, and a shape where an unescaped "*" is "*" and anything else is "x".
  const segments: { raw: string; shape: string }[] = [];
  let raw = "";
  let shape = "";
  const endSegment = () => {
    segments.push({ raw, shape });
    raw = "";
    shape = "";
  };

  let i = 0;
  while (i < chars.length) {
    const c = chars[i]!;
    if (c === "\\") {
      if (i + 1 >= chars.length) {
        found.add("trailing-backslash");
        raw += c;
        shape += "x";
        i += 1;
      } else if (chars[i + 1] === "/") {
        // git reads an escaped "/" as a separator.
        endSegment();
        i += 2;
      } else {
        raw += c + chars[i + 1];
        shape += "x";
        i += 2;
      }
      continue;
    }
    if (c === "[") {
      const end = bracketEnd(chars, i, found);
      if (end < 0) {
        found.add("unclosed-bracket");
        raw += c;
        shape += "x";
        i += 1;
      } else {
        raw += chars.slice(i, end + 1).join("");
        shape += "x";
        i = end + 1;
      }
      continue;
    }
    if (c === "/") {
      endSegment();
      i += 1;
      continue;
    }
    raw += c;
    shape += c === "*" ? "*" : "x";
    i += 1;
  }
  endSegment();

  let doubleStars = 0;
  let previousDoubleStar = false;
  for (const s of segments) {
    if (s.raw === "" && chars.length > 0) found.add("empty-segment");
    if (s.raw === ".") found.add("dot-segment");
    if (s.raw === "..") found.add("dotdot");
    const isDoubleStar = s.shape === "**";
    if (!isDoubleStar && s.shape.includes("**")) found.add("double-star-in-segment");
    if (isDoubleStar) {
      doubleStars += 1;
      if (previousDoubleStar) found.add("consecutive-double-star");
    }
    previousDoubleStar = isDoubleStar;
  }
  if (doubleStars > MAX_DOUBLE_STAR) found.add("too-many-double-star");

  for (const code of ORDER) {
    if (found.has(code)) {
      const [message, hint] = TEXT[code];
      return { code, message, hint };
    }
  }
  return null;
}

/**
 * Index of the "]" that closes the bracket expression opened at `start`, or -1. A "!" or "^" right after "[",
 * and then a "]" right after that, belong to the expression; "\" escapes the next character. Records a POSIX
 * class ("[:" inside the expression).
 */
function bracketEnd(chars: string[], start: number, found: Set<Code>): number {
  let k = start + 1;
  if (chars[k] === "!" || chars[k] === "^") k += 1;
  if (chars[k] === "]") k += 1;
  let posix = false;
  while (k < chars.length) {
    const c = chars[k]!;
    if (c === "\\") {
      k += 2;
      continue;
    }
    if (c === "[" && chars[k + 1] === ":") posix = true;
    if (c === "]") {
      if (posix) found.add("posix-class");
      return k;
    }
    k += 1;
  }
  return -1;
}
