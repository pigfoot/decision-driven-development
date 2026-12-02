import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, parse } from "node:path";
import { indexOf } from "../index-gen.ts";
import { ADR_DIR, ADR_NAME, INDEX_FILE, type MarkdownFile, markdownFromText, readMarkdown, REJECTED_DIR, SUPERSEDED_DIR } from "../load.ts";
import { adrTemplate, agentsAdrs, agentsLinks, PROCESS_ADRS, prTemplate, SKILLS, specTemplate } from "./content.ts";
import { PR_TEMPLATE, templateState } from "./pr-template.ts";

export interface InitOptions {
  processAdrs: boolean;
  dryRun: boolean;
  /** The running dd-dev version, for the links of the default AGENTS.md (ADR-init-00001). */
  version: string;
  /** The repository URL from the package metadata. */
  repository: string;
}

/** `https://github.com/o/r` from `git+https://github.com/o/r.git`. */
export function repositoryWebUrl(url: string): string {
  return url.replace(/^git\+/, "").replace(/\.git$/, "");
}

/** ADR files on disk, by the validator's definition, relative paths. */
function adrFilesOnDisk(root: string): string[] {
  const out: string[] = [];
  for (const dir of [ADR_DIR, SUPERSEDED_DIR, REJECTED_DIR]) {
    const abs = join(root, dir);
    if (!existsSync(abs) || !statSync(abs).isDirectory()) continue;
    for (const e of readdirSync(abs, { withFileTypes: true })) {
      if (e.isFile() && ADR_NAME.test(e.name)) out.push(`${dir}/${e.name}`);
    }
  }
  return out.sort();
}

/** CLAUDE.md files Claude Code would read instead of AGENTS.md, from root up (spec:init). */
export function claudeFiles(root: string): string[] {
  const personal = join(homedir(), ".claude", "CLAUDE.md");
  const found: string[] = [];
  let dir = root;
  for (;;) {
    for (const name of ["CLAUDE.md", join(".claude", "CLAUDE.md"), "CLAUDE.local.md"]) {
      const p = join(dir, name);
      if (p !== personal && existsSync(p)) found.push(p);
    }
    if (dir === parse(dir).root) break;
    dir = dirname(dir);
  }
  return found;
}

/** The files `init` writes for a version and options, in the order of the file list, without the generated index. */
export function starterFiles(opts: Pick<InitOptions, "processAdrs" | "version" | "repository">): { path: string; text: string }[] {
  // The reasons are the adopter versions of the process ADRs, at the tag of this version (ADR-init-00001).
  const reasons = `${repositoryWebUrl(opts.repository)}/blob/v${opts.version}/src/init/process-adrs`;
  const agents = (opts.processAdrs ? agentsAdrs : agentsLinks.replaceAll("{{reasons}}", reasons))
    .replaceAll("{{version}}", opts.version);
  return [
    { path: "AGENTS.md", text: agents },
    ...(opts.processAdrs ? PROCESS_ADRS.map(([n, t]) => ({ path: `${ADR_DIR}/${n}`, text: t })) : []),
    { path: ".dd-dev/templates/adr.md", text: adrTemplate },
    { path: ".dd-dev/templates/spec.md", text: specTemplate },
    // The pinned version, managed by dd-dev (ADR-shared-00047).
    { path: ".dd-dev/version", text: `${opts.version}\n` },
    // Keeps the skills' handoff out of git without editing the team's own .gitignore (ADR-shared-00046).
    { path: ".dd-dev/.gitignore", text: "HANDOFF.md\n" },
    // The team's pull request template, unless the repository has one (ADR-init-00009, -00010).
    { path: PR_TEMPLATE, text: prTemplate },
    ...[".agents/skills", ".claude/skills"].flatMap((dir) =>
      SKILLS.map(([name, text]) => ({ path: `${dir}/${name}/SKILL.md`, text: text.replaceAll("{{version}}", opts.version) })),
    ),
  ];
}

/**
 * Writes the starter files (spec:init). Reports each file through `out`; throws an Error for a tool failure. Checks
 * that can fail are made before anything is written; a failed write stops the run after the files already written.
 */
export function init(root: string, opts: InitOptions, out: (line: string) => void): void {
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new Error(`not a directory: ${root}`);
  const existingAdrs = adrFilesOnDisk(root);
  if (opts.processAdrs && existsSync(join(root, "AGENTS.md"))) {
    throw new Error("--process-adrs writes a new AGENTS.md that links the process ADRs, and AGENTS.md exists; remove or rename it first");
  }
  if (opts.processAdrs && existingAdrs.length) {
    throw new Error(`--process-adrs needs a repository without ADRs; it already holds ${existingAdrs.join(", ")}`);
  }

  const files = starterFiles(opts);
  const written = files.filter((f) => f.path.startsWith(`${ADR_DIR}/`));
  const adrsAfter: MarkdownFile[] = [
    ...existingAdrs.map((p) => readMarkdown(root, p)),
    ...written.map((f) => markdownFromText(f.path, f.text)),
  ];
  const index = { path: INDEX_FILE, text: indexOf(adrsAfter), replace: opts.processAdrs };
  const plan: { path: string; text: string; replace: boolean }[] = [
    ...files.filter((f) => f.path === "AGENTS.md" || written.includes(f)).map((f) => ({ ...f, replace: false })),
    index,
    ...files.filter((f) => f.path !== "AGENTS.md" && !written.includes(f)).map((f) => ({ ...f, replace: false })),
  ];

  // Decided before anything is written; read from the listings, so case on the file system does not matter.
  const template = templateState(root);
  const templateSkip =
    template.kind === "github-not-folder"
      ? ".github is not a folder"
      : template.kind === "present"
        ? "exists"
        : template.kind === "elsewhere"
          ? `the team's template: ${template.found}`
          : undefined;

  for (const { path, text, replace } of plan) {
    const abs = join(root, path);
    const skip = path === PR_TEMPLATE ? templateSkip : existsSync(abs) && !replace ? "exists" : undefined;
    if (skip) {
      out(`${opts.dryRun ? "would skip" : "skipped"} ${path} (${skip})`);
      continue;
    }
    if (!opts.dryRun) {
      try {
        mkdirSync(dirname(abs), { recursive: true });
        writeFileSync(abs, text);
      } catch (e) {
        throw new Error(`cannot write ${path}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    out(`${opts.dryRun ? "would create" : "created"} ${path}`);
  }
}
