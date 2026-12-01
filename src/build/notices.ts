/**
 * Writes the licence notices of the packages bundled into dist/cli.js. The bundle has no runtime dependencies
 * (ADR-shared-00020), so their licences, which ask that the copyright notice ship with every copy, go into
 * dist/THIRD_PARTY_NOTICES, which the published package includes.
 *
 * Usage: bun run src/build/notices.ts <metafile> <output>. The metafile is the one `bun build --metafile` writes;
 * it is deleted afterwards so that it is not published.
 */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export interface BundledPackage {
  name: string;
  version: string;
  license: string;
  repository: string;
  licenseText: string;
}

/** The names of the packages whose files the bundle includes, from a `bun build --metafile` file, sorted. */
export function bundledPackageNames(metafile: { inputs: Record<string, unknown> }): string[] {
  const names = new Set<string>();
  for (const input of Object.keys(metafile.inputs)) {
    const path = input.replaceAll("\\", "/");
    const at = path.lastIndexOf("node_modules/");
    if (at < 0) continue;
    const parts = path.slice(at + "node_modules/".length).split("/");
    names.add(parts[0]?.startsWith("@") ? `${parts[0]}/${parts[1]}` : (parts[0] ?? ""));
  }
  return [...names].filter(Boolean).sort();
}

const LICENSE_FILE = /^(licen[cs]e|copying)(\.(md|txt))?$/i;

/** Reads a package's name, version, licence and licence text from its folder; throws when it has no licence file. */
export function readPackage(dir: string): BundledPackage {
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  const file = readdirSync(dir).find((f) => LICENSE_FILE.test(f));
  if (!file) throw new Error(`${pkg.name}: no licence file in ${dir}; its notice cannot be shipped`);
  const repo = typeof pkg.repository === "string" ? pkg.repository : (pkg.repository?.url ?? "");
  return {
    name: pkg.name,
    version: pkg.version,
    license: typeof pkg.license === "string" ? pkg.license : "see below",
    repository: repo
      .replace(/^github:/, "https://github.com/")
      .replace(/^git\+/, "")
      .replace(/\.git$/, ""),
    licenseText: readFileSync(join(dir, file), "utf8").replaceAll("\r\n", "\n").trimEnd(),
  };
}

const RULE = "-".repeat(72);

/** The notices file: one section per package, with its licence text. */
export function renderNotices(packages: BundledPackage[]): string {
  const head = "dd-dev bundles the following packages into dist/cli.js. Their copyright notices and licences follow.\n";
  const sections = packages.map((p) =>
    [RULE, `${p.name} ${p.version}`, `License: ${p.license}`, ...(p.repository ? [p.repository] : []), "", p.licenseText].join("\n"),
  );
  return `${[head, ...sections].join("\n")}\n`;
}

if (import.meta.main) {
  const [metafilePath, output] = process.argv.slice(2);
  if (!metafilePath || !output) {
    console.error("usage: bun run src/build/notices.ts <metafile> <output>");
    process.exit(2);
  }
  const root = join(import.meta.dirname, "..", "..");
  const names = bundledPackageNames(JSON.parse(readFileSync(metafilePath, "utf8")));
  const packages = names.map((name) => {
    const dir = join(root, "node_modules", name);
    if (!existsSync(dir)) throw new Error(`${name}: bundled but not found in node_modules`);
    return readPackage(dir);
  });
  writeFileSync(output, renderNotices(packages));
  rmSync(metafilePath);
  console.log(`wrote ${output}: ${names.join(", ") || "no bundled packages"}`);
}
