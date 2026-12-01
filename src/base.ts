/** The base of `--base <ref>`: the merge base, read from git objects (ADR-validator-00006). */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { CONFIG_FILE } from "./config.ts";
import { git, gitStatus, nulFields } from "./git.ts";
import { type MarkdownFile, markdownFromText, SPEC_DIR } from "./load.ts";
import type { Change } from "./rules/basehead.ts";

export interface Base {
  /** The merge base's commit ID. */
  commit: string;
  /** The merge base's `.dd-dev/config.yaml`, the config that applies (ADR-shared-00043), when it has one. */
  config: string | undefined;
  specs: MarkdownFile[];
  change: Change[];
}

const SPEC_PATH = /^docs\/specs\/[^/]+\/spec\.md$/;

function resolveCommit(root: string, rev: string, what: string): string {
  const r = gitStatus(root, ["rev-parse", "--verify", "--quiet", "--end-of-options", `${rev}^{commit}`]);
  const id = r.stdout.toString("utf8").trim();
  if (r.status !== 0 || !/^[0-9a-f]{40,64}$/.test(id)) throw new Error(`${what} does not name a commit in ${root}`);
  return id;
}

/** Reads blobs with `git cat-file --batch`, which applies no filters and no text conversion. */
function readBlobs(root: string, ids: string[]): string[] {
  if (!ids.length) return [];
  const out = git(root, ["cat-file", "--batch"], Buffer.from(`${ids.join("\n")}\n`));
  const texts: string[] = [];
  let pos = 0;
  for (const id of ids) {
    const nl = out.indexOf(0x0a, pos);
    const header = out.subarray(pos, nl).toString("utf8");
    const m = /^([0-9a-f]+) blob (\d+)$/.exec(header);
    if (nl < 0 || !m || m[1] !== id) throw new Error(`git cat-file printed output that cannot be parsed: "${header}"`);
    const size = Number(m[2]);
    texts.push(out.subarray(nl + 1, nl + 1 + size).toString("utf8"));
    pos = nl + 1 + size + 1;
  }
  return texts;
}

function readChange(root: string, mergeBase: string): Change[] {
  const fields = nulFields(git(root, ["diff", "--name-status", "-z", "--no-renames", "--no-ext-diff", "--no-textconv", mergeBase, "--"]));
  if (fields.length % 2) throw new Error("git diff printed output that cannot be parsed");
  const change: Change[] = [];
  for (let i = 0; i < fields.length; i += 2) {
    const code = fields[i]!.charAt(0);
    change.push({ status: code === "A" ? "A" : code === "D" ? "D" : "M", path: fields[i + 1]! });
  }
  for (const path of nulFields(git(root, ["ls-files", "-z", "--others", "--exclude-standard"]))) {
    change.push({ status: "A", path });
  }
  return change;
}

/** The text of the blob at `path` in `commit`, or undefined when there is none. */
function readFileAt(root: string, commit: string, path: string): string | undefined {
  const entries = nulFields(git(root, ["ls-tree", "-z", "--full-tree", commit, "--", path]));
  const m = entries.map((e) => /^(\d+) (\w+) ([0-9a-f]+)\t(.*)$/s.exec(e)).find((x) => x?.[4] === path);
  if (!m) return undefined;
  if (m[2] !== "blob" || (m[1] !== "100644" && m[1] !== "100755")) {
    throw new Error(`${path} in the merge base is not a regular file, so the config that applies cannot be read`);
  }
  return readBlobs(root, [m[3]!])[0];
}

export function loadBase(root: string, ref: string): Base {
  if (!existsSync(join(root, ".git"))) throw new Error(`--base needs a git repository, and ${root} has no .git`);
  const target = resolveCommit(root, ref, `--base ${ref}`);
  const head = resolveCommit(root, "HEAD", "HEAD");
  const mb = gitStatus(root, ["merge-base", target, head]);
  const commit = mb.stdout.toString("utf8").trim();
  if (mb.status !== 0 || !commit) {
    throw new Error(`${ref} and HEAD have no merge base in ${root}; fetch more history (for a pull request's merge commit, a fetch depth of at least 2)`);
  }
  const entries = nulFields(git(root, ["ls-tree", "-r", "-z", "--full-tree", commit, "--", SPEC_DIR]));
  const specs: { path: string; id: string }[] = [];
  for (const e of entries) {
    const m = /^\d+ (\w+) ([0-9a-f]+)\t(.*)$/s.exec(e);
    if (!m) throw new Error(`git ls-tree printed output that cannot be parsed: "${e}"`);
    if (m[1] === "blob" && SPEC_PATH.test(m[3]!)) specs.push({ path: m[3]!, id: m[2]! });
  }
  const texts = readBlobs(root, specs.map((s) => s.id));
  return {
    commit,
    config: readFileAt(root, commit, CONFIG_FILE),
    specs: specs.map((s, i) => markdownFromText(s.path, texts[i]!)),
    change: readChange(root, commit),
  };
}
