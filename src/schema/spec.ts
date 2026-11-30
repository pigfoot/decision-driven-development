import { z } from "zod";
import { ADR_ID } from "./ids.ts";

/** Spec front matter (ADR-shared-00021). */
export const SpecFrontMatter = z.strictObject({
  title: z.string().min(1),
  owner: z.string().min(1),
  decisions: z.array(z.string().regex(ADR_ID, "must be an ADR ID such as ADR-shared-00001")),
});

export type SpecFrontMatter = z.infer<typeof SpecFrontMatter>;
