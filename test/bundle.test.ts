import { afterEach, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateIndex } from "../src/index-gen.ts";
import { loadRepository } from "../src/load.ts";
import { gitRepo } from "./git-helpers.ts";
import { ADR1, makeRepo, type Repo, SPEC } from "./helpers.ts";

// These tests start other processes; slow CI runners need more than bun's 5 seconds.
setDefaultTimeout(30_000);

const ROOT = join(import.meta.dir, "..");
const BUNDLE = join(ROOT, "dist", "cli.js");
let repo: Repo;
afterEach(() => repo?.cleanup());

beforeAll(() => {
  const r = spawnSync("bun", ["build", "src/cli.ts", "--target=node", "--minify", `--outfile=${BUNDLE}`], { cwd: ROOT, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`bundle build failed: ${r.stderr}`);
});

test("publishing builds dist/cli.js first, so a stale or missing bundle is never published", () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  expect(pkg.scripts.prepublishOnly).toBe("bun run build");
});

test("the published package has no runtime dependencies: they are bundled into dist/cli.js (ADR-shared-00020)", () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  expect(pkg.dependencies ?? {}).toEqual({});
});

/** The published file must run under Node, not only Bun (ADR-shared-00019). */
describe.each(["node", "bun"])("bundled CLI under %s", (runtime) => {
  test("passes a valid repository", () => {
    repo = makeRepo();
    const r = spawnSync(runtime, [BUNDLE, "validate", repo.root], { encoding: "utf8" });
    expect(r.status).toBe(0);
  });
  test("reports an error with exit code 1", () => {
    repo = makeRepo();
    repo.edit(ADR1, "status: accepted", "status: maybe");
    const r = spawnSync(runtime, [BUNDLE, "validate", repo.root], { encoding: "utf8" });
    expect(r.status).toBe(1);
    expect(r.stdout).toContain("DDV-ADR-002");
  });
  test("--base runs git and the base/head rules", () => {
    const g = gitRepo();
    try {
      cpSync(join(import.meta.dir, "fixtures", "valid"), g.dir, { recursive: true });
      g.write("docs/adrs/index.md", generateIndex(loadRepository(g.dir)));
      g.commit("base");
      g.write(SPEC, readFileSync(join(g.dir, SPEC), "utf8").replace("- Status: active", "- Status: planned"));
      g.write("test/greeting.txt", "changed\n");
      const r = spawnSync(runtime, [BUNDLE, "validate", "--base", "main", g.dir], { encoding: "utf8" });
      expect(r.status).toBe(1);
      expect(r.stdout).toContain("DDV-BHV-011");
    } finally {
      g.cleanup();
    }
  });
  test("upgrade at the pinned version changes nothing (BHV-init-024)", () => {
    const dir = mkdtempSync(join(tmpdir(), "dd-dev-upgrade-bundle-"));
    try {
      expect(spawnSync(runtime, [BUNDLE, "init", dir], { encoding: "utf8" }).status).toBe(0);
      const u = spawnSync(runtime, [BUNDLE, "upgrade", dir], { encoding: "utf8" });
      expect(u.status).toBe(0);
      expect(u.stdout).toBe("");
      expect(u.stderr).toContain("@latest upgrade");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  test.each([[[] as string[]], [["--process-adrs"]]])("init %p writes a repository that passes validate --strict (spec:init Acceptance 1)", (flags) => {
    const dir = mkdtempSync(join(tmpdir(), "dd-dev-init-bundle-"));
    try {
      const i = spawnSync(runtime, [BUNDLE, "init", ...flags, dir], { encoding: "utf8" });
      expect(i.status).toBe(0);
      const v = spawnSync(runtime, [BUNDLE, "validate", "--strict", dir], { encoding: "utf8" });
      expect(v.stdout).toContain("0 errors, 0 warnings");
      expect(v.status).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
