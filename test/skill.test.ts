import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { gitRepo } from "./git-helpers.ts";
import { brief, makeRepo, type Repo } from "./helpers.ts";

// These tests start other processes; slow CI runners need more than bun's 5 seconds.
setDefaultTimeout(30_000);

const CLI = join(import.meta.dir, "..", "src", "cli.ts");
const AGENTS = ".agents/skills/ddd-build/SKILL.md";
const CLAUDE = ".claude/skills/ddd-build/SKILL.md";
const SKILL = "---\nname: ddd-build\ndescription: \"Build.\"\n---\n\n# ddd-build\n";

let repo: Repo;
afterEach(() => repo?.cleanup());

function skillFindings(): string[] {
  return brief(repo.findings().filter((f) => f.rule === "DDV-SKILL-001"));
}

describe("DDV-SKILL-001 both copies of a skill match", () => {
  test("BHV-validator-186: warn about a skill missing from .claude/skills", () => {
    repo = makeRepo();
    repo.write(AGENTS, SKILL);
    expect(skillFindings()).toEqual([`DDV-SKILL-001 warning ${AGENTS}:1`]);
  });

  test("BHV-validator-187: warn about a skill missing from .agents/skills", () => {
    repo = makeRepo();
    repo.write(CLAUDE, SKILL);
    expect(skillFindings()).toEqual([`DDV-SKILL-001 warning ${CLAUDE}:1`]);
  });

  test("BHV-validator-188: warn about two copies that differ", () => {
    repo = makeRepo();
    repo.write(AGENTS, SKILL);
    repo.write(CLAUDE, `${SKILL}One more line.\n`);
    expect(skillFindings()).toEqual([`DDV-SKILL-001 warning ${CLAUDE}:1`]);
  });

  test("BHV-validator-189: accept matching copies and other skills", () => {
    repo = makeRepo();
    repo.write(AGENTS, SKILL);
    repo.write(CLAUDE, SKILL);
    repo.write(".agents/skills/team-tool/SKILL.md", "---\nname: team-tool\ndescription: \"Ours.\"\n---\n");
    expect(skillFindings()).toEqual([]);
    expect(brief(repo.findings())).toEqual([]);
  });

  test("BHV-validator-190: warn when git ignores the .claude copies", () => {
    const g = gitRepo();
    try {
      g.write(".gitignore", ".claude/\n");
      const init = spawnSync("bun", [CLI, "init", g.dir], { encoding: "utf8" });
      expect(init.status).toBe(0);
      const v = spawnSync("bun", [CLI, "validate", g.dir], { encoding: "utf8" });
      const lines = v.stdout.split("\n").filter((l) => l.includes("DDV-SKILL-001"));
      expect(lines.map((l) => l.split(":")[0]).sort()).toEqual(
        ["build", "decide", "explore", "review", "spec"].map((s) => `.agents/skills/ddd-${s}/SKILL.md`),
      );
      for (const l of lines) expect(l).toMatch(/:1:1 warning DDV-SKILL-001 /);
    } finally {
      g.cleanup();
    }
  });
});
