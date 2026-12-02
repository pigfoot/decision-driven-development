/**
 * `dd-dev upgrade` (spec:init, Upgrade command to Upgrade dry run): brings the files an earlier version's `init` wrote
 * to the running version (ADR-init-00004 to -00008).
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { ADR_DIR, INDEX_FILE } from "../load.ts";
import { changedLines, unifiedDiff } from "./diff.ts";
import { repositoryWebUrl, starterFiles } from "./init.ts";
import { PR_TEMPLATE, templateState } from "./pr-template.ts";
import { compareVersions, isVersion, pinnedVersion } from "../version.ts";

export interface UpgradeOptions {
  dryRun: boolean;
  /** The running dd-dev version. */
  version: string;
  /** The package name, for `npx <name>@<pinned version>`. */
  packageName: string;
  /** The repository URL from the package metadata. */
  repository: string;
}

/** The pinned version's two `init` outputs, path → text, or why they are not available. */
export type PinnedFiles = { default: Map<string, string>; processAdrs: Map<string, string> } | { error: string };

/** The team's files, in `init`'s order (ADR-init-00002). */
const TEAM = ["AGENTS.md", ".dd-dev/templates/adr.md", ".dd-dev/templates/spec.md", ".dd-dev/.gitignore"];
const VERSION_FILE = ".dd-dev/version";
const isSkill = (path: string) => path.startsWith(".agents/skills/") || path.startsWith(".claude/skills/");

/** Every file under `dir`, relative with `/`, mapped to its text. */
function readTree(dir: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const abs = join(d, e.name);
      if (e.isDirectory()) walk(abs);
      else if (e.isFile()) out.set(relative(dir, abs).replaceAll("\\", "/"), readFileSync(abs, "utf8"));
    }
  };
  walk(dir);
  return out;
}

/**
 * Runs the pinned version's `init`, without and with `--process-adrs`, each in a new temporary folder, through npx
 * (ADR-init-00005). `pinned` has passed `isVersion`, so only digits, letters, dots and dashes reach the Windows shell.
 */
export function runPinned(packageName: string, pinned: string): PinnedFiles {
  const outputs: Map<string, string>[] = [];
  for (const flags of [[], ["--process-adrs"]]) {
    let dir: string;
    try {
      dir = mkdtempSync(join(tmpdir(), "dd-dev-pinned-run-"));
    } catch (e) {
      return { error: `cannot create a temporary folder: ${e instanceof Error ? e.message : String(e)}` };
    }
    try {
      const args = ["--yes", `${packageName}@${pinned}`, "init", ...flags, "."];
      const options = { cwd: dir, encoding: "utf8" as const, timeout: 120_000, stdio: ["ignore", "pipe", "pipe"] as ("ignore" | "pipe")[] };
      // On Windows npx is a .cmd file, which needs the shell. One command string, rather than arguments with
      // `shell: true` (deprecated, DEP0190); it holds only the package name and the checked version.
      const r =
        process.platform === "win32" ? spawnSync(`npx.cmd ${args.join(" ")}`, { ...options, shell: true }) : spawnSync("npx", args, options);
      const why = (r.stderr ?? "").split("\n").map((l) => l.trim()).filter(Boolean).at(-1);
      if ((r.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT" || r.signal) {
        return { error: `npx did not finish within 120 seconds` };
      }
      if (r.error) return { error: `npx could not run: ${r.error.message}` };
      if (r.status !== 0) return { error: `npx exited with ${r.status}${why ? `: ${why}` : ""}` };
      const files = readTree(dir);
      if (files.get(VERSION_FILE)?.trim() !== pinned) return { error: `its init did not write ${VERSION_FILE} with ${pinned}` };
      outputs.push(files);
    } finally {
      try {
        rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
      } catch {
        // A folder npx still holds open (Windows, after a time-out) is left for the system to clean up.
      }
    }
  }
  return { default: outputs[0]!, processAdrs: outputs[1]! };
}

type Action = { line: string; write?: [string, string][]; remove?: string };

/**
 * Plans and makes the upgrade, reporting each file through `out` and messages through `err`; throws an Error for a
 * tool failure. Every check that can fail is made before anything is written.
 */
export function upgrade(
  root: string,
  opts: UpgradeOptions,
  pinnedFiles: (pinned: string) => PinnedFiles,
  out: (line: string) => void,
  err: (line: string) => void,
): void {
  if (!existsSync(root) || !statSync(root).isDirectory()) throw new Error(`not a directory: ${root}`);
  const versionPath = join(root, VERSION_FILE);
  const restore = `restore ${VERSION_FILE} from the repository's history (git log -- ${VERSION_FILE}) and run the upgrade again`;
  if (!existsSync(versionPath)) throw new Error(`${VERSION_FILE} is missing, so the pinned version is unknown; ${restore}`);
  if (!statSync(versionPath).isFile()) throw new Error(`${VERSION_FILE} is not a file; ${restore}`);
  const pinned = pinnedVersion(readFileSync(versionPath, "utf8"));
  if (!isVersion(pinned)) throw new Error(`${VERSION_FILE} holds ${JSON.stringify(pinned)}, which is not a version; ${restore}`);
  const order = compareVersions(pinned, opts.version);
  if (order === 0) {
    err(`dd-dev: already at ${pinned}; to upgrade to the newest release, run npx ${opts.packageName}@latest upgrade`);
    return;
  }
  if (order > 0) throw new Error(`${VERSION_FILE} pins ${pinned}, later than this dd-dev ${opts.version}; downgrading is not supported`);

  const old = pinnedFiles(pinned);
  const have = "error" in old ? undefined : old;
  if (!have) {
    err(
      `dd-dev: warning: the files of dd-dev ${pinned} are not available (${(old as { error: string }).error}); an edited AGENTS.md or .dd-dev template gets the new text beside it without a diff, and no file is deleted`,
    );
  }
  const now = {
    default: new Map(starterFiles({ processAdrs: false, version: opts.version, repository: opts.repository }).map((f) => [f.path, f.text])),
    processAdrs: new Map(starterFiles({ processAdrs: true, version: opts.version, repository: opts.repository }).map((f) => [f.path, f.text])),
  };
  const read = (path: string) => {
    const abs = join(root, path);
    return existsSync(abs) ? readFileSync(abs, "utf8") : undefined;
  };
  const lf = (text: string) => text.replaceAll("\r\n", "\n");
  const actions: Action[] = [];

  // 1. Files left by an earlier upgrade (ADR-init-00006).
  for (const path of TEAM) {
    for (const suffix of [".dd-dev-new", ".dd-dev-diff"]) {
      if (existsSync(join(root, path + suffix))) actions.push({ line: `deleted ${path}${suffix}`, remove: path + suffix });
    }
  }

  // 2. The team's files (ADR-init-00005, -00007, -00008).
  const links = (version: string) => `/blob/v${version}/src/init/process-adrs/`;
  const keepWithNew = (path: string, text: string): Action => ({
    line: `kept ${path} (edited); new text in ${path}.dd-dev-new`,
    write: [[`${path}.dd-dev-new`, text]],
  });
  const writeOrSame = (path: string, current: string | undefined, text: string): Action =>
    current === undefined
      ? { line: `created ${path}`, write: [[path, text]] }
      : current === text
        ? { line: `unchanged ${path}` }
        : { line: `updated ${path}`, write: [[path, text]] };
  for (const path of TEAM) {
    const newDefault = now.default.get(path);
    if (newDefault === undefined) continue;
    const current = read(path);
    if (!have) {
      if (current === undefined) {
        actions.push({ line: `skipped ${path} (absent)` });
        continue;
      }
      const useProcess = path === "AGENTS.md" && changedLines(lf(current), now.processAdrs.get(path)!) < changedLines(lf(current), newDefault);
      const text = useProcess ? now.processAdrs.get(path)! : newDefault;
      actions.push(lf(current) === text ? writeOrSame(path, current, text) : keepWithNew(path, text));
      continue;
    }
    const oldDefault = have.default.get(path);
    const oldProcess = have.processAdrs.get(path);
    if (current === undefined) {
      actions.push(oldDefault !== undefined ? { line: `skipped ${path} (deleted by the team)` } : { line: `created ${path}`, write: [[path, newDefault]] });
      continue;
    }
    if (oldDefault === undefined && oldProcess === undefined) {
      actions.push(lf(current) === newDefault ? writeOrSame(path, current, newDefault) : keepWithNew(path, newDefault));
      continue;
    }
    const text = lf(current);
    const useProcess =
      path === "AGENTS.md" && oldProcess !== undefined && (oldDefault === undefined || changedLines(text, oldProcess) < changedLines(text, oldDefault));
    const oldText = (useProcess ? oldProcess : oldDefault) ?? oldProcess!;
    const newText = (useProcess ? now.processAdrs.get(path) : newDefault) ?? newDefault;
    // An AGENTS.md written with --process-adrs counts as edited, even unchanged (ADR-init-00007).
    const unedited = !(path === "AGENTS.md" && useProcess) && (text === oldDefault || text === oldProcess);
    if (unedited) {
      actions.push(writeOrSame(path, current, newText));
      continue;
    }
    const oldCompared = path === "AGENTS.md" && !useProcess ? oldText.replaceAll(links(pinned), links(opts.version)) : oldText;
    if (oldCompared === newText) {
      actions.push({ line: `kept ${path} (edited)` });
      continue;
    }
    actions.push({
      line: `kept ${path} (edited); new text in ${path}.dd-dev-new, changes in ${path}.dd-dev-diff`,
      write: [
        [`${path}.dd-dev-new`, newText],
        [`${path}.dd-dev-diff`, unifiedDiff(oldCompared, newText, `${path} (dd-dev ${pinned})`, `${path} (dd-dev ${opts.version})`)],
      ],
    });
  }

  // The pull request template, after the team files: replaced only when unedited, never recreated (ADR-init-00012).
  actions.push(templateAction(root, have, now.default.get(PR_TEMPLATE)!, opts));

  // 3. The managed files the running version writes, then 4. those it retires (ADR-init-00008).
  for (const [path, text] of now.default) {
    if (isSkill(path)) actions.push(writeOrSame(path, read(path), text));
  }
  if (have) {
    const seen = new Set<string>();
    const retired = [...have.default.keys()].filter((p) => isSkill(p) && !now.default.has(p) && existsSync(join(root, p))).sort();
    for (const path of retired) {
      // .claude/skills may be a link to .agents/skills: the same file is deleted once.
      const real = realpathSync(join(root, path));
      if (seen.has(real)) continue;
      seen.add(real);
      actions.push({ line: `deleted ${path}`, remove: path });
    }
  }

  // 5. The pinned version, last.
  actions.push(writeOrSame(VERSION_FILE, read(VERSION_FILE), now.default.get(VERSION_FILE)!));

  // dd-dev's process ADRs changed, and the folder holds them (ADR-init-00007).
  if (have) {
    const processAdrs = (files: Map<string, string>) =>
      new Map([...files].filter(([p]) => p.startsWith(`${ADR_DIR}/`) && p !== INDEX_FILE && !p.slice(ADR_DIR.length + 1).includes("/")));
    const before = processAdrs(have.processAdrs);
    const after = processAdrs(now.processAdrs);
    const held = [...before.keys()].some((p) => existsSync(join(root, p)));
    const changed = before.size !== after.size || [...before].some(([p, t]) => after.get(p) !== t);
    if (held && changed) {
      err(
        `dd-dev: dd-dev's process ADRs changed in ${opts.version}; the ADRs in ${ADR_DIR}/ are yours to revise. See ${repositoryWebUrl(opts.repository)}/tree/v${opts.version}/src/init/process-adrs`,
      );
    }
  }

  // Nothing is written or deleted through a link that leads out of the folder.
  const realRoot = realpathSync(root);
  for (const a of actions) {
    for (const path of [...(a.remove ? [a.remove] : []), ...(a.write ?? []).map(([p]) => p)]) {
      let probe = join(root, path);
      while (!existsSync(probe) && probe !== dirname(probe)) probe = dirname(probe);
      const real = realpathSync(probe);
      if (real !== realRoot && !real.startsWith(realRoot + sep)) {
        throw new Error(`${path} leads out of the folder, through a link to ${real}; the upgrade changes nothing outside ${root}`);
      }
    }
  }

  for (const a of actions) {
    if (!opts.dryRun) {
      let current = a.remove ?? a.write?.[0]?.[0];
      const done: string[] = [];
      try {
        if (a.remove) {
          rmSync(join(root, a.remove), { force: true });
          const folder = dirname(join(root, a.remove));
          if (isSkill(a.remove) && existsSync(folder) && readdirSync(folder).length === 0) rmdirSync(folder);
        }
        for (const [path, text] of a.write ?? []) {
          current = path;
          mkdirSync(dirname(join(root, path)), { recursive: true });
          writeFileSync(join(root, path), text);
          done.push(path);
        }
      } catch (e) {
        // Files of this action already written stay, and are reported before the failure.
        for (const path of done) out(`created ${path}`);
        throw new Error(`cannot change ${current}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    out(opts.dryRun ? dryRunLine(a.line) : a.line);
  }
}

/** What an upgrade does with `.github/pull_request_template.md`, by the table of spec:init in its order. */
function templateAction(
  root: string,
  have: { default: Map<string, string> } | undefined,
  text: string,
  opts: Pick<UpgradeOptions, "version" | "repository">,
): Action {
  const state = templateState(root);
  const skipped = (why: string): Action => ({ line: `skipped ${PR_TEMPLATE} (${why})` });
  if (state.kind === "github-not-folder") return skipped(".github is not a folder");
  if (state.kind === "elsewhere") return skipped(`the team's template: ${state.found}`);
  if (state.kind === "absent") {
    if (!have) return skipped("absent");
    if (have.default.has(PR_TEMPLATE)) return skipped("deleted by the team");
    return { line: `created ${PR_TEMPLATE}`, write: [[PR_TEMPLATE, text]] };
  }
  if (!state.regular) return skipped("not a regular file");
  const current = readFileSync(join(root, PR_TEMPLATE), "utf8");
  const asLf = current.replaceAll("\r\n", "\n");
  const old = have?.default.get(PR_TEMPLATE);
  // Unedited: the pinned version's template, or the running version's when the pinned version wrote none.
  if (asLf === (old ?? text)) {
    return current === text ? { line: `unchanged ${PR_TEMPLATE}` } : { line: `updated ${PR_TEMPLATE}`, write: [[PR_TEMPLATE, text]] };
  }
  const kept = `kept ${PR_TEMPLATE} (edited or the team's own)`;
  // The link only when dd-dev's template changed since the pinned version, and only with that version's files.
  if (!have || old === text) return { line: kept };
  const url = `${repositoryWebUrl(opts.repository)}/blob/v${opts.version}/src/init/templates/pull_request_template.md`;
  return { line: `${kept}; dd-dev's template: ${url}` };
}

const BASE_FORM: Record<string, string> = {
  updated: "update",
  unchanged: "leave unchanged",
  created: "create",
  deleted: "delete",
  kept: "keep",
  skipped: "skip",
};

function dryRunLine(line: string): string {
  const space = line.indexOf(" ");
  return `would ${BASE_FORM[line.slice(0, space)]}${line.slice(space)}`;
}
