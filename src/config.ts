/**
 * The config file `.dd-dev/config.yaml` (ADR-shared-00042): parsing it, checking it against a JSON Schema in the
 * subset of ADR-shared-00052 with dd-dev's own checker, and fetching the schema another version publishes.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";
import pkg from "../package.json" with { type: "json" };
import { type Checker, CONFIG_FILE, checkConfig, type JsonSchema, parseConfig } from "./rules/config-check.ts";

export { CONFIG_FILE, type JsonSchema };
export const VERSION_FILE = ".dd-dev/version";
export const RUNNING_VERSION: string = pkg.version;
/** The running version's config schema, which `schema:write` keeps equal to `schema/config.schema.json`. */
export const OWN_SCHEMA: JsonSchema = (pkg as { "dd-dev"?: { configSchema?: JsonSchema } })["dd-dev"]?.configSchema ?? {};
/**
 * The first release that publishes `dd-dev.configSchema`: every version after 0.0.1, pre-releases included
 * (ADR-shared-00052). An earlier version reads no config.
 */
export const FIRST_SCHEMA_RELEASE = "0.0.2-0";
const FETCH_TIMEOUT_MS = 60_000;

/** The settings of a config; every list is empty when there is no config (ADR-shared-00043). */
export interface Config {
  include: string[];
  exclude: string[];
}

export const DEFAULT_CONFIG: Config = { include: [], exclude: [] };

const OWN: Checker = { schema: OWN_SCHEMA, version: RUNNING_VERSION, own: true };

/**
 * The config that applies (ADR-shared-00043), from its text, or the defaults when there is none. An invalid one is a
 * tool failure that names the file, line and problem (ADR-shared-00048).
 */
export function configThatApplies(text: string | undefined, where = CONFIG_FILE): Config {
  if (text === undefined) return DEFAULT_CONFIG;
  const parsed = parseConfig(text);
  const problems = parsed.problems.length ? parsed.problems : checkConfig(parsed, OWN);
  if (problems.length) {
    const lines = problems.map((p) => `${where}:${p.at.line}:${p.at.column}: ${p.message}`);
    throw new Error(`the config that applies is invalid: ${lines.join("; ")}`);
  }
  const files = ((parsed.data ?? {}) as Record<string, unknown>)["test-files"] as { "extend-include"?: string[]; "extend-exclude"?: string[] } | undefined;
  return { include: files?.["extend-include"] ?? [], exclude: files?.["extend-exclude"] ?? [] };
}

/** Fetches what another version publishes; tests replace it only through a stand-in `npm` on PATH. */
export type SchemaFetcher = (version: string, root: string) => JsonSchema | undefined;

/**
 * Runs `npm view <package>@<version> version dd-dev --json` from a new temporary folder outside the root, so npm reads
 * no `.npmrc` or `package.json` of the repository, and returns `dd-dev.configSchema`, or undefined when the version
 * publishes none. Any other result is a tool failure (ADR-shared-00052). `version` has passed the SemVer pattern, so
 * only digits, letters, dots and dashes reach the Windows shell.
 */
export const fetchSchema: SchemaFetcher = (version, root) => {
  const dir = mkdtempSync(join(tmpdir(), "dd-dev-npm-view-"));
  const failed = (why: string): Error => new Error(`cannot read the config schema of ${pkg.name}@${version}: ${why}`);
  try {
    const rel = relative(resolve(root), dir);
    if (!rel.startsWith("..") && !isAbsolute(rel)) throw failed(`the temporary folder ${dir} is inside ${root}, where npm would read its .npmrc; set TMPDIR elsewhere`);
    const args = ["view", `${pkg.name}@${version}`, "version", "dd-dev", "--json"];
    const options = { cwd: dir, encoding: "utf8" as const, timeout: FETCH_TIMEOUT_MS, stdio: ["ignore", "pipe", "pipe"] as ("ignore" | "pipe")[] };
    // On Windows npm is a .cmd file, which needs the shell; one command string, as `dd-dev upgrade` runs npx.
    const r = process.platform === "win32" ? spawnSync(`npm.cmd ${args.join(" ")}`, { ...options, shell: true }) : spawnSync("npm", args, options);
    if ((r.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT" || r.signal) throw failed(`npm view did not finish within ${FETCH_TIMEOUT_MS / 1000} seconds`);
    if (r.error) throw failed(`npm could not run: ${r.error.message}`);
    if (r.status !== 0) {
      const why = (r.stderr ?? "").split("\n").map((l) => l.trim()).filter(Boolean).at(-1);
      throw failed(`npm view exited with ${r.status}${why ? `: ${why}` : ""}`);
    }
    let out: unknown;
    try {
      out = JSON.parse(r.stdout);
    } catch {
      throw failed("npm view printed output that is not JSON");
    }
    if (out === version) return undefined;
    if (typeof out === "object" && out !== null && !Array.isArray(out) && (out as Record<string, unknown>).version === version) {
      const field = (out as Record<string, unknown>)["dd-dev"];
      const schema = typeof field === "object" && field !== null ? (field as Record<string, unknown>).configSchema : undefined;
      if (typeof schema === "object" && schema !== null && !Array.isArray(schema)) return schema as JsonSchema;
      return undefined;
    }
    throw failed("npm view printed output of an unexpected form");
  } finally {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
    } catch {
      // Left for the system to clean up.
    }
  }
};

export { outsideSubset } from "./subset.ts";
