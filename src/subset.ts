/** The JSON Schema subset that dd-dev's config checker reads (ADR-shared-00052). */

const KEYWORDS = new Set(["type", "properties", "required", "additionalProperties", "items", "enum", "const", "minItems", "maxItems", "minLength", "format"]);
const ANNOTATIONS = new Set(["$schema", "title", "description", "default", "examples"]);
const TYPES = new Set(["object", "array", "string", "boolean", "integer"]);
export const GLOB_FORMAT = "dd-dev-glob-1";

/** The first keyword, format or value in `schema` outside ADR-shared-00052's subset, or undefined. */
export function outsideSubset(schema: unknown): string | undefined {
  if (typeof schema !== "object" || schema === null || Array.isArray(schema)) return "a schema that is not an object";
  for (const [k, v] of Object.entries(schema)) {
    if (ANNOTATIONS.has(k)) continue;
    if (!KEYWORDS.has(k)) return `the keyword "${k}"`;
    if (k === "type" && (typeof v !== "string" || !TYPES.has(v))) return `the type ${JSON.stringify(v)}`;
    if (k === "format" && v !== GLOB_FORMAT) return `the format ${JSON.stringify(v)}`;
    if (k === "additionalProperties" && v !== false) return `additionalProperties ${JSON.stringify(v)}`;
    if (k === "required" && !(Array.isArray(v) && v.every((x) => typeof x === "string"))) return "a required list that is not of strings";
    if (k === "enum" && !Array.isArray(v)) return "an enum that is not a list";
    if ((k === "minItems" || k === "maxItems" || k === "minLength") && !Number.isInteger(v)) return `a ${k} that is not an integer`;
    if (k === "properties") {
      if (typeof v !== "object" || v === null || Array.isArray(v)) return "properties that are not an object";
      for (const sub of Object.values(v)) {
        const found = outsideSubset(sub);
        if (found) return found;
      }
    }
    if (k === "items") {
      const found = outsideSubset(v);
      if (found) return found;
    }
  }
  return undefined;
}

