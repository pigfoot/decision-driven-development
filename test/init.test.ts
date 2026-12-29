import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pkg from "../package.json" with { type: "json" };
import { gitRepo } from "./git-helpers.ts";

// These tests start other processes; slow CI runners need more than bun's 5 seconds.
setDefaultTimeout(30_000);

const ROOT = join(import.meta.dir, "..");
const CLI = join(ROOT, "src", "cli.ts");
const STEPS = ["explore", "decide", "spec", "build", "review"];
const SKILLS = [".agents/skills", ".claude/skills"].flatMap((d) => STEPS.map((s) => `${d}/ddd-${s}/SKILL.md`));
const TEMPLATE = ".github/pull_request_template.md";
const STARTER = ["AGENTS.md", "docs/adrs/index.md", ".dd-dev/templates/adr.md", ".dd-dev/templates/spec.md", ".dd-dev/version", ".dd-dev/.gitignore", TEMPLATE, ...SKILLS];
const RULES = 14;
const ADR_ID = /\bADR-[a-z][a-z0-9-]*-\d{5}\b/;

let cleanups: (() => void)[] = [];
afterEach(() => {
  for (const c of cleanups) c();
  cleanups = [];
});

/** A new empty folder inside its own temporary parent. */
function folder(): string {
  const parent = mkdtempSync(join(tmpdir(), "dd-dev-init-"));
  cleanups.push(() => rmSync(parent, { recursive: true, force: true }));
  const dir = join(parent, "repo");
  mkdirSync(dir);
  return dir;
}

function run(...args: string[]) {
  return runIn({}, ...args);
}

function runIn(env: Record<string, string>, ...args: string[]) {
  const r = spawnSync("bun", [CLI, ...args], { encoding: "utf8", env: { ...process.env, ...env } });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

const VALID_ADRS = join(import.meta.dir, "fixtures", "valid", "docs", "adrs");

/** Every file under dir, relative, with `/`. */
function files(dir: string, prefix = ""): string[] {
  return readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap((e) => {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    return e.isDirectory() ? files(dir, rel) : [rel];
  }).sort();
}

/** Lines of AGENTS.md that start a numbered rule, with their continuation lines. */
function rules(agents: string): string[] {
  const out: string[] = [];
  for (const line of agents.split("\n")) {
    if (/^\d+\. /.test(line)) out.push(line);
    else if (out.length && /^ {3,}\S/.test(line)) out[out.length - 1] += ` ${line.trim()}`;
    else if (out.length && line.trim() === "") continue;
  }
  return out;
}

/** AGENTS.md outside code spans and fenced code. */
function outsideCode(text: string): string {
  return text.replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, "");
}

describe("dd-dev init: a new repository passes the validator", () => {
  test("BHV-init-001: write the starter files into an empty folder", () => {
    const dir = folder();
    const r = run("init", dir);
    expect(r.code).toBe(0);
    expect(r.out.trimEnd().split("\n")).toEqual(STARTER.map((p) => `created ${p}`));
    expect(files(dir)).toEqual([...STARTER].sort());
  });

  test("BHV-init-002: pass the validator after init", () => {
    const dir = folder();
    expect(run("init", dir).code).toBe(0);
    const v = run("validate", "--strict", dir);
    expect(v.out).toContain("0 errors, 0 warnings");
    expect(v.code).toBe(0);
  });

  test("BHV-init-003: pass the validator after init with process ADRs", () => {
    const dir = folder();
    expect(run("init", "--process-adrs", dir).code).toBe(0);
    const v = run("validate", "--strict", dir);
    expect(v.out).toContain("0 errors, 0 warnings");
    expect(v.code).toBe(0);
  });

  test("BHV-init-014: pass the validator in a git repository after init, and in its clone", () => {
    const repo = gitRepo();
    cleanups.push(repo.cleanup);
    repo.write("src/main.rs", "fn main() {}\n");
    repo.commit("code");
    expect(run("init", "--process-adrs", repo.dir).code).toBe(0);
    expect(run("validate", "--strict", repo.dir).code).toBe(0);
    repo.commit("init");
    const clone = join(repo.dir, "..", "clone");
    repo.git("clone", "-q", repo.dir, clone);
    expect(run("validate", "--strict", clone).code).toBe(0);
  });
});

describe("dd-dev init: the rules in AGENTS.md", () => {
  test("BHV-init-004: link each rule to its reason at the running version", () => {
    const dir = folder();
    run("init", dir);
    const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
    const base = `https://github.com/pigfoot/decision-driven-development/blob/v${pkg.version}/src/init/process-adrs/`;
    const list = rules(agents);
    expect(list).toHaveLength(RULES);
    expect(list.map((r) => r.match(/\(\[why\]\[r(\d+)\]\)$/)?.[1])).toEqual(list.map((_, i) => String(i + 1)));
    const targets = [...agents.matchAll(/^\[r\d+\]: (\S+)$/gm)].map((m) => m[1]!);
    expect(targets).toHaveLength(RULES);
    expect(new Set(targets).size).toBe(RULES);
    for (const t of targets) {
      expect(t.startsWith(base)).toBe(true);
      expect(existsSync(join(ROOT, "src", "init", "process-adrs", t.slice(base.length)))).toBe(true); // Acceptance 5
    }
    expect(outsideCode(agents)).not.toMatch(ADR_ID);
  });

  test("BHV-init-020: pin the version in .dd-dev/version", () => {
    for (const flags of [[], ["--process-adrs"]]) {
      const dir = folder();
      run("init", ...flags, dir);
      expect(readFileSync(join(dir, ".dd-dev/version"), "utf8")).toBe(`${pkg.version}\n`);
      const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
      const commands = [...agents.matchAll(/^(\S+ \S*dd-dev\S*) (?:validate|index|init)\b/gm)].map((m) => m[1]);
      expect(commands.length).toBeGreaterThan(0);
      for (const c of commands) expect(c).toBe("npx @decision-driven/dd-dev@<version>");
      expect(agents).toContain("`.dd-dev/version`");
      expect(agents).not.toContain("{{");
      for (const p of SKILLS) {
        const skill = readFileSync(join(dir, p), "utf8");
        const runs = [...skill.matchAll(/npx (\S*dd-dev)@([^\s`]+)/g)];
        expect(runs.length).toBeGreaterThan(0);
        for (const m of runs) expect([m[1], m[2]]).toEqual(["@decision-driven/dd-dev", pkg.version]);
      }
    }
  });

  test("BHV-init-005: link each rule to one proposed ADR", () => {
    const dir = folder();
    run("init", "--process-adrs", dir);
    const adrs = files(dir).filter((p) => /^docs\/adrs\/shared-\d{5}-.*\.md$/.test(p));
    expect(adrs).toHaveLength(RULES);
    for (const p of adrs) expect(readFileSync(join(dir, p), "utf8")).toMatch(/^status: proposed$/m);
    const list = rules(readFileSync(join(dir, "AGENTS.md"), "utf8"));
    expect(list).toHaveLength(RULES);
    const linked = list.map((r) => r.match(/\]\((docs\/adrs\/[^)]+)\)/)?.[1]);
    expect(new Set(linked).size).toBe(RULES);
    expect([...linked].sort()).toEqual(adrs);
  });
});

describe("dd-dev init: the skills", () => {
  test("BHV-init-021: write each skill to both folders", () => {
    const dir = folder();
    run("init", dir);
    for (const d of [".agents/skills", ".claude/skills"]) {
      expect(readdirSync(join(dir, d)).sort()).toEqual(STEPS.map((s) => `ddd-${s}`).sort());
      for (const s of STEPS) expect(readdirSync(join(dir, d, `ddd-${s}`))).toEqual(["SKILL.md"]);
    }
    for (const s of STEPS) {
      const a = readFileSync(join(dir, ".agents/skills", `ddd-${s}`, "SKILL.md"));
      expect(readFileSync(join(dir, ".claude/skills", `ddd-${s}`, "SKILL.md"))).toEqual(a);
      const front = a.toString("utf8").match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? "";
      const keys = [...front.matchAll(/^([a-z-]+):/gm)].map((m) => m[1]);
      expect(keys).toEqual(["name", "description"]);
      expect(front).toMatch(new RegExp(`^name: ddd-${s}$`, "m"));
      const desc = front.match(/^description: "(.*)"$/m)?.[1] ?? "";
      expect(desc.length).toBeGreaterThan(0);
      expect(desc.length).toBeLessThanOrEqual(1024);
      expect(a.toString("utf8")).toContain(`dd-dev ${pkg.version}`);
      expect(a.toString("utf8")).not.toContain("{{");
    }
  });
});

const SPEC = readFileSync(join(ROOT, "docs", "specs", "init", "spec.md"), "utf8");
/** The pull request template's text, as the init spec gives it. */
const SPEC_TEMPLATE = SPEC.slice(SPEC.indexOf("### The pull request template\n")).match(/```markdown\n([\s\S]*?)```\n/)![1]!;
const BRANCH_SENTENCE =
  "Write its description from the repository's pull request template (`.github/pull_request_template.md`, or the one " +
  "GitHub reads in this repository; with several in a `PULL_REQUEST_TEMPLATE/` folder, the one that fits the change): " +
  "fill in each of its sections and pass the text with `gh pr create --body-file -`, never a description of another shape.";
const REVIEW_SENTENCE = "Name each section of the repository's pull request template that the pull request's description leaves empty.";
const WORKFLOW_SENTENCE =
  "A pull request's description follows the repository's pull request template, filled in and passed with `gh pr create --body-file -`.";
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/** Whether the listing of `dir/folder` holds an entry named exactly `name`, whatever the file system's case rules. */
function listed(dir: string, folder: string, name: string): boolean {
  return existsSync(join(dir, folder)) && readdirSync(join(dir, folder)).includes(name);
}

function put(dir: string, path: string, text: string) {
  mkdirSync(join(dir, path, ".."), { recursive: true });
  writeFileSync(join(dir, path), text);
}

describe("dd-dev init: the pull request template", () => {
  test("BHV-init-044: write the pull request template", () => {
    const dir = folder();
    const r = run("init", dir);
    expect(r.code).toBe(0);
    expect(readFileSync(join(dir, TEMPLATE), "utf8")).toBe(SPEC_TEMPLATE);
    const lines = r.out.trimEnd().split("\n");
    const at = lines.indexOf(`created ${TEMPLATE}`);
    expect(lines[at - 1]).toBe("created .dd-dev/.gitignore");
    expect(lines[at + 1]).toBe(`created ${SKILLS[0]}`);
  });

  test("BHV-init-045: put the approver's part first in the template", () => {
    const dir = folder();
    run("init", dir);
    const text = readFileSync(join(dir, TEMPLATE), "utf8");
    const headings = [...text.matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1]);
    expect(headings).toEqual([
      "What and why",
      "Kind of change",
      "What you decide",
      "Decisions",
      "Spec and behaviours",
      "Proposed, not yet decided",
      "Checks",
      "Gate paths touched",
    ]);
    expect(text.match(/<details>/g)).toHaveLength(1);
    const open = text.indexOf("<details>");
    const close = text.indexOf("</details>");
    expect(text.indexOf("## What you decide")).toBeLessThan(open);
    expect(text.indexOf("### Decisions")).toBeGreaterThan(open);
    expect(text.indexOf("### Gate paths touched")).toBeLessThan(close);
    expect(text).toMatch(/<summary>[^\n]*<\/summary>\n\n/);
    expect(text).not.toMatch(/\b(ADR|BHV)-[a-z][a-z0-9-]*-\d{3,5}\b/);
  });

  test("BHV-init-046: skip the template when the repository has one in docs", () => {
    const dir = folder();
    put(dir, "docs/pull_request_template.md", "ours\n");
    const r = run("init", dir);
    expect(r.code).toBe(0);
    expect(listed(dir, ".github", "pull_request_template.md")).toBe(false);
    expect(r.out).toContain(`skipped ${TEMPLATE} (the team's template: docs/pull_request_template.md)\n`);
  });

  test("BHV-init-047: find a template by any case and extension", () => {
    const dir = folder();
    put(dir, "Pull_Request_Template.txt", "ours\n");
    const r = run("init", dir);
    expect(listed(dir, ".github", "pull_request_template.md")).toBe(false);
    expect(r.out).toContain(`skipped ${TEMPLATE} (the team's template: Pull_Request_Template.txt)\n`);
  });

  test("BHV-init-048: find a folder of templates", () => {
    const dir = folder();
    put(dir, ".github/PULL_REQUEST_TEMPLATE/feature.md", "ours\n");
    const r = run("init", dir);
    expect(listed(dir, ".github", "pull_request_template.md")).toBe(false);
    expect(r.out).toContain(`skipped ${TEMPLATE} (the team's template: .github/PULL_REQUEST_TEMPLATE)\n`);
  });

  test("BHV-init-049: tell an upper-case template in .github from dd-dev's", () => {
    const dir = folder();
    put(dir, ".github/PULL_REQUEST_TEMPLATE.md", "ours\n");
    const r = run("init", dir);
    expect(readdirSync(join(dir, ".github"))).toEqual(["PULL_REQUEST_TEMPLATE.md"]);
    expect(readFileSync(join(dir, ".github/PULL_REQUEST_TEMPLATE.md"), "utf8")).toBe("ours\n");
    expect(r.out).toContain(`skipped ${TEMPLATE} (the team's template: .github/PULL_REQUEST_TEMPLATE.md)\n`);
  });

  test("BHV-init-050: name the first of several templates", () => {
    const dir = folder();
    put(dir, "docs/pull_request_template.md", "ours\n");
    put(dir, "Pull_Request_Template.txt", "ours\n");
    const r = run("init", dir);
    expect(r.out).toContain(`skipped ${TEMPLATE} (the team's template: Pull_Request_Template.txt)\n`);
  });

  test("BHV-init-051: report the skipped template with --dry-run", () => {
    const dir = folder();
    put(dir, "docs/pull_request_template.md", "ours\n");
    const r = run("init", "--dry-run", dir);
    expect(r.code).toBe(0);
    expect(r.out.trimEnd().split("\n")).toEqual(
      STARTER.map((p) =>
        p === TEMPLATE ? `would skip ${TEMPLATE} (the team's template: docs/pull_request_template.md)` : `would create ${p}`,
      ),
    );
    expect(files(dir)).toEqual(["docs/pull_request_template.md"]);
  });

  test("BHV-init-052: skip the template when .github is a file", () => {
    const dir = folder();
    writeFileSync(join(dir, ".github"), "x");
    const r = run("init", dir);
    expect(r.code).toBe(0);
    expect(r.out).toContain(`skipped ${TEMPLATE} (.github is not a folder)\n`);
    expect(readFileSync(join(dir, ".github"), "utf8")).toBe("x");
    expect(files(dir)).toEqual([".github", ...STARTER.filter((p) => p !== TEMPLATE)].sort());
  });

  test("BHV-init-053: tell agents to follow the template", () => {
    for (const flags of [[], ["--process-adrs"]]) {
      const dir = folder();
      expect(run("init", ...flags, dir).code).toBe(0);
      for (const d of [".agents/skills", ".claude/skills"]) {
        for (const s of ["explore", "decide", "spec", "build"]) {
          const skill = readFileSync(join(dir, d, `ddd-${s}`, "SKILL.md"), "utf8");
          const step = skill.slice(skill.indexOf("**Work on a branch.**")).split(/\n\d+\. /)[0]!;
          expect(oneLine(step)).toEndWith(BRANCH_SENTENCE);
        }
        const review = readFileSync(join(dir, d, "ddd-review", "SKILL.md"), "utf8");
        const check = review.slice(review.indexOf("4. **Check**"), review.indexOf("5. **Write each finding**"));
        expect(oneLine(check)).toEndWith(REVIEW_SENTENCE);
      }
      const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
      const workflow = agents.slice(agents.indexOf("## Workflow\n") + "## Workflow\n".length, agents.indexOf("## Rules\n"));
      expect(oneLine(workflow)).toEndWith(WORKFLOW_SENTENCE);
    }
  });
});

/** The texts of spec:init, "What an ADR holds", each on one line. */
const HOLDS = {
  rule: "An ADR holds the chosen option, its reasons and its commitments: what tells the option apart from the others, and what the ADR promises about later changes. The complete definition, such as every flag, field or pattern, goes in the spec. Rule 1 still says which choices need an ADR, a new flag included.",
  hint: '<What checks the decision: the validator, a test or a review, without naming a validator rule ID; or "Not checked".>',
  outcome:
    "Decision Outcome: the chosen option, its reasons and its *commitments*: what tells it apart from the other options, and what the ADR promises about later changes. For each rule or value, ask: would changing it mean deciding this again, by picking another option or dropping a promise? If so, it is a commitment and stays. If the option and every promise still hold after the change, it belongs in the spec, even when the change would break users: leave it out when the spec already holds it, otherwise show it marked as an example, for the spec step to complete. For a list that grows, say how it may change, not what is in it. Keep a detail that no spec will hold. When it is unclear, ask the user.",
  confirmation: "Confirmation: what the validator, a test or a review checks, without naming a validator rule ID.",
  revise:
    "When an ADR is revised, detail that is not a commitment may move out once the spec holds it in full; the Revisions line says what moved. Never revise an ADR only for this unless the user asks.",
  spec: "Write the complete current definition of what the spec's ADRs decide for this capability: every command, flag, field and pattern, with its edge cases. Link to the spec that already holds a shared one. Include the ADRs' commitments, citing the ADR, and complete whatever they show as an example. Where the spec and a commitment differ, the ADR wins; a commitment changes first in its ADR, with `ddd-decide`.",
  added:
    "a detail added to an ADR's Decision Outcome that a spec holds or will hold, and that is neither a commitment (what tells the option apart from the others, or what the ADR promises about later changes) nor marked as an example; or a validator rule ID added to a Confirmation;",
  specOnly: "a commitment that only a spec states, or that a spec changed without its ADR;",
};
const HOLDS_ADR = "shared-00014-adr-holds-commitments-spec-holds-definition.md";
const RULE_ID = /DDV-[A-Z]+-\d{3}/;

describe("dd-dev init: what an ADR holds", () => {
  test("BHV-init-065: state what an ADR holds as a rule", () => {
    for (const flags of [[], ["--process-adrs"]]) {
      const dir = folder();
      expect(run("init", ...flags, dir).code).toBe(0);
      const agents = readFileSync(join(dir, "AGENTS.md"), "utf8");
      const rule = rules(agents).find((r) => r.startsWith("14. "))!;
      expect(rule).toStartWith(`14. ${HOLDS.rule} (`);
      if (flags.length) {
        expect(rule).toEndWith(`(docs/adrs/${HOLDS_ADR}))`);
        expect(existsSync(join(dir, "docs/adrs", HOLDS_ADR))).toBe(true);
      } else {
        expect(rule).toEndWith("([why][r14])");
        expect(agents).toMatch(new RegExp(`^\\[r14\\]: \\S+/src/init/process-adrs/${HOLDS_ADR.replace(".", "\\.")}$`, "m"));
      }
    }
  });

  test("BHV-init-066: name no validator rule in a process ADR", () => {
    const dir = folder();
    expect(run("init", "--process-adrs", dir).code).toBe(0);
    const adrs = files(dir).filter((p) => p.startsWith("docs/adrs/"));
    expect(adrs).toHaveLength(RULES + 1); // and the index
    expect(adrs.filter((p) => RULE_ID.test(readFileSync(join(dir, p), "utf8")))).toEqual([]);
  });

  test("BHV-init-067: ask for no validator rule in the ADR template", () => {
    const dir = folder();
    expect(run("init", dir).code).toBe(0);
    const template = readFileSync(join(dir, ".dd-dev/templates/adr.md"), "utf8");
    expect(template.split("### Confirmation\n")[1]!.split("\n## ")[0]!.trim()).toBe(HOLDS.hint);
  });

  test("BHV-init-068: tell agents what an ADR and a spec hold", () => {
    const dir = folder();
    expect(run("init", dir).code).toBe(0);
    for (const d of [".agents/skills", ".claude/skills"]) {
      /** The text of one numbered step of a skill, on one line. */
      const step = (skill: string, title: string) => {
        const text = readFileSync(join(dir, d, skill, "SKILL.md"), "utf8");
        expect(text.split(title)).toHaveLength(2);
        return oneLine(text.slice(text.indexOf(title)).split(/\n\d+\. |\n## /)[0]!);
      };
      const draft = step("ddd-decide", "**Draft the ADR**");
      expect(draft).toContain(` * ${HOLDS.outcome}`);
      expect(draft).toContain(` * ${HOLDS.confirmation}`);
      expect(step("ddd-decide", "**Changing an existing decision**")).toContain(` * ${HOLDS.revise}`);
      expect(step("ddd-spec", "**Rules and behaviours.**")).toContain(HOLDS.spec);
      const check = step("ddd-review", "**Check**");
      expect(check).toContain(` * ${HOLDS.added}`);
      expect(check).toContain(` * ${HOLDS.specOnly}`);
    }
  });
});

describe("dd-dev init: the handoff", () => {
  test("BHV-init-022: keep the handoff out of git", () => {
    const repo = gitRepo();
    cleanups.push(repo.cleanup);
    expect(run("init", repo.dir).code).toBe(0);
    repo.write(".dd-dev/HANDOFF.md", "notes\n");
    const status = repo.git("status", "--porcelain", "--untracked-files=all").split("\n").filter(Boolean).map((l) => l.slice(3)).sort();
    expect(status).not.toContain(".dd-dev/HANDOFF.md");
    expect(status).toEqual([...STARTER].sort());
  });
});

describe("dd-dev init: the same files for the same version", () => {
  test("BHV-init-006: write the same bytes in two folders", () => {
    const a = folder();
    const b = folder();
    run("init", "--process-adrs", a);
    run("init", "--process-adrs", b);
    expect(files(a)).toEqual(files(b));
    for (const p of files(a)) expect(readFileSync(join(a, p))).toEqual(readFileSync(join(b, p)));
  });
});

describe("dd-dev init: existing files are kept", () => {
  test("BHV-init-007: keep an existing AGENTS.md", () => {
    const dir = folder();
    writeFileSync(join(dir, "AGENTS.md"), "keep");
    const r = run("init", dir);
    expect(r.code).toBe(0);
    expect(readFileSync(join(dir, "AGENTS.md"), "utf8")).toBe("keep");
    const lines = r.out.trimEnd().split("\n");
    expect(lines[0]).toBe("skipped AGENTS.md (exists)");
    expect(lines.slice(1)).toEqual(STARTER.slice(1).map((p) => `created ${p}`));
  });
});

describe("dd-dev init: existing index and ADRs", () => {
  test("BHV-init-016: keep an existing index", () => {
    const dir = folder();
    mkdirSync(join(dir, "docs", "adrs"), { recursive: true });
    writeFileSync(join(dir, "docs", "adrs", "index.md"), "keep");
    const r = run("init", dir);
    expect(r.code).toBe(0);
    expect(readFileSync(join(dir, "docs", "adrs", "index.md"), "utf8")).toBe("keep");
    expect(r.out).toContain("skipped docs/adrs/index.md (exists)\n");
  });

  test("BHV-init-017: list the ADRs already in the folder in a new index", () => {
    const dir = folder();
    mkdirSync(join(dir, "docs", "adrs"), { recursive: true });
    for (const f of readdirSync(VALID_ADRS)) writeFileSync(join(dir, "docs", "adrs", f), readFileSync(join(VALID_ADRS, f)));
    expect(run("init", dir).code).toBe(0);
    const index = readFileSync(join(dir, "docs", "adrs", "index.md"), "utf8");
    expect(index).toContain("ADR-shared-00001");
    expect(index).toContain("ADR-shared-00002");
    expect(run("validate", "--strict", dir).code).toBe(0);
  });
});

describe("dd-dev init: dry run", () => {
  test("BHV-init-008: write nothing with --dry-run", () => {
    const dir = folder();
    writeFileSync(join(dir, "AGENTS.md"), "x");
    const r = run("init", "--dry-run", dir);
    expect(r.code).toBe(0);
    expect(r.out.trimEnd().split("\n")).toEqual([
      "would skip AGENTS.md (exists)",
      ...STARTER.slice(1).map((p) => `would create ${p}`),
    ]);
    expect(files(dir)).toEqual(["AGENTS.md"]);
  });
});

describe("dd-dev init: process ADRs only in a repository without ADRs", () => {
  test("BHV-init-009: refuse process ADRs where ADRs exist", () => {
    const dir = folder();
    mkdirSync(join(dir, "docs", "adrs", "rejected"), { recursive: true });
    writeFileSync(join(dir, "docs", "adrs", "rejected", "api-00001-first.md"), "x");
    const r = run("init", "--process-adrs", dir);
    expect(r.code).toBe(2);
    expect(r.err).toContain("docs/adrs/rejected/api-00001-first.md");
    expect(r.out).toBe("");
    expect(files(dir)).toEqual(["docs/adrs/rejected/api-00001-first.md"]);
  });

  test("BHV-init-018: refuse process ADRs where an ADR is in docs/adrs", () => {
    const dir = folder();
    mkdirSync(join(dir, "docs", "adrs"), { recursive: true });
    writeFileSync(join(dir, "docs", "adrs", "shared-00001-first.md"), "x");
    const r = run("init", "--process-adrs", dir);
    expect(r.code).toBe(2);
    expect(r.err).toContain("docs/adrs/shared-00001-first.md");
    expect(r.out).toBe("");
    expect(files(dir)).toEqual(["docs/adrs/shared-00001-first.md"]);
  });

  test("BHV-init-023: refuse process ADRs where an AGENTS.md exists", () => {
    const dir = folder();
    writeFileSync(join(dir, "AGENTS.md"), "ours");
    const r = run("init", "--process-adrs", dir);
    expect(r.code).toBe(2);
    expect(r.err).toContain("AGENTS.md");
    expect(r.out).toBe("");
    expect(files(dir)).toEqual(["AGENTS.md"]);
  });

  test("BHV-init-015: switch to process ADRs after a plain init", () => {
    const dir = folder();
    run("init", dir);
    rmSync(join(dir, "AGENTS.md"));
    const r = run("init", "--process-adrs", dir);
    expect(r.code).toBe(0);
    const lines = r.out.trimEnd().split("\n");
    expect(lines[0]).toBe("created AGENTS.md");
    expect(lines.filter((l) => /^created docs\/adrs\/shared-\d{5}-/.test(l))).toHaveLength(RULES);
    expect(lines).toContain("created docs/adrs/index.md");
    expect(lines.slice(-15)).toEqual([".dd-dev/templates/adr.md", ".dd-dev/templates/spec.md", ".dd-dev/version", ".dd-dev/.gitignore", TEMPLATE, ...SKILLS].map((p) => `skipped ${p} (exists)`));
    expect(readFileSync(join(dir, "docs/adrs/index.md"), "utf8")).toContain("ADR-shared-00012");
    expect(run("validate", "--strict", dir).code).toBe(0);
  });
});

describe("dd-dev init: a CLAUDE.md is reported", () => {
  test("BHV-init-010: warn about a CLAUDE.md in the folder", () => {
    const dir = folder();
    writeFileSync(join(dir, "CLAUDE.md"), "x");
    const r = run("init", dir);
    expect(r.code).toBe(0);
    expect(r.err).toContain("CLAUDE.md");
    expect(r.err).toContain("AGENTS.md");
    for (const p of STARTER) expect(existsSync(join(dir, p))).toBe(true);
  });

  test("BHV-init-011: warn about a CLAUDE.local.md in a parent folder", () => {
    const dir = folder();
    writeFileSync(join(dir, "..", "CLAUDE.local.md"), "x");
    const r = run("init", dir);
    expect(r.code).toBe(0);
    expect(r.err).toContain(join(dir, "..", "CLAUDE.local.md").replace(/\/repo\/\.\.\//, "/"));
    for (const p of STARTER) expect(existsSync(join(dir, p))).toBe(true);
  });
});

describe("dd-dev init: the personal CLAUDE.md", () => {
  test("BHV-init-019: no warning for the personal CLAUDE.md", () => {
    const home = folder();
    mkdirSync(join(home, ".claude"));
    writeFileSync(join(home, ".claude", "CLAUDE.md"), "x");
    const dir = join(home, "work");
    mkdirSync(dir);
    const r = runIn({ HOME: home, USERPROFILE: home }, "init", dir);
    expect(r.code).toBe(0);
    expect(r.err).toBe("");
  });
});

describe("dd-dev init: tool failures", () => {
  test("BHV-init-012: fail on a path that is not a folder", () => {
    const dir = folder();
    const file = join(dir, "file.txt");
    writeFileSync(file, "x");
    const r = run("init", file);
    expect(r.code).toBe(2);
    expect(r.err).not.toBe("");
    expect(r.out).toBe("");
  });

  test("BHV-init-013: fail on an unknown flag", () => {
    const dir = folder();
    const r = run("init", "--no-such-flag", dir);
    expect(r.code).toBe(2);
    expect(r.err).toContain("--no-such-flag");
    expect(r.out).toBe("");
    expect(files(dir)).toEqual([]);
  });
});

describe("dd-dev init: content (spec:init Acceptance 3, 4 and 6)", () => {
  const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
  const ruleText = (r: string) => r.replace(/\s*\(\[[^\]]*\](\[[^\]]*\]|\([^)]*\))\)\s*$/, "");

  test("every validator rule a skill names is in the validator's Rules table (Acceptance 3)", () => {
    const table = new Set([...read("docs/specs/validator/spec.md").matchAll(/^\| (DDV-[A-Z]+-\d{3}) \|/gm)].map((m) => m[1]));
    const named = STEPS.flatMap((s) => [...read(`src/init/skills/ddd-${s}/SKILL.md`).matchAll(/DDV-[A-Z]+-\d{3}/g)].map((m) => m[0]));
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((id) => !table.has(id))).toEqual([]);
  });

  test("each template passes the validator once its placeholders are filled in (ADR-init-00002)", () => {
    const dir = folder();
    run("init", dir);
    const fill = (text: string, values: Record<string, string>) =>
      Object.entries(values).reduce((t, [k, v]) => t.replaceAll(k, v), text).replace(/<[^>]*>/g, "text");
    const adr = fill(read("src/init/templates/adr.md"), {
      "<scope>": "shared", "<NNNNN>": "00001", "<path glob>": "src/**", "<option A>": "Keep it", "<option B>": "Drop it",
    });
    writeFileSync(join(dir, "docs", "adrs", "shared-00001-x.md"), adr);
    mkdirSync(join(dir, "docs", "specs", "login"), { recursive: true });
    writeFileSync(join(dir, "docs", "specs", "login", "spec.md"), fill(read("src/init/templates/spec.md"), { "<capability>": "login", "<@handle>": "@alice" }));
    rmSync(join(dir, "docs", "adrs", "index.md"));
    run("index", "--write", dir);
    const v = run("validate", "--strict", dir);
    expect(v.out).toContain("0 errors, 0 warnings");
    expect(v.code).toBe(0);
  });

  test("both AGENTS.md texts state the same rules, each with one process ADR", () => {
    const links = rules(read("src/init/templates/agents-links.md")).map(ruleText);
    const adrs = rules(read("src/init/templates/agents-adrs.md"));
    expect(links).toHaveLength(RULES);
    expect(adrs.map(ruleText)).toEqual(links);
    const targets = adrs.map((r) => r.match(/\]\(docs\/adrs\/([^)]+)\)/)?.[1]);
    expect(new Set(targets).size).toBe(RULES);
    expect([...targets].sort()).toEqual(readdirSync(join(ROOT, "src", "init", "process-adrs")).sort());
  });
});
