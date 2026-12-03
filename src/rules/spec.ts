import { keyPosition, positionOf, type Repository } from "../load.ts";
import { bullets, findH2, sectionOf } from "../markdown.ts";
import { ADR_ID_IN_TEXT, KEBAB } from "../schema/ids.ts";
import { SpecFrontMatter } from "../schema/spec.ts";
import type { Finding } from "../types.ts";
import { adrsById, finding, LINE1, lineAt, maskInlineCode } from "./common.ts";

export function specRules(repo: Repository): Finding[] {
  const out: Finding[] = [];
  const byId = adrsById(repo);

  // DDV-SPEC-004: layout of docs/specs/
  const reported = new Set<string>();
  for (const path of repo.specFiles) {
    const parts = path.split("/").slice(2);
    if (parts.length === 1) {
      out.push(finding("DDV-SPEC-004", "error", path, LINE1, "Markdown files in docs/specs/ must be inside a capability folder.",
        "Move it to docs/specs/<capability>/spec.md (dd-dev ADR-shared-00022)."));
      continue;
    }
    if (parts.length > 2 && parts[parts.length - 1] === "spec.md") {
      out.push(finding("DDV-SPEC-004", "error", path, LINE1, "A spec must be at docs/specs/<capability>/spec.md, one level deep.",
        "Move it to docs/specs/<capability>/spec.md, or rename it if it is not a spec (dd-dev ADR-shared-00022)."));
    }
    const capability = parts[0]!;
    if (!KEBAB.test(capability) && !reported.has(capability)) {
      reported.add(capability);
      const spec = `docs/specs/${capability}/spec.md`;
      out.push(finding("DDV-SPEC-004", "error", repo.specFiles.includes(spec) ? spec : path, LINE1,
        `Capability name "${capability}" is not lowercase kebab-case.`, "Rename the folder, for example my-capability."));
    }
  }

  for (const file of repo.specs) {
    // DDV-SPEC-001
    const front = file.front;
    /** The `decisions` list when the front matter parsed, for DDV-SPEC-006. */
    let decisionIds: Set<string> | undefined;
    if (!front) {
      out.push(finding("DDV-SPEC-001", "error", file.path, LINE1, "The spec does not start with a front-matter block.",
        "Add front matter with title, owner and decisions (dd-dev ADR-shared-00021)."));
    } else if (front.errors.length) {
      for (const e of front.errors) out.push(finding("DDV-SPEC-001", "error", file.path, e.position, `Front matter is not valid YAML: ${e.message}`));
    } else {
      const result = SpecFrontMatter.safeParse(front.data);
      if (!result.success) {
        for (const issue of result.error.issues) {
          const path = issue.path.filter((p): p is string | number => typeof p !== "symbol");
          if (issue.code === "unrecognized_keys") {
            for (const key of issue.keys) {
              out.push(finding("DDV-SPEC-001", "error", file.path, keyPosition(front, key), `Unknown front-matter key "${key}".`,
                "Allowed keys: title, owner, decisions."));
            }
          } else {
            out.push(finding("DDV-SPEC-001", "error", file.path, positionOf(front, path), `${path.join(".") || "front matter"}: ${issue.message}.`));
          }
        }
      }
      // DDV-SPEC-007: accepted, or superseded after the spec cited it (DDV-SPEC-008 checks that with --base)
      const data = front.data;
      const decisions = data && typeof data === "object" ? (data as { decisions?: unknown }).decisions : undefined;
      if (Array.isArray(decisions)) {
        decisionIds = new Set(decisions.filter((d): d is string => typeof d === "string"));
        decisions.forEach((id, i) => {
          if (typeof id !== "string") return;
          const adr = byId.get(id);
          if (adr && adr.status !== "accepted" && adr.status !== "superseded") {
            out.push(finding("DDV-SPEC-007", "error", file.path, positionOf(front, ["decisions", i]),
              `${id} is ${adr.status ?? "without a status"}; a spec may cite only an accepted ADR, or one superseded after the spec cited it.`,
              "Wait for the ADR to be accepted, or remove it from decisions (dd-dev ADR-shared-00010)."));
          }
        });
      }
    }

    // DDV-SPEC-003
    const dir = file.path.slice(0, file.path.lastIndexOf("/"));
    if (repo.files.includes(`${dir}/design.md`) && !/\]\((\.\/)?design\.md(#[^)]*)?\)/.test(file.text)) {
      out.push(finding("DDV-SPEC-003", "error", file.path, LINE1, "design.md exists next to this spec but the spec does not link to it.",
        "Add a link such as [design](design.md) (dd-dev ADR-shared-00011)."));
    }

    // DDV-SPEC-005
    const choices = findH2(file.body, "Choices");
    const h1 = file.body.headings.find((h) => h.level === 1);
    if (!choices) {
      out.push(finding("DDV-SPEC-005", "error", file.path, h1 ? lineAt(h1.line) : lineAt(file.body.start), "The spec has no \"## Choices\" section.",
        "List each choice: cite its ADR, or start with \"spec-level:\" and say why (dd-dev ADR-shared-00024)."));
      continue;
    }
    const s = sectionOf(file.body, choices);
    const items = bullets(file.body, s.from, s.to);
    if (items.length === 0) {
      out.push(finding("DDV-SPEC-005", "error", file.path, lineAt(choices.line), "The Choices section lists no choices."));
    }
    for (const item of items) {
      const cited = [...maskInlineCode(item.text).matchAll(ADR_ID_IN_TEXT)].map((m) => m[0]).filter((id) => byId.has(id));
      if (item.text.startsWith("spec-level:")) {
        if (!/^spec-level:\s*\S/.test(item.text)) {
          out.push(finding("DDV-SPEC-005", "error", file.path, lineAt(item.line), "The \"spec-level:\" choice gives no reason.",
            "Say why the choice stays inside this spec (dd-dev ADR-shared-00024)."));
        }
      } else if (cited.length === 0) {
        out.push(finding("DDV-SPEC-005", "error", file.path, lineAt(item.line), "Choice neither cites an existing ADR nor starts with \"spec-level:\".",
          "A choice that reaches beyond this spec, is a public interface or is hard to reverse needs an ADR (dd-dev ADR-shared-00024)."));
      }
    }
    // DDV-SPEC-006: every line of the Choices section, so nested bullets and paragraphs count too
    if (decisionIds) {
      for (let n = s.from; n <= s.to; n++) {
        if (file.body.fenced[n - 1]) continue;
        const ids = [...maskInlineCode(file.body.lines[n - 1] ?? "").matchAll(ADR_ID_IN_TEXT)].map((m) => m[0]);
        const missing = [...new Set(ids)].filter((id) => byId.has(id) && !decisionIds.has(id));
        if (missing.length) {
          out.push(finding("DDV-SPEC-006", "error", file.path, lineAt(n), `Choices mentions ${missing.join(", ")}, not listed in decisions.`,
            `Add ${missing.join(", ")} to decisions, or move the mention out of Choices (dd-dev ADR-shared-00021).`));
        }
      }
    }
  }
  return out;
}
