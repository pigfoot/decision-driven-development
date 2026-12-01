/** Versions as SemVer 2.0.0 defines them, used by `dd-dev upgrade` and the config checks. */

/** A version as SemVer 2.0.0 defines one, without build metadata (spec:init, Versions). */
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?$/;

/** SemVer 2.0.0 precedence (section 11): negative when `a` comes first. Both must match SEMVER. */
export function compareVersions(a: string, b: string): number {
  const pa = SEMVER.exec(a)!;
  const pb = SEMVER.exec(b)!;
  for (let i = 1; i <= 3; i++) {
    const d = compareNumbers(pa[i]!, pb[i]!);
    if (d !== 0) return d;
  }
  const ra = pa[4];
  const rb = pb[4];
  if (ra === undefined || rb === undefined) return ra === rb ? 0 : ra === undefined ? 1 : -1;
  const xa = ra.split(".");
  const xb = rb.split(".");
  for (let i = 0; i < Math.max(xa.length, xb.length); i++) {
    const s = xa[i];
    const t = xb[i];
    if (s === undefined || t === undefined) return s === undefined ? -1 : 1;
    const ns = /^\d+$/.test(s);
    const nt = /^\d+$/.test(t);
    if (ns && nt && s !== t) return compareNumbers(s, t);
    if (ns !== nt) return ns ? -1 : 1;
    if (!ns && s !== t) return s < t ? -1 : 1;
  }
  return 0;
}

/** Two numbers without leading zeros, compared as strings so that no precision is lost. */
function compareNumbers(a: string, b: string): number {
  if (a.length !== b.length) return a.length < b.length ? -1 : 1;
  return a === b ? 0 : a < b ? -1 : 1;
}


/** Whether `v` is one SemVer 2.0.0 version without build metadata. */
export function isVersion(v: string): boolean {
  return SEMVER.test(v);
}

/** The version a `.dd-dev/version` file pins: its first line, trimmed (ADR-shared-00047). */
export function pinnedVersion(text: string): string {
  return (text.split("\n")[0] ?? "").trim();
}
