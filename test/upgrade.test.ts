import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, relative } from "node:path";
import pkg from "../package.json" with { type: "json" };
import { init } from "../src/init/init.ts";

const ROOT = join(import.meta.dir, "..");
const CLI = join(ROOT, "src", "cli.ts");
const RUNNING = pkg.version;
const PINNED = "0.0.0";
const RULE_NOW = "3. An ADR holds one decision; a second decision gets its own ADR.";
const RULE_THEN = "3. An ADR holds a single decision.";
const PROCESS_ADR = "docs/adrs/shared-00002-madr-full-template.md";
const TEMPLATE = ".github/pull_request_template.md";
const TEMPLATE_URL = `${pkg.repository.url.replace(/^git\+/, "").replace(/\.git$/, "")}/blob/v${RUNNING}/src/init/templates/pull_request_template.md`;
const KEPT = `kept ${TEMPLATE} (edited or the team's own)`;

// Each upgrade starts bun and two stand-in npx processes; slow CI runners need more than bun's 5 seconds.
setDefaultTimeout(30_000);

let cleanups: (() => void)[] = [];
afterEach(() => {
  for (const c of cleanups) c();
  cleanups = [];
});

function tempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** Every file under `dir`, relative, with `/`, mapped to its bytes as text. */
function tree(dir: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const abs = join(d, e.name);
      if (e.isDirectory()) walk(abs);
      else out.set(relative(dir, abs).replaceAll("\\", "/"), readFileSync(abs, "utf8"));
    }
  };
  walk(dir);
  return out;
}

function runInit(dir: string, version: string, processAdrs: boolean) {
  mkdirSync(dir, { recursive: true });
  init(dir, { processAdrs, dryRun: false, version, repository: pkg.repository.url }, () => {});
}

/** What the running version's `init` writes, with or without `--process-adrs`. */
function running(processAdrs = false): Map<string, string> {
  const dir = join(tempDir("dd-dev-running-"), "out");
  runInit(dir, RUNNING, processAdrs);
  return tree(dir);
}

interface Pinned {
  /** The pinned version's two outputs, as the stand-in npx serves them. */
  fixture: string;
  /** A folder on which the pinned version's `init` has run (a copy of one output). */
  dir: string;
}

/**
 * The pinned version 0.0.0: the running version's `init` output at 0.0.0, changed by `edit` to stand for what an
 * earlier release wrote. `dir` is a copy of its default output, or of its --process-adrs output.
 */
function pinned(edit: (out: string, variant: "default" | "process-adrs") => void = () => {}, from: "default" | "process-adrs" = "default"): Pinned {
  const fixture = tempDir("dd-dev-pinned-");
  for (const variant of ["default", "process-adrs"] as const) {
    runInit(join(fixture, variant), PINNED, variant === "process-adrs");
    edit(join(fixture, variant), variant);
  }
  const dir = join(tempDir("dd-dev-upgrade-"), "repo");
  cpSync(join(fixture, from), dir, { recursive: true });
  return { fixture, dir };
}

function replaceIn(path: string, from: string, to: string) {
  const text = readFileSync(path, "utf8");
  if (!text.includes(from)) throw new Error(`${path} lacks ${from}`);
  writeFileSync(path, text.replace(from, to));
}

/** A folder with a stand-in `npx` (and `npx.cmd` for Windows) that copies the fixture's output into its working directory. */
function fakeNpx(): string {
  const bin = tempDir("dd-dev-npx-");
  writeFileSync(
    join(bin, "npx.cjs"),
    `const fs = require("fs"), path = require("path");
const args = process.argv.slice(2);
if (process.env.FAKE_NPX_LOG) fs.appendFileSync(process.env.FAKE_NPX_LOG, args.join(" ") + "\\n");
if (process.env.FAKE_NPX_EXIT) { process.stderr.write("fake npx failure\\n"); process.exit(Number(process.env.FAKE_NPX_EXIT)); }
const variant = args.includes("--process-adrs") ? "process-adrs" : "default";
fs.cpSync(path.join(process.env.FAKE_NPX_FIXTURE, variant), process.cwd(), { recursive: true });
`,
  );
  writeFileSync(join(bin, "npx"), `#!/bin/sh\nexec node "$(dirname "$0")/npx.cjs" "$@"\n`);
  chmodSync(join(bin, "npx"), 0o755);
  writeFileSync(join(bin, "npx.cmd"), `@node "%~dp0npx.cjs" %*\r\n`);
  return bin;
}

function upgrade(dir: string, opts: { fixture?: string; env?: Record<string, string>; args?: string[] } = {}) {
  const env: Record<string, string | undefined> = { ...process.env };
  const pathKey = Object.keys(env).find((k) => k.toUpperCase() === "PATH") ?? "PATH";
  env[pathKey] = `${fakeNpx()}${delimiter}${env[pathKey] ?? ""}`;
  if (opts.fixture) env.FAKE_NPX_FIXTURE = opts.fixture;
  Object.assign(env, opts.env);
  const r = spawnSync("bun", [CLI, "upgrade", ...(opts.args ?? []), dir], { encoding: "utf8", env });
  return { code: r.status, out: r.stdout, err: r.stderr, lines: r.stdout.split("\n").filter(Boolean) };
}

function validateStrict(dir: string) {
  const r = spawnSync("bun", [CLI, "validate", "--strict", dir], { encoding: "utf8" });
  return { code: r.status, out: r.stdout };
}

describe("upgrade command", () => {
  test("BHV-init-028: fail on an unknown upgrade flag", () => {
    const p = pinned();
    const before = tree(p.dir);
    const r = upgrade(p.dir, { fixture: p.fixture, args: ["--no-such-flag"] });
    expect(r.code).toBe(2);
    expect(r.err).toContain("--no-such-flag");
    expect(r.out).toBe("");
    expect(tree(p.dir)).toEqual(before);
  });
});

describe("versions", () => {
  test("BHV-init-024: change nothing at the pinned version", () => {
    const dir = join(tempDir("dd-dev-upgrade-"), "repo");
    runInit(dir, RUNNING, false);
    const before = tree(dir);
    const r = upgrade(dir);
    expect(r.code).toBe(0);
    expect(r.out).toBe("");
    expect(r.err).toContain("npx @decision-driven/dd-dev@latest upgrade");
    expect(tree(dir)).toEqual(before);
  });

  test("BHV-init-025: refuse a downgrade", () => {
    const p = pinned();
    writeFileSync(join(p.dir, ".dd-dev/version"), "99.0.0\n");
    const before = tree(p.dir);
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(2);
    expect(r.err).toContain("downgrading is not supported");
    expect(r.out).toBe("");
    expect(tree(p.dir)).toEqual(before);
  });

  test("BHV-init-026: refuse a missing version file", () => {
    const p = pinned();
    rmSync(join(p.dir, ".dd-dev/version"));
    const before = tree(p.dir);
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(2);
    expect(r.err).toContain("restore .dd-dev/version from the repository's history");
    expect(r.err).not.toContain("init");
    expect(r.out).toBe("");
    expect(tree(p.dir)).toEqual(before);
  });

  test("BHV-init-027: refuse a version file that holds no version", () => {
    const p = pinned();
    writeFileSync(join(p.dir, ".dd-dev/version"), "1.0.0-a&b\n");
    const before = tree(p.dir);
    const log = join(tempDir("dd-dev-log-"), "npx.log");
    const r = upgrade(p.dir, { fixture: p.fixture, env: { FAKE_NPX_LOG: log } });
    expect(r.code).toBe(2);
    expect(r.err).toContain("1.0.0-a&b");
    expect(r.out).toBe("");
    expect(tree(p.dir)).toEqual(before);
    expect(existsSync(log)).toBe(false);
  });
});

describe("the pinned version's files", () => {
  test("BHV-init-029: go on without the pinned version's files", () => {
    const p = pinned();
    writeFileSync(join(p.dir, "AGENTS.md"), `${readFileSync(join(p.dir, "AGENTS.md"), "utf8")}\nOur own rule.\n`);
    rmSync(join(p.dir, ".agents/skills/ddd-build/SKILL.md"));
    const now = running();
    const r = upgrade(p.dir, { fixture: p.fixture, env: { FAKE_NPX_EXIT: "1" } });
    expect(r.code).toBe(0);
    expect(r.err).toContain("not available");
    expect(r.lines).toContain("kept AGENTS.md (edited); new text in AGENTS.md.dd-dev-new");
    expect(readFileSync(join(p.dir, "AGENTS.md.dd-dev-new"), "utf8")).toBe(now.get("AGENTS.md")!);
    expect(existsSync(join(p.dir, "AGENTS.md.dd-dev-diff"))).toBe(false);
    expect(r.lines).toContain("unchanged .dd-dev/templates/adr.md");
    expect(r.lines).toContain("unchanged .dd-dev/templates/spec.md");
    expect(r.lines).toContain("created .agents/skills/ddd-build/SKILL.md");
    expect(r.lines.some((l) => l.startsWith("deleted "))).toBe(false);
    expect(readFileSync(join(p.dir, ".dd-dev/version"), "utf8")).toBe(`${RUNNING}\n`);
  });
});

describe("files dd-dev manages", () => {
  test("BHV-init-030: replace an edited skill and recreate a deleted one", () => {
    const p = pinned();
    writeFileSync(join(p.dir, ".agents/skills/ddd-build/SKILL.md"), "edited\n");
    rmSync(join(p.dir, ".claude/skills"), { recursive: true });
    const now = running();
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(join(p.dir, ".agents/skills/ddd-build/SKILL.md"), "utf8")).toBe(now.get(".agents/skills/ddd-build/SKILL.md")!);
    expect(r.lines).toContain("updated .agents/skills/ddd-build/SKILL.md");
    for (const step of ["explore", "decide", "spec", "build", "review"]) {
      expect(r.lines).toContain(`created .claude/skills/ddd-${step}/SKILL.md`);
    }
    expect(readFileSync(join(p.dir, ".dd-dev/version"), "utf8")).toBe(`${RUNNING}\n`);
    expect(r.lines.at(-1)).toBe("updated .dd-dev/version");
  });

  test("BHV-init-031: delete a managed file the running version retires", () => {
    const p = pinned((out, variant) => {
      if (variant !== "default") return;
      mkdirSync(join(out, ".agents/skills/ddd-old"), { recursive: true });
      writeFileSync(join(out, ".agents/skills/ddd-old/SKILL.md"), "old skill\n");
    });
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(existsSync(join(p.dir, ".agents/skills/ddd-old"))).toBe(false);
    const at = r.lines.indexOf("deleted .agents/skills/ddd-old/SKILL.md");
    expect(at).toBeGreaterThan(r.lines.indexOf("updated .claude/skills/ddd-review/SKILL.md"));
    expect(at).toBe(r.lines.length - 2);
  });
});

describe("the team's files", () => {
  test("BHV-init-032: upgrade the unedited files of an earlier version", () => {
    const p = pinned();
    const now = running();
    const log = join(tempDir("dd-dev-log-"), "npx.log");
    const r = upgrade(p.dir, { fixture: p.fixture, env: { FAKE_NPX_LOG: log } });
    expect(readFileSync(log, "utf8")).toBe(
      `--yes @decision-driven/dd-dev@${PINNED} init .\n--yes @decision-driven/dd-dev@${PINNED} init --process-adrs .\n`,
    );
    expect(r.code).toBe(0);
    const after = tree(p.dir);
    for (const [path, text] of now) {
      if (path === "docs/adrs/index.md") continue;
      expect(after.get(path)).toBe(text);
    }
    expect(r.lines).toContain("updated AGENTS.md");
    expect(r.lines).toContain("unchanged .dd-dev/templates/adr.md");
    expect(r.lines).toContain("updated .dd-dev/version");
    const v = validateStrict(p.dir);
    expect(v.out).toContain("0 errors, 0 warnings");
    expect(v.code).toBe(0);
  });

  test("BHV-init-033: count a copy with CRLF line endings as unedited", () => {
    const p = pinned();
    const path = join(p.dir, ".dd-dev/templates/adr.md");
    writeFileSync(path, readFileSync(path, "utf8").replaceAll("\n", "\r\n"));
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(path, "utf8")).toBe(running().get(".dd-dev/templates/adr.md")!);
    expect(r.lines).toContain("updated .dd-dev/templates/adr.md");
    expect(existsSync(`${path}.dd-dev-new`)).toBe(false);
  });

  test("BHV-init-034: leave a deleted team file deleted", () => {
    const p = pinned();
    rmSync(join(p.dir, ".dd-dev/templates/spec.md"));
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(existsSync(join(p.dir, ".dd-dev/templates/spec.md"))).toBe(false);
    expect(r.lines).toContain("skipped .dd-dev/templates/spec.md (deleted by the team)");
  });

  test("BHV-init-035: create a team file that is new in the running version", () => {
    const p = pinned((out) => rmSync(join(out, ".dd-dev/.gitignore")));
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(join(p.dir, ".dd-dev/.gitignore"), "utf8")).toBe(running().get(".dd-dev/.gitignore")!);
    expect(r.lines).toContain("created .dd-dev/.gitignore");
  });
});

describe("edited team files", () => {
  test("BHV-init-036: keep an edited AGENTS.md and write the changes beside it", () => {
    const p = pinned((out) => replaceIn(join(out, "AGENTS.md"), RULE_NOW, RULE_THEN));
    const team = `${readFileSync(join(p.dir, "AGENTS.md"), "utf8")}\nOur own rule.\n`;
    writeFileSync(join(p.dir, "AGENTS.md"), team);
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(join(p.dir, "AGENTS.md"), "utf8")).toBe(team);
    expect(readFileSync(join(p.dir, "AGENTS.md.dd-dev-new"), "utf8")).toBe(running().get("AGENTS.md")!);
    const diff = readFileSync(join(p.dir, "AGENTS.md.dd-dev-diff"), "utf8").split("\n");
    const changed = diff.filter((l) => (l.startsWith("-") || l.startsWith("+")) && !l.startsWith("---") && !l.startsWith("+++"));
    expect(changed).toHaveLength(2);
    expect(changed[0]).toStartWith(`-${RULE_THEN}`);
    expect(changed[1]).toStartWith(`+${RULE_NOW}`);
    expect(r.lines).toContain("kept AGENTS.md (edited); new text in AGENTS.md.dd-dev-new, changes in AGENTS.md.dd-dev-diff");
  });

  test("BHV-init-037: write nothing beside an edited file that dd-dev did not change", () => {
    const p = pinned();
    const path = join(p.dir, ".dd-dev/templates/adr.md");
    writeFileSync(path, `${readFileSync(path, "utf8")}\nOur note.\n`);
    const before = readFileSync(path, "utf8");
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(path, "utf8")).toBe(before);
    expect(r.lines).toContain("kept .dd-dev/templates/adr.md (edited)");
    expect(existsSync(`${path}.dd-dev-new`)).toBe(false);
    expect(existsSync(`${path}.dd-dev-diff`)).toBe(false);
  });

  test("BHV-init-038: count a release that changes only the links as no change", () => {
    const p = pinned();
    writeFileSync(join(p.dir, "AGENTS.md"), `${readFileSync(join(p.dir, "AGENTS.md"), "utf8")}\nOur own rule.\n`);
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(r.lines).toContain("kept AGENTS.md (edited)");
    expect(existsSync(join(p.dir, "AGENTS.md.dd-dev-new"))).toBe(false);
    expect(existsSync(join(p.dir, "AGENTS.md.dd-dev-diff"))).toBe(false);
  });

  test("BHV-init-039: remove the files left by an earlier upgrade", () => {
    const p = pinned();
    writeFileSync(join(p.dir, "AGENTS.md.dd-dev-new"), "left\n");
    writeFileSync(join(p.dir, "AGENTS.md.dd-dev-diff"), "left\n");
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(r.lines.slice(0, 2)).toEqual(["deleted AGENTS.md.dd-dev-new", "deleted AGENTS.md.dd-dev-diff"]);
    expect(existsSync(join(p.dir, "AGENTS.md.dd-dev-new"))).toBe(false);
    expect(existsSync(join(p.dir, "AGENTS.md.dd-dev-diff"))).toBe(false);
    expect(r.lines).toContain("updated AGENTS.md");
  });

  test("BHV-init-040: write a unified diff", () => {
    const now = running().get(".dd-dev/templates/spec.md")!.split("\n").slice(0, -1);
    const n = now.length;
    const p = pinned((out) => writeFileSync(join(out, ".dd-dev/templates/spec.md"), [...now.slice(0, -1), "old"].join("\n")));
    const path = join(p.dir, ".dd-dev/templates/spec.md");
    writeFileSync(path, `Our heading\n${readFileSync(path, "utf8")}`);
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(`${path}.dd-dev-diff`, "utf8")).toBe(
      [
        `--- .dd-dev/templates/spec.md (dd-dev ${PINNED})`,
        `+++ .dd-dev/templates/spec.md (dd-dev ${RUNNING})`,
        `@@ -${n - 3},4 +${n - 3},4 @@`,
        ...now.slice(n - 4, n - 1).map((l) => ` ${l}`),
        "-old",
        "\\ No newline at end of file",
        `+${now[n - 1]}`,
        "",
      ].join("\n"),
    );
  });
});

describe("ADRs are the team's", () => {
  test("BHV-init-041: leave the ADRs and their AGENTS.md alone", () => {
    const p = pinned((out, variant) => {
      if (variant !== "process-adrs") return;
      replaceIn(join(out, "AGENTS.md"), RULE_NOW, RULE_THEN);
      writeFileSync(join(out, PROCESS_ADR), `${readFileSync(join(out, PROCESS_ADR), "utf8")}\nAn older sentence.\n`);
    }, "process-adrs");
    const adrsBefore = [...tree(p.dir)].filter(([k]) => k.startsWith("docs/adrs/"));
    const agentsBefore = readFileSync(join(p.dir, "AGENTS.md"), "utf8");
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect([...tree(p.dir)].filter(([k]) => k.startsWith("docs/adrs/"))).toEqual(adrsBefore);
    expect(readFileSync(join(p.dir, "AGENTS.md"), "utf8")).toBe(agentsBefore);
    expect(readFileSync(join(p.dir, "AGENTS.md.dd-dev-new"), "utf8")).toBe(running(true).get("AGENTS.md")!);
    expect(existsSync(join(p.dir, "AGENTS.md.dd-dev-diff"))).toBe(true);
    expect(r.err).toContain("dd-dev's process ADRs changed");
    expect(r.err).toContain(`/tree/v${RUNNING}/src/init/process-adrs`);
  });

  test("BHV-init-043: say nothing about process ADRs a folder does not hold", () => {
    const p = pinned((out, variant) => {
      if (variant === "process-adrs") writeFileSync(join(out, PROCESS_ADR), `${readFileSync(join(out, PROCESS_ADR), "utf8")}\nAn older sentence.\n`);
    });
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(r.err).not.toContain("process ADR");
  });
});

/** Whether `.github/` lists an entry named exactly `pull_request_template.md`, whatever the file system's case rules. */
function templateListed(dir: string): boolean {
  return existsSync(join(dir, ".github")) && readdirSync(join(dir, ".github")).includes("pull_request_template.md");
}

/** A pinned version whose template differs from the running version's. */
function pinnedWithOlderTemplate(): Pinned {
  return pinned((out) => replaceIn(join(out, TEMPLATE), "## Kind of change", "## Kind"));
}

function addLine(dir: string, path: string): string {
  const text = `${readFileSync(join(dir, path), "utf8")}\nOur own line.\n`;
  writeFileSync(join(dir, path), text);
  return text;
}

describe("the pull request template in an upgrade", () => {
  test("BHV-init-054: update an unedited pull request template", () => {
    const p = pinnedWithOlderTemplate();
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(join(p.dir, TEMPLATE), "utf8")).toBe(running().get(TEMPLATE)!);
    expect(r.lines).toContain(`updated ${TEMPLATE}`);
  });

  test("BHV-init-055: keep an edited template with a link to dd-dev's", () => {
    const p = pinnedWithOlderTemplate();
    const team = addLine(p.dir, TEMPLATE);
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(join(p.dir, TEMPLATE), "utf8")).toBe(team);
    expect(readdirSync(join(p.dir, ".github"))).toEqual(["pull_request_template.md"]);
    expect(r.lines).toContain(`${KEPT}; dd-dev's template: ${TEMPLATE_URL}`);
  });

  test("BHV-init-056: keep an edited template without a link when dd-dev's did not change", () => {
    const p = pinned();
    const team = addLine(p.dir, TEMPLATE);
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(join(p.dir, TEMPLATE), "utf8")).toBe(team);
    expect(r.lines.filter((l) => l.includes(TEMPLATE))).toEqual([KEPT]);
  });

  test("BHV-init-057: leave a folder at the template's path alone", () => {
    const p = pinned();
    rmSync(join(p.dir, TEMPLATE));
    mkdirSync(join(p.dir, TEMPLATE));
    writeFileSync(join(p.dir, TEMPLATE, "ours.md"), "ours\n");
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readdirSync(join(p.dir, TEMPLATE))).toEqual(["ours.md"]);
    expect(readFileSync(join(p.dir, TEMPLATE, "ours.md"), "utf8")).toBe("ours\n");
    expect(r.lines).toContain(`skipped ${TEMPLATE} (not a regular file)`);
  });

  test("BHV-init-058: skip the template in an upgrade when .github is a file", () => {
    const p = pinned();
    rmSync(join(p.dir, ".github"), { recursive: true });
    writeFileSync(join(p.dir, ".github"), "x");
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(join(p.dir, ".github"), "utf8")).toBe("x");
    expect(r.lines).toContain(`skipped ${TEMPLATE} (.github is not a folder)`);
  });

  test("BHV-init-059: keep a team's upper-case template in .github", () => {
    const p = pinned();
    rmSync(join(p.dir, TEMPLATE));
    writeFileSync(join(p.dir, ".github/PULL_REQUEST_TEMPLATE.md"), "ours\n");
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readdirSync(join(p.dir, ".github"))).toEqual(["PULL_REQUEST_TEMPLATE.md"]);
    expect(readFileSync(join(p.dir, ".github/PULL_REQUEST_TEMPLATE.md"), "utf8")).toBe("ours\n");
    expect(r.lines).toContain(`skipped ${TEMPLATE} (the team's template: .github/PULL_REQUEST_TEMPLATE.md)`);
  });

  test("BHV-init-060: skip the template when the team's is elsewhere", () => {
    const p = pinned();
    rmSync(join(p.dir, TEMPLATE));
    writeFileSync(join(p.dir, "docs/pull_request_template.md"), "ours\n");
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(templateListed(p.dir)).toBe(false);
    expect(r.lines).toContain(`skipped ${TEMPLATE} (the team's template: docs/pull_request_template.md)`);
  });

  test("BHV-init-061: leave a deleted template deleted", () => {
    const p = pinned();
    rmSync(join(p.dir, TEMPLATE));
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(templateListed(p.dir)).toBe(false);
    expect(r.lines).toContain(`skipped ${TEMPLATE} (deleted by the team)`);
  });

  test("BHV-init-062: create the template in an upgrade from a version without one", () => {
    const p = pinned((out) => rmSync(join(out, ".github"), { recursive: true }));
    expect(existsSync(join(p.dir, ".github"))).toBe(false);
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(readFileSync(join(p.dir, TEMPLATE), "utf8")).toBe(running().get(TEMPLATE)!);
    expect(r.lines).toContain(`created ${TEMPLATE}`);
  });

  test("BHV-init-063: keep a template without the pinned version's files", () => {
    const p = pinned();
    const team = addLine(p.dir, TEMPLATE);
    const r = upgrade(p.dir, { fixture: p.fixture, env: { FAKE_NPX_EXIT: "1" } });
    expect(r.code).toBe(0);
    expect(readFileSync(join(p.dir, TEMPLATE), "utf8")).toBe(team);
    expect(readdirSync(join(p.dir, ".github"))).toEqual(["pull_request_template.md"]);
    expect(r.lines.filter((l) => l.includes(TEMPLATE))).toEqual([KEPT]);
  });

  test("BHV-init-064: report the template with upgrade --dry-run", () => {
    const p = pinnedWithOlderTemplate();
    addLine(p.dir, TEMPLATE);
    const before = tree(p.dir);
    const r = upgrade(p.dir, { fixture: p.fixture, args: ["--dry-run"] });
    expect(r.code).toBe(0);
    expect(r.lines).toContain(`would keep ${TEMPLATE} (edited or the team's own); dd-dev's template: ${TEMPLATE_URL}`);
    expect(tree(p.dir)).toEqual(before);
  });

  test("a CRLF copy of an unedited template is updated with LF", () => {
    const p = pinnedWithOlderTemplate();
    writeFileSync(join(p.dir, TEMPLATE), readFileSync(join(p.dir, TEMPLATE), "utf8").replaceAll("\n", "\r\n"));
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.lines).toContain(`updated ${TEMPLATE}`);
    expect(readFileSync(join(p.dir, TEMPLATE), "utf8")).toBe(running().get(TEMPLATE)!);
  });

  test("a template the pinned version did not write is kept with the link unless it is dd-dev's", () => {
    const p = pinned((out) => rmSync(join(out, ".github"), { recursive: true }));
    mkdirSync(join(p.dir, ".github"));
    writeFileSync(join(p.dir, TEMPLATE), "ours\n");
    expect(upgrade(p.dir, { fixture: p.fixture }).lines).toContain(`${KEPT}; dd-dev's template: ${TEMPLATE_URL}`);
    const q = pinned((out) => rmSync(join(out, ".github"), { recursive: true }));
    mkdirSync(join(q.dir, ".github"));
    writeFileSync(join(q.dir, TEMPLATE), running().get(TEMPLATE)!);
    expect(upgrade(q.dir, { fixture: q.fixture }).lines).toContain(`unchanged ${TEMPLATE}`);
  });

  test("an absent template without the pinned version's files is skipped as absent", () => {
    const p = pinned();
    rmSync(join(p.dir, TEMPLATE));
    const r = upgrade(p.dir, { fixture: p.fixture, env: { FAKE_NPX_EXIT: "1" } });
    expect(r.lines).toContain(`skipped ${TEMPLATE} (absent)`);
    expect(templateListed(p.dir)).toBe(false);
  });

  test.skipIf(process.platform === "win32")("a link at the template's path is not a regular file", () => {
    const p = pinned();
    rmSync(join(p.dir, TEMPLATE));
    writeFileSync(join(p.dir, ".github/ours.md"), "ours\n");
    symlinkSync("ours.md", join(p.dir, TEMPLATE));
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.lines).toContain(`skipped ${TEMPLATE} (not a regular file)`);
    expect(readFileSync(join(p.dir, ".github/ours.md"), "utf8")).toBe("ours\n");
  });

  test("the template is reported after .dd-dev/.gitignore", () => {
    const p = pinnedWithOlderTemplate();
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.lines.indexOf(`updated ${TEMPLATE}`)).toBe(r.lines.indexOf("unchanged .dd-dev/.gitignore") + 1);
  });
});

describe("upgrade dry run", () => {
  test("BHV-init-042: write nothing with upgrade --dry-run", () => {
    const p = pinned((out) => replaceIn(join(out, "AGENTS.md"), RULE_NOW, RULE_THEN));
    writeFileSync(join(p.dir, "AGENTS.md"), `${readFileSync(join(p.dir, "AGENTS.md"), "utf8")}\nOur own rule.\n`);
    const before = tree(p.dir);
    const r = upgrade(p.dir, { fixture: p.fixture, args: ["--dry-run"] });
    expect(r.code).toBe(0);
    expect(r.lines).toContain("would keep AGENTS.md (edited); new text in AGENTS.md.dd-dev-new, changes in AGENTS.md.dd-dev-diff");
    expect(r.lines.every((l) => l.startsWith("would "))).toBe(true);
    expect(tree(p.dir)).toEqual(before);
  });
});

test("the pinned version's temporary folders are removed", () => {
  const p = pinned();
  const before = readdirSync(tmpdir()).filter((n) => n.startsWith("dd-dev-pinned-run-"));
  upgrade(p.dir, { fixture: p.fixture });
  const after = readdirSync(tmpdir()).filter((n) => n.startsWith("dd-dev-pinned-run-"));
  expect(after.filter((n) => !before.includes(n))).toEqual([]);
  expect(statSync(p.dir).isDirectory()).toBe(true);
});

test("the temporary folders are removed when the pinned version fails too", () => {
  const p = pinned();
  const before = readdirSync(tmpdir()).filter((n) => n.startsWith("dd-dev-pinned-run-"));
  upgrade(p.dir, { fixture: p.fixture, env: { FAKE_NPX_EXIT: "1" } });
  const after = readdirSync(tmpdir()).filter((n) => n.startsWith("dd-dev-pinned-run-"));
  expect(after.filter((n) => !before.includes(n))).toEqual([]);
});

test("a .dd-dev/version that is a folder is refused with the restore hint", () => {
  const p = pinned();
  rmSync(join(p.dir, ".dd-dev/version"));
  mkdirSync(join(p.dir, ".dd-dev/version"));
  const r = upgrade(p.dir, { fixture: p.fixture });
  expect(r.code).toBe(2);
  expect(r.err).toContain("restore .dd-dev/version from the repository's history");
  expect(r.out).toBe("");
});

// Creating symbolic links on Windows needs a privilege CI runners may lack; the code paths are the same there.
describe.skipIf(process.platform === "win32")("links", () => {
  test("a .claude/skills linked to .agents/skills loses a retired skill once", () => {
    const p = pinned((out, variant) => {
      if (variant !== "default") return;
      mkdirSync(join(out, ".agents/skills/ddd-old"), { recursive: true });
      writeFileSync(join(out, ".agents/skills/ddd-old/SKILL.md"), "old skill\n");
    });
    rmSync(join(p.dir, ".claude/skills"), { recursive: true });
    symlinkSync("../.agents/skills", join(p.dir, ".claude/skills"));
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(0);
    expect(r.lines.filter((l) => l.startsWith("deleted "))).toEqual(["deleted .agents/skills/ddd-old/SKILL.md"]);
    expect(existsSync(join(p.dir, ".agents/skills/ddd-old"))).toBe(false);
    expect(readFileSync(join(p.dir, ".dd-dev/version"), "utf8")).toBe(`${RUNNING}\n`);
  });

  test("nothing is written through a link that leads out of the folder", () => {
    const p = pinned();
    const outside = join(tempDir("dd-dev-outside-"), "version");
    writeFileSync(outside, `${PINNED}\n`);
    rmSync(join(p.dir, ".dd-dev/version"));
    symlinkSync(outside, join(p.dir, ".dd-dev/version"));
    const before = tree(p.dir);
    const r = upgrade(p.dir, { fixture: p.fixture });
    expect(r.code).toBe(2);
    expect(r.err).toContain("leads out of the folder");
    expect(readFileSync(outside, "utf8")).toBe(`${PINNED}\n`);
    expect(tree(p.dir)).toEqual(before);
  });
});
