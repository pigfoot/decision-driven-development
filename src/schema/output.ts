import { z } from "zod";

/**
 * `dd-dev validate --json` output, version 1 (ADR-validator-00003). Objects are loose: consumers must accept
 * fields they do not know, because adding a field is not a breaking change.
 */
export const FindingSchema = z.looseObject({
  rule: z.string().regex(/^DDV-[A-Z]+-\d{3}$/),
  severity: z.enum(["error", "warning"]),
  file: z.string(),
  line: z.int().min(1),
  column: z.int().min(1),
  message: z.string(),
  hint: z.string().optional(),
});

export const OutputSchema = z.looseObject({
  version: z.literal(1),
  findings: z.array(FindingSchema),
  summary: z.looseObject({
    errors: z.int().min(0),
    warnings: z.int().min(0),
    files: z.int().min(0),
  }),
});

export type Output = z.infer<typeof OutputSchema>;
