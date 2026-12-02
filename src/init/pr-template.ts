/**
 * Where a folder stands on the pull request template (spec:init, The pull request template; ADR-init-00009).
 * Presence is read from folder listings, never by opening the path, so that a file system that ignores case does not
 * take `.github/PULL_REQUEST_TEMPLATE.md` for dd-dev's template.
 */
import { lstatSync, readdirSync, statSync, type Dirent } from "node:fs";
import { join } from "node:path";

export const PR_TEMPLATE = ".github/pull_request_template.md";
const NAME = "pull_request_template";

export type TemplateState =
  | { kind: "github-not-folder" }
  /** An entry of exactly that name is in `.github/`; `regular` is false for a folder or a symbolic link. */
  | { kind: "present"; regular: boolean }
  /** No such entry, and the repository has a template elsewhere: the first by UTF-16 code-unit order. */
  | { kind: "elsewhere"; found: string }
  | { kind: "absent" };

/** The entries of `root/dir`, or none when it is missing or not a folder. */
function listing(root: string, dir: string): Dirent[] {
  try {
    return readdirSync(join(root, dir), { withFileTypes: true });
  } catch {
    return [];
  }
}

function githubIsNotAFolder(root: string): boolean {
  try {
    lstatSync(join(root, ".github"));
  } catch {
    return false;
  }
  try {
    return !statSync(join(root, ".github")).isDirectory();
  } catch {
    return true; // A link that leads nowhere.
  }
}

export function templateState(root: string): TemplateState {
  if (githubIsNotAFolder(root)) return { kind: "github-not-folder" };
  const exact = listing(root, ".github").find((e) => e.name === `${NAME}.md`);
  if (exact) return { kind: "present", regular: exact.isFile() };
  const found = ["", "docs/", ".github/"]
    .flatMap((prefix) =>
      listing(root, prefix || ".")
        .map((e) => e.name)
        .filter((name) => {
          const lower = name.toLowerCase();
          return lower === NAME || lower.startsWith(`${NAME}.`);
        })
        .map((name) => prefix + name),
    )
    .sort();
  return found.length ? { kind: "elsewhere", found: found[0]! } : { kind: "absent" };
}
