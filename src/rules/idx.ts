import { generateIndex } from "../index-gen.ts";
import { INDEX_FILE, type Repository } from "../load.ts";
import type { Finding } from "../types.ts";
import { finding, LINE1 } from "./common.ts";

/** DDV-IDX-001: the committed index equals the generated one. */
export function idxRules(repo: Repository): Finding[] {
  if (repo.adrs.length === 0 && !repo.index) return [];
  // Waits for DDV-ADR-001: `dd-dev index` refuses to run while an ADR's front matter does not parse.
  if (repo.adrs.some((f) => !f.front || f.front.errors.length > 0)) return [];
  const expected = generateIndex(repo);
  if (!repo.index) {
    return [finding("DDV-IDX-001", "error", INDEX_FILE, LINE1, "The ADR index is missing.", "Run: dd-dev index --write")];
  }
  if (repo.index.text.replace(/\r\n?/g, "\n") !== expected) {
    return [finding("DDV-IDX-001", "error", INDEX_FILE, LINE1, "The ADR index is out of date.", "Run: dd-dev index --write")];
  }
  return [];
}
