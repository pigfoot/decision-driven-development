import { loadBase } from "./base.ts";
import { loadRepository } from "./load.ts";
import { adrRules } from "./rules/adr.ts";
import { baseHeadRules } from "./rules/basehead.ts";
import { bhvRules } from "./rules/bhv.ts";
import { idxRules } from "./rules/idx.ts";
import { refRules } from "./rules/ref.ts";
import { skillFiles, skillRules } from "./rules/skill.ts";
import { specRules } from "./rules/spec.ts";
import { taskRules } from "./rules/task.ts";
import type { Result } from "./types.ts";

export interface Options {
  /** `--base <ref>`: also run the base/head rules against the merge base of `ref` and `HEAD` (ADR-validator-00006). */
  base?: string;
}

export function validate(root: string, options: Options = {}): Result {
  const repo = loadRepository(root);
  const base = options.base === undefined ? undefined : loadBase(root, options.base);
  const findings = [
    ...adrRules(repo), ...refRules(repo), ...specRules(repo), ...bhvRules(repo), ...taskRules(repo), ...idxRules(repo), ...skillRules(repo),
    ...(base ? baseHeadRules(base, repo, base.change) : []),
  ].sort(
    (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0) || a.line - b.line || a.column - b.column || (a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : 0),
  );
  const files = new Set([...repo.adrs, ...repo.specs, ...repo.documents, ...repo.tests].map((f) => f.path));
  for (const p of [...repo.strayAdrFiles, ...repo.specFiles, ...repo.taskFiles, ...skillFiles(repo)]) files.add(p);
  return { findings, files: files.size };
}
