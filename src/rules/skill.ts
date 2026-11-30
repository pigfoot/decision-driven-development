import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Repository } from "../load.ts";
import type { Finding } from "../types.ts";
import { finding, LINE1 } from "./common.ts";

const SKILL_FILE = /^\.(agents|claude)\/skills\/(ddd-[^/]+)\/SKILL\.md$/;

/** The skill files of the repository (ADR-init-00003): the `ddd-` skills in `.agents/skills/` and `.claude/skills/`. */
export function skillFiles(repo: Repository): string[] {
  return repo.files.filter((p) => SKILL_FILE.test(p));
}

/** DDV-SKILL-001: both copies of each `ddd-` skill exist and have the same bytes. */
export function skillRules(repo: Repository): Finding[] {
  const out: Finding[] = [];
  const present = new Set(skillFiles(repo));
  const names = new Set([...present].map((p) => SKILL_FILE.exec(p)![2]!));
  for (const name of [...names].sort()) {
    const agents = `.agents/skills/${name}/SKILL.md`;
    const claude = `.claude/skills/${name}/SKILL.md`;
    if (!present.has(claude)) {
      out.push(finding("DDV-SKILL-001", "warning", agents, LINE1, `The skill ${name} has no copy in .claude/skills/, so Claude Code does not see it.`,
        `Copy it to ${claude} and commit it; if git ignores .claude/, stop ignoring .claude/skills/.`));
    } else if (!present.has(agents)) {
      out.push(finding("DDV-SKILL-001", "warning", claude, LINE1, `The skill ${name} has no copy in .agents/skills/, so Codex does not see it.`,
        `Copy it to ${agents} and commit it.`));
    } else if (!readFileSync(join(repo.root, agents)).equals(readFileSync(join(repo.root, claude)))) {
      out.push(finding("DDV-SKILL-001", "warning", claude, LINE1, `The two copies of the skill ${name} differ.`,
        `Make ${claude} the same as ${agents}; dd-dev manages both and an upgrade replaces them.`));
    }
  }
  return out;
}
