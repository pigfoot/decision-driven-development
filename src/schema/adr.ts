import { z } from "zod";
import { ADR_ID } from "./ids.ts";

/** A non-empty list of distinct ADR IDs, as `follows-from` and `depends-on` hold. */
function adrIdList() {
  return z
    .array(z.string().regex(ADR_ID, "must be an ADR ID of the form ADR-<scope>-<NNNNN>"))
    .min(1)
    .superRefine((ids, ctx) => {
      ids.forEach((id, i) => {
        if (ADR_ID.test(id) && ids.indexOf(id) !== i) ctx.addIssue({ code: "custom", message: `repeats ${id}`, path: [i] });
      });
    })
    .meta({ uniqueItems: true });
}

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
  /** The ADRs whose question this one answers (ADR-shared-00053); DDV-REF-001 checks that each exists. */
  "follows-from": adrIdList().optional(),
  /** The ADRs this one's decision rests on (ADR-shared-00055); DDV-REF-001 checks that each exists. */
  "depends-on": adrIdList().optional(),
});

export type AdrFrontMatter = z.infer<typeof AdrFrontMatter>;
