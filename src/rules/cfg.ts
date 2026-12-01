import { FIRST_SCHEMA_RELEASE, OWN_SCHEMA, RUNNING_VERSION, type SchemaFetcher, VERSION_FILE } from "../config.ts";
import { outsideSubset } from "../subset.ts";
import { CONFIG_FILE, type Checker, checkConfig, parseConfig } from "./config-check.ts";
import { compareVersions, isVersion, pinnedVersion } from "../version.ts";
import type { Finding } from "../types.ts";
import { finding, LINE1 } from "./common.ts";

export interface HeadFiles {
  /** The head's `.dd-dev/config.yaml`, when it has one. */
  config?: string;
  /** The head's `.dd-dev/version`, when it has one. */
  version?: string;
}

/**
 * DDV-CFG-001 to -005: the head's config under `--base`, checked against the running version's schema or the one
 * the head's pinned version publishes (ADR-shared-00048, ADR-shared-00052).
 */
export function cfgRules(head: HeadFiles, fetch: SchemaFetcher, root: string): Finding[] {
  if (head.config === undefined) return [];
  const parsed = parseConfig(head.config);
  // A config that is empty or holds only comments sets nothing, like a missing file: nothing is checked or fetched.
  if (!parsed.problems.length && parsed.data === null) return [];
  const pinned = head.version === undefined ? undefined : pinnedVersion(head.version);
  const other = pinned !== undefined && pinned !== RUNNING_VERSION;
  if (other && isVersion(pinned) && compareVersions(pinned, FIRST_SCHEMA_RELEASE) < 0) {
    return [finding("DDV-CFG-005", "warning", VERSION_FILE, LINE1, `dd-dev ${pinned}, which the head pins, publishes no config schema, so the head's config is not checked.`,
      "That version reads no config; upgrade to a later one to have the config checked (dd-dev ADR-shared-00052).")];
  }
  const out = parsed.problems.map((p) => finding(p.rule, "error", CONFIG_FILE, p.at, p.message, p.hint));
  let checker: Checker = { schema: OWN_SCHEMA, version: RUNNING_VERSION, own: true };
  if (other) {
    if (!isVersion(pinned)) {
      out.push(finding("DDV-CFG-004", "error", VERSION_FILE, LINE1, `${VERSION_FILE} holds ${JSON.stringify(pinned)}, which is not a version, so the head's config cannot be checked.`,
        "Write one version, such as 1.2.3; npx @decision-driven/dd-dev@latest upgrade writes the file (dd-dev ADR-shared-00052)."));
      return out;
    }
    if (out.length) return out; // a config that does not parse is not checked further, so nothing is fetched
    const schema = fetch(pinned, root);
    if (schema === undefined) {
      throw new Error(`dd-dev ${pinned}, which the head pins, should publish its config schema but does not`);
    }
    const outside = outsideSubset(schema);
    if (outside) {
      return [finding("DDV-CFG-004", "error", VERSION_FILE, LINE1, `The config schema of dd-dev ${pinned}, which the head pins, uses ${outside}, which dd-dev ${RUNNING_VERSION} cannot check.`,
        "Upgrade through a release whose checker knows it, one pull request at a time (dd-dev ADR-shared-00052).")];
    }
    checker = { schema, version: pinned, own: false };
  }
  if (out.length) return out;
  return checkConfig(parsed, checker).map((p) => finding(p.rule, "error", CONFIG_FILE, p.at, p.message, p.hint));
}
