import { keyPosition, positionOf, type Repository, TASK_DIR } from "../load.ts";
import { TaskFrontMatter } from "../schema/task.ts";
import type { Finding } from "../types.ts";
import { behaviourModel } from "./bhv.ts";
import { finding, LINE1 } from "./common.ts";

const TASK_NAME = /^(\d{4})-(\d{2})-(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

function validDate(y: number, m: number, d: number): boolean {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** DDV-TASK-001 to -004 (ADR-shared-00032). */
export function taskRules(repo: Repository): Finding[] {
  const out: Finding[] = [];

  // DDV-TASK-002: names and layout.
  for (const path of repo.taskFiles) {
    const parts = path.slice(TASK_DIR.length + 1).split("/");
    if (parts.length === 2 && parts[0] === "archive") continue;
    if (parts.length > 1) {
      out.push(finding("DDV-TASK-002", "error", path, LINE1, "Task files sit directly in docs/tasks/ or, when finished, in docs/tasks/archive/.",
        "Move the file (dd-dev ADR-shared-00032)."));
      continue;
    }
    const m = TASK_NAME.exec(parts[0]!);
    if (!m || !validDate(Number(m[1]), Number(m[2]), Number(m[3]))) {
      out.push(finding("DDV-TASK-002", "error", path, LINE1, `Task file name "${parts[0]}" is not <YYYY-MM-DD>-<slug>.md with a valid date.`,
        "Name it after the day it was created, for example 2026-11-29-french-greeting.md (dd-dev ADR-shared-00032)."));
    }
  }

  const behaviours = behaviourModel(repo).byId;
  for (const file of repo.tasks) {
    // DDV-TASK-001
    const front = file.front;
    if (!front) {
      out.push(finding("DDV-TASK-001", "error", file.path, LINE1, "The task file does not start with a front-matter block.",
        "Add front matter with title, owner and behaviours (dd-dev ADR-shared-00032)."));
      continue;
    }
    if (front.errors.length) {
      for (const e of front.errors) out.push(finding("DDV-TASK-001", "error", file.path, e.position, `Front matter is not valid YAML: ${e.message}`));
      continue;
    }
    const result = TaskFrontMatter.safeParse(front.data);
    if (!result.success) {
      for (const issue of result.error.issues) {
        const path = issue.path.filter((p): p is string | number => typeof p !== "symbol");
        if (issue.code === "unrecognized_keys") {
          for (const key of issue.keys) {
            out.push(finding("DDV-TASK-001", "error", file.path, keyPosition(front, key), `Unknown front-matter key "${key}".`,
              "Allowed keys: title, owner, behaviours."));
          }
        } else {
          out.push(finding("DDV-TASK-001", "error", file.path, positionOf(front, path), `${path.join(".") || "front matter"}: ${issue.message}.`));
        }
      }
    }
    const listed = (front.data as { behaviours?: unknown } | null)?.behaviours;
    if (!Array.isArray(listed)) continue;

    // DDV-TASK-003
    let allKnown = listed.length > 0;
    listed.forEach((id, i) => {
      if (typeof id === "string" && behaviours.has(id)) return;
      allKnown = false;
      if (typeof id !== "string") return; // reported by DDV-TASK-001
      out.push(finding("DDV-TASK-003", "error", file.path, positionOf(front, ["behaviours", i]), `${id} is not defined in any spec.`,
        "List behaviour IDs from the specs this change builds (dd-dev ADR-shared-00032)."));
    });

    // DDV-TASK-004
    if (allKnown && listed.every((id) => ["active", "retired"].includes(behaviours.get(id as string)!.state ?? ""))) {
      out.push(finding("DDV-TASK-004", "warning", file.path, keyPosition(front, "behaviours"),
        "Every behaviour this task file lists is active or retired, so the change is finished.",
        "Move the file to docs/tasks/archive/ (dd-dev ADR-shared-00032)."));
    }
  }
  return out;
}
