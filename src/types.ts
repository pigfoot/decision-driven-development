export type Severity = "error" | "warning";

/** A type alias, not an interface, so that it fits the loose JSON output schema. */
export type Finding = {
  rule: string;
  severity: Severity;
  /** Path relative to the repository root, with forward slashes. */
  file: string;
  line: number;
  column: number;
  message: string;
  hint?: string;
};

export interface Result {
  findings: Finding[];
  files: number;
}
