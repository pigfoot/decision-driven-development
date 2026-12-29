import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bundledPackageNames, readPackage, renderNotices } from "../src/build/notices.ts";

// These tests start other processes; slow CI runners need more than bun's 5 seconds.
setDefaultTimeout(30_000);

const ROOT = join(import.meta.dir, "..");

describe("bundledPackageNames", () => {
  test("names each package once, with scopes, nested node_modules and Windows separators", () => {
    const names = bundledPackageNames({
      inputs: {
        "src/cli.ts": {},
        "node_modules/zod/v4/core/a.js": {},
        "node_modules/zod/v4/core/b.js": {},
        "node_modules/@scope/pkg/index.js": {},
        "node_modules/a/node_modules/b/index.js": {},
        "node_modules\\yaml\\dist\\index.js": {},
      },
    });
    expect(names).toEqual(["@scope/pkg", "b", "yaml", "zod"]);
  });
});

describe("readPackage", () => {
  test("refuses a package without a licence file", () => {
    const dir = mkdtempSync(join(tmpdir(), "dd-dev-notices-"));
    try {
      writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "nolicense", version: "1.0.0", license: "MIT" }));
      expect(() => readPackage(dir)).toThrow("nolicense: no licence file");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

test("the build writes the notices of every bundled package, with their licence texts, and removes the metafile", () => {
  const dir = mkdtempSync(join(tmpdir(), "dd-dev-notices-build-"));
  try {
    const meta = join(dir, "meta.json");
    const out = join(dir, "THIRD_PARTY_NOTICES");
    mkdirSync(dir, { recursive: true });
    const b = spawnSync("bun", ["build", "src/cli.ts", "--target=node", "--minify", `--outfile=${join(dir, "cli.js")}`, `--metafile=${meta}`], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(b.status).toBe(0);
    const n = spawnSync("bun", ["run", "src/build/notices.ts", meta, out], { cwd: ROOT, encoding: "utf8" });
    expect(n.status).toBe(0);
    const text = readFileSync(out, "utf8");
    for (const name of ["yaml", "zod"]) {
      const pkg = readPackage(join(ROOT, "node_modules", name));
      expect(text).toContain(`${pkg.name} ${pkg.version}\nLicense: ${pkg.license}`);
      expect(text).toContain(pkg.licenseText);
    }
    expect(existsSync(meta)).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("publishing builds the notices into dist/, which the package ships", () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  expect(pkg.scripts.build).toContain("--metafile=dist/meta.json");
  expect(pkg.scripts.build).toContain("src/build/notices.ts dist/meta.json dist/THIRD_PARTY_NOTICES");
  expect(pkg.files).toContain("dist");
  expect(renderNotices([])).toStartWith("dd-dev bundles the following packages");
});
