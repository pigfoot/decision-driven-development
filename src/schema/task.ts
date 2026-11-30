import { z } from "zod";

/** Task-file front matter (ADR-shared-00032). */
export const TaskFrontMatter = z.strictObject({
  title: z.string().min(1),
  owner: z.string().min(1),
  behaviours: z.array(z.string()).min(1),
});

export type TaskFrontMatter = z.infer<typeof TaskFrontMatter>;
