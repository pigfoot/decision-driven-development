import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadBase } from "./base.ts";
import { CONFIG_FILE, fetchSchema, type SchemaFetcher, VERSION_FILE } from "./config.ts";
import { checkRoot, loadRepository } from "./load.ts";
import { adrRules } from "./rules/adr.ts";
import { baseHeadRules } from "./rules/basehead.ts";
import { bhvRules } from "./rules/bhv.ts";
import { cfgRules } from "./rules/cfg.ts";
import { idxRules } from "./rules/idx.ts";
import { refRules } from "./rules/ref.ts";
import { skillFiles, skillRules } from "./rules/skill.ts";
import { specRules } from "./rules/spec.ts";
import { taskRules } from "./rules/task.ts";
import type { Result } from "./types.ts";

export interface Options {
  /** `--base <ref>`: also run the base/head rules against the merge base of `ref` and `HEAD` (ADR-validator-00006). */
  base?: string;
  /** Fetches the config schema another version publishes (ADR-shared-00052). */
  fetch?: SchemaFetcher;
}

function readIf(root: string, files: string[], path: string): string | undefined {
  return files.includes(path) ? readFileSync(join(root, path), "utf8") : undefined;
}

export function validate(root: string, options: Options = {}): Result {
  checkRoot(root);
  const base = options.base === undefined ? undefined : loadBase(root, options.base);
  const repo = loadRepository(root, base ? { config: base.config ?? null } : {});
  const head = base ? { config: readIf(root, repo.files, CONFIG_FILE), version: readIf(root, repo.files, VERSION_FILE) } : undefined;
  const findings = [
    ...adrRules(repo), ...refRules(repo), ...specRules(repo), ...bhvRules(repo), ...taskRules(repo), ...idxRules(repo), ...skillRules(repo),
    ...(base ? baseHeadRules(base, repo, base.change) : []),
    ...(head ? cfgRules(head, options.fetch ?? fetchSchema, root) : []),
  ].sort(
    (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0) || a.line - b.line || a.column - b.column || (a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : 0),
  );
  const files = new Set([...repo.adrs, ...repo.specs, ...repo.documents, ...repo.tests].map((f) => f.path));
  for (const p of [...repo.strayAdrFiles, ...repo.specFiles, ...repo.taskFiles, ...skillFiles(repo)]) files.add(p);
  return { findings, files: files.size };
}
