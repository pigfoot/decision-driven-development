import { z } from "zod";

/**
 * `.dd-dev/config.yaml` (ADR-shared-00042, ADR-shared-00051). Its JSON Schema is emitted with `io: "input"`, copied
 * into `package.json` as `dd-dev.configSchema` and must stay within ADR-shared-00052's subset, so no `.refine`.
 */
const Glob = z.string().meta({ format: "dd-dev-glob-1" });

export const ConfigSchema = z.strictObject({
  "test-files": z
    .strictObject({
      "extend-include": z.array(Glob).optional(),
      "extend-exclude": z.array(Glob).optional(),
    })
    .optional(),
});
