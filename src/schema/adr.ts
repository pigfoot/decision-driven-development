import { z } from "zod";
import { ADR_ID } from "./ids.ts";

/**
 * ADR front matter (ADR-shared-00001). The ID format is checked by DDV-ADR-003, so the schema only marks it
 * with a pattern for JSON Schema users and does not reject it here.
 */
export const AdrFrontMatter = z.strictObject({
  id: z.string().meta({ pattern: ADR_ID.source }),
  title: z.string().min(1),
  status: z.enum(["proposed", "accepted", "rejected", "superseded"]),
  scope: z.string().min(1),
  "applies-to": z.array(z.string()),
  "decision-makers": z.array(z.string()),
  revision: z.int().min(1),
  "superseded-by": z.string().nullable(),
  consulted: z.array(z.string()).optional(),
  informed: z.array(z.string()).optional(),
});

export type AdrFrontMatter = z.infer<typeof AdrFrontMatter>;
