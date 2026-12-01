/**
 * DDV-CFG-001 to -003: parsing `.dd-dev/config.yaml` and checking it against a JSON Schema in ADR-shared-00052's
 * subset with dd-dev's own checker. Used for the head's config and for the config that applies.
 */
import { type Document, isMap, isScalar, LineCounter, parseAllDocuments } from "yaml";
import pkg from "../../package.json" with { type: "json" };
import { globProblem } from "../glob.ts";
import type { Position } from "../load.ts";
import { GLOB_FORMAT } from "../subset.ts";

export const CONFIG_FILE = ".dd-dev/config.yaml";

export type JsonSchema = Record<string, unknown>;

export interface ConfigProblem {
  rule: "DDV-CFG-001" | "DDV-CFG-002" | "DDV-CFG-003";
  at: Position;
  message: string;
  hint?: string;
}

const AT_START: Position = { line: 1, column: 1 };

interface Parsed {
  problems: ConfigProblem[];
  doc?: Document;
  counter: LineCounter;
  data: unknown;
}

/** DDV-CFG-001: YAML 1.2, one document, a mapping at the top or nothing but comments, no duplicate key. */
export function parseConfig(text: string): Parsed {
  const counter = new LineCounter();
  const docs = parseAllDocuments(text, { lineCounter: counter, uniqueKeys: true, prettyErrors: false });
  const pos = (offset: number): Position => {
    const p = counter.linePos(offset);
    return { line: p.line, column: p.col };
  };
  const problem = (at: Position, message: string): Parsed => ({
    problems: [{ rule: "DDV-CFG-001", at, message, hint: "Write one YAML mapping, such as `test-files: {}` (dd-dev ADR-shared-00042)." }],
    counter,
    data: undefined,
  });
  if (!Array.isArray(docs)) return problem(AT_START, `${CONFIG_FILE} is not valid YAML.`);
  if (docs.length === 0) return { problems: [], counter, data: null };
  if (docs.length > 1) return problem(pos(docs[1]!.range[0]), `${CONFIG_FILE} holds ${docs.length} YAML documents; it must hold one.`);
  const doc = docs[0]!;
  if (doc.errors.length) {
    return {
      problems: doc.errors.map((e) => ({
        rule: "DDV-CFG-001" as const,
        at: pos(e.pos[0]),
        message: `${CONFIG_FILE} is not valid YAML: ${e.message.split("\n")[0] ?? e.message}`,
      })),
      doc,
      counter,
      data: undefined,
    };
  }
  if (doc.contents === null) return { problems: [], doc, counter, data: null }; // nothing but comments
  const data: unknown = doc.toJS();
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return problem(AT_START, `${CONFIG_FILE} must hold a mapping at the top, not ${kind(data)}.`);
  }
  return { problems: [], doc, counter, data };
}

function kind(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "a list";
  if (typeof v === "object") return "a mapping";
  if (typeof v === "number") return Number.isInteger(v) ? "an integer" : "a number";
  return `a ${typeof v}`;
}

const TYPE_NAMES: Record<string, string> = { object: "a mapping", array: "a list", string: "a string", boolean: "a boolean", integer: "an integer" };

function hasType(v: unknown, type: string): boolean {
  switch (type) {
    case "object":
      return typeof v === "object" && v !== null && !Array.isArray(v);
    case "array":
      return Array.isArray(v);
    case "integer":
      return Number.isInteger(v);
    default:
      return typeof v === type;
  }
}

const shown = (path: (string | number)[]): string => (path.length ? path.join(".") : "the config");

/** Who checks: the running version's own schema, or the schema another version publishes. */
export interface Checker {
  schema: JsonSchema;
  /** The version whose schema it is. */
  version: string;
  own: boolean;
}

/** DDV-CFG-002 and DDV-CFG-003: the config's value against the schema. */
export function checkConfig(parsed: Parsed, checker: Checker): ConfigProblem[] {
  const out: ConfigProblem[] = [];
  if (parsed.data === null || parsed.data === undefined || !parsed.doc) return out;
  const doc = parsed.doc;
  const toPos = (range: [number, number, number] | undefined): Position => {
    if (!range) return AT_START;
    const p = parsed.counter.linePos(range[0]);
    return { line: p.line, column: p.col };
  };
  const valueAt = (path: (string | number)[]): Position =>
    path.length ? toPos((doc.getIn(path, true) as { range?: [number, number, number] } | undefined)?.range) : AT_START;
  const keyAt = (path: (string | number)[]): Position => {
    if (!path.length) return AT_START;
    const parent = path.length === 1 ? doc.contents : doc.getIn(path.slice(0, -1), true);
    if (isMap(parent)) {
      for (const pair of parent.items) {
        if (isScalar(pair.key) && pair.key.value === path[path.length - 1]) return toPos(pair.key.range ?? undefined);
      }
    }
    return valueAt(path);
  };
  const add = (rule: ConfigProblem["rule"], at: Position, message: string, hint?: string) => out.push({ rule, at, message, ...(hint ? { hint } : {}) });

  const check = (schema: JsonSchema, value: unknown, path: (string | number)[]): void => {
    if ("const" in schema && JSON.stringify(schema.const) !== JSON.stringify(value)) {
      add("DDV-CFG-002", valueAt(path), `${shown(path)} must be ${JSON.stringify(schema.const)}.`);
      return;
    }
    if (Array.isArray(schema.enum) && !schema.enum.some((e) => JSON.stringify(e) === JSON.stringify(value))) {
      add("DDV-CFG-002", valueAt(path), `${shown(path)} must be one of ${schema.enum.map((e) => JSON.stringify(e)).join(", ")}.`);
      return;
    }
    const type = schema.type as string | undefined;
    if (type && !hasType(value, type)) {
      add("DDV-CFG-002", valueAt(path), `${shown(path)} must be ${TYPE_NAMES[type]}, not ${kind(value)}.`);
      return;
    }
    if (hasType(value, "object")) {
      const obj = value as Record<string, unknown>;
      const props = (schema.properties ?? {}) as Record<string, JsonSchema>;
      for (const r of (schema.required ?? []) as string[]) {
        if (!Object.hasOwn(obj, r)) add("DDV-CFG-002", keyAt(path), `${shown(path)} lacks the required key "${r}".`);
      }
      for (const [k, v] of Object.entries(obj)) {
        if (Object.hasOwn(props, k)) check(props[k]!, v, [...path, k]);
        else if (schema.additionalProperties === false) {
          const where = path.length ? ` in ${shown(path)}` : "";
          if (checker.own) {
            add("DDV-CFG-002", keyAt([...path, k]), `"${k}"${where} is not a key that dd-dev ${checker.version} knows.`,
              `The key may need a newer dd-dev than ${checker.version}; upgrading in the same pull request (npx ${pkg.name}@latest upgrade) has the head's config checked against the newer version's schema (dd-dev ADR-shared-00052).`);
          } else {
            add("DDV-CFG-002", keyAt([...path, k]), `"${k}"${where} is not a key that dd-dev ${checker.version}, which the head pins, accepts.`,
              `Remove or rename it as dd-dev ${checker.version} describes its config.`);
          }
        }
      }
    }
    if (Array.isArray(value)) {
      if (Number.isInteger(schema.minItems) && value.length < (schema.minItems as number)) {
        add("DDV-CFG-002", valueAt(path), `${shown(path)} must have at least ${schema.minItems} items.`);
      }
      if (Number.isInteger(schema.maxItems) && value.length > (schema.maxItems as number)) {
        add("DDV-CFG-002", valueAt(path), `${shown(path)} must have at most ${schema.maxItems} items.`);
      }
      if (schema.items) value.forEach((v, i) => check(schema.items as JsonSchema, v, [...path, i]));
    }
    if (typeof value === "string") {
      if (Number.isInteger(schema.minLength) && [...value].length < (schema.minLength as number)) {
        add("DDV-CFG-002", valueAt(path), `${shown(path)} must have at least ${schema.minLength} characters.`);
      }
      if (schema.format === GLOB_FORMAT) {
        const problem = globProblem(value);
        if (problem) {
          const entry = value.length > 60 ? `${value.slice(0, 57)}...` : value;
          add("DDV-CFG-003", valueAt(path), `${path.slice(0, -1).join(".")} entry ${JSON.stringify(entry)} ${problem.message}`, problem.hint);
        }
      }
    }
  };
  check(checker.schema, parsed.data, []);
  return out;
}
