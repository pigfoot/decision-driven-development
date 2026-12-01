import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { generateIndex } from "../src/index-gen.ts";
import { loadRepository } from "../src/load.ts";
import type { Finding } from "../src/types.ts";
import { validate } from "../src/validate.ts";

const VALID = join(import.meta.dir, "fixtures", "valid");

export const ADR1 = "docs/adrs/shared-00001-first.md";
export const ADR2 = "docs/adrs/shared-00002-second.md";
export const SPEC = "docs/specs/sample/spec.md";

export interface Repo {
  root: string;
  read(path: string): string;
  write(path: string, text: string): void;
  edit(path: string, from: string, to: string): void;
  remove(path: string): void;
  writeIndex(): void;
  findings(): Finding[];
  cleanup(): void;
}

/** Copy the valid fixture into a temporary folder, with a freshly generated index. */
export function makeRepo(): Repo {
  const root = mkdtempSync(join(tmpdir(), "dd-dev-test-"));
  cpSync(VALID, root, { recursive: true });
  const repo: Repo = {
    root,
    read: (path) => readFileSync(join(root, path), "utf8"),
    write: (path, text) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    },
    edit: (path, from, to) => {
      const text = repo.read(path);
      if (!text.includes(from)) throw new Error(`fixture edit: "${from}" not found in ${path}`);
      repo.write(path, text.replace(from, to));
    },
    remove: (path) => rmSync(join(root, path), { recursive: true, force: true }),
    writeIndex: () => repo.write("docs/adrs/index.md", generateIndex(loadRepository(root, { config: null }))),
    findings: () => validate(root).findings,
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
  repo.writeIndex();
  return repo;
}

/** Findings reduced to the fields a test asserts on. */
export function brief(findings: Finding[]): string[] {
  return findings.map((f) => `${f.rule} ${f.severity} ${f.file}:${f.line}`);
}
