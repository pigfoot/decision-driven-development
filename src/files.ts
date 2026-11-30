/** Which files a repository holds (ADR-validator-00007). */
import { existsSync, lstatSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { git, nulFields } from "./git.ts";

const posix = (p: string): string => p.split("\\").join("/");

function isListedFile(root: string, path: string): boolean {
  const abs = join(root, path);
  let link;
  try {
    link = lstatSync(abs);
  } catch {
    return false; // deleted but not staged
  }
  if (link.isDirectory()) return false; // a folder, such as a submodule
  if (!link.isSymbolicLink()) return true;
  try {
    return !statSync(abs).isDirectory(); // a link to a folder is not a file
  } catch {
    return true; // a broken link is kept, so that reading it fails loudly
  }
}

/**
 * The repository's files, relative and `/`-separated, sorted: what git lists (tracked, and untracked but not
 * ignored) when `<root>/.git` exists, and every file except `.git` otherwise.
 */
export function repositoryFiles(root: string): string[] {
  if (existsSync(join(root, ".git"))) {
    const listed = nulFields(git(root, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]));
    return [...new Set(listed.map(posix))].filter((p) => isListedFile(root, p)).sort();
  }
  const out: string[] = [];
  for (const entry of readdirSync(root, { recursive: true }) as string[]) {
    const p = posix(entry);
    if (p.split("/").includes(".git")) continue;
    if (isListedFile(root, p)) out.push(p);
  }
  return out.sort();
}
