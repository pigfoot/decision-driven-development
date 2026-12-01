/**
 * Matching `test-files` entries (ADR-validator-00009): the paths are loaded into a temporary git index and
 * `git ls-files` matches them with `:(glob)` pathspecs, so the meaning is git's (ADR-shared-00031) and the file system
 * plays no part.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { git, nulFields } from "./git.ts";

/** The empty blob in a SHA-1 repository; it need not exist for `update-index --index-info`. */
const EMPTY_BLOB = "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391";
/** Below Windows' limit of about 32 000 characters for one command line. */
const MAX_ARGS_LENGTH = 30_000;
/** The same paths on every system, and decomposed Unicode in entries kept as written. */
const SETTINGS = ["-c", "core.precomposeunicode=false", "-c", "core.protectNTFS=false", "-c", "core.protectHFS=false"];

/** Pathspec arguments in groups whose total length stays under the command-line limit. */
function batches(entries: string[]): string[][] {
  const out: string[][] = [];
  let current: string[] = [];
  let length = 0;
  for (const e of entries) {
    const spec = `:(glob)${e}`;
    if (current.length && length + spec.length + 1 > MAX_ARGS_LENGTH) {
      out.push(current);
      current = [];
      length = 0;
    }
    current.push(spec);
    length += spec.length + 1;
  }
  if (current.length) out.push(current);
  return out;
}

/** For each list of entries, the paths that one of its entries matches. */
export function matchPaths(paths: string[], lists: string[][]): Set<string>[] {
  if (lists.every((l) => l.length === 0)) return lists.map(() => new Set());
  const dir = mkdtempSync(join(tmpdir(), "dd-dev-match-"));
  try {
    return match(dir, paths, lists);
  } catch (e) {
    throw new Error(`cannot match the test-files entries: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    } catch {
      // A folder Windows still holds open is left for the system to clean up.
    }
  }
}

function match(dir: string, paths: string[], lists: string[][]): Set<string>[] {
  const gitDir = join(dir, "repo");
  const emptyConfig = join(dir, "empty-gitconfig");
  writeFileSync(emptyConfig, "");
  const env = { GIT_INDEX_FILE: join(dir, "index"), GIT_CONFIG_GLOBAL: emptyConfig, GIT_CONFIG_NOSYSTEM: "1" };
  git(dir, ["init", "--bare", "-q", "--object-format=sha1", gitDir], undefined, env);
  const run = (args: string[], input?: Buffer): Buffer => git(dir, [`--git-dir=${gitDir}`, ...SETTINGS, ...args], input, env);
  const unique = [...new Set(paths)];
  run(["update-index", "-z", "--add", "--index-info"], Buffer.from(unique.map((p) => `100644 ${EMPTY_BLOB}\t${p}\0`).join("")));
  const loaded = new Set(nulFields(run(["ls-files", "-z"])));
  const refused = unique.filter((p) => !loaded.has(p));
  if (refused.length) throw new Error(`git refuses these paths: ${refused.join(", ")}`);
  return lists.map((entries) => {
    const matched = new Set<string>();
    for (const batch of batches(entries)) {
      for (const p of nulFields(run(["ls-files", "-z", "--", ...batch]))) matched.add(p);
    }
    return matched;
  });
}
