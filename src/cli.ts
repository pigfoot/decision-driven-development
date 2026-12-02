#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import pkg from "../package.json" with { type: "json" };
import { generateIndex } from "./index-gen.ts";
import { claudeFiles, init } from "./init/init.ts";
import { runPinned, upgrade } from "./init/upgrade.ts";
import { INDEX_FILE, loadRepository } from "./load.ts";
import type { Output } from "./schema/output.ts";
import type { Finding } from "./types.ts";
import { validate } from "./validate.ts";

const USAGE = `dd-dev ${pkg.version} — Decision-Driven Development toolkit

Usage:
  dd-dev validate [--json] [--strict] [--base <ref>] [path]
                                               Check ADRs, specs, behaviours, task files and the ADR index;
                                               --base also compares with the merge base of <ref> and HEAD
  dd-dev index [--write] [path]                Print or write docs/adrs/index.md
  dd-dev init [--process-adrs] [--dry-run] [path]
                                               Write AGENTS.md, the ADR index, the templates, the pull request
                                               template and the workflow skills; --process-adrs writes the
                                               workflow's rules as proposed ADRs
  dd-dev upgrade [--dry-run] [path]            Bring the files an earlier init wrote to this version; an edited
                                               AGENTS.md or .dd-dev template gets the new text beside it.
                                               Run as npx ${pkg.name}@latest upgrade
  dd-dev --version | --help

Exit codes: 0 no errors, 1 errors found, 2 the tool failed.`;

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function humanLine(f: Finding): string {
  return `${f.file}:${f.line}:${f.column} ${f.severity} ${f.rule} ${f.message}${f.hint ? ` ${f.hint}` : ""}`;
}

function main(argv: string[]): number {
  const [command, ...rest] = argv;
  const flags = new Set<string>();
  const paths: string[] = [];
  let base: string | undefined;
  let missingValue = false;
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i]!;
    if (a === "--base" && command === "validate") {
      if (i + 1 >= rest.length) missingValue = true;
      else base = rest[++i]!;
    } else if (a.startsWith("--")) {
      flags.add(a);
    } else {
      paths.push(a);
    }
  }
  const root = resolve(paths[0] ?? ".");

  if (command === undefined) {
    console.error(USAGE);
    return 2;
  }
  if (command === "--help" || command === "-h") {
    console.log(USAGE);
    return 0;
  }
  if (command === "--version") {
    console.log(pkg.version);
    return 0;
  }
  try {
    if (command === "validate") {
      const unknown = [...flags].filter((f) => f !== "--json" && f !== "--strict");
      if (unknown.length || paths.length > 1) throw new Error(`unexpected arguments: ${[...unknown, ...paths.slice(1)].join(" ")}`);
      if (missingValue) throw new Error("--base needs a ref, such as origin/main");
      const { findings, files } = validate(root, { base });
      const errors = findings.filter((f) => f.severity === "error").length;
      const warnings = findings.length - errors;
      if (flags.has("--json")) {
        const output: Output = { version: 1, findings, summary: { errors, warnings, files } };
        console.log(JSON.stringify(output, null, 2));
      } else {
        for (const f of findings) console.log(humanLine(f));
        console.log(`${plural(errors, "error")}, ${plural(warnings, "warning")} in ${plural(files, "file")}`);
      }
      return errors > 0 || (flags.has("--strict") && warnings > 0) ? 1 : 0;
    }
    if (command === "index") {
      const unknown = [...flags].filter((f) => f !== "--write");
      if (unknown.length || paths.length > 1) throw new Error(`unexpected arguments: ${[...unknown, ...paths.slice(1)].join(" ")}`);
      const repo = loadRepository(root, { config: null }); // the index does not read the config
      const broken = repo.adrs.find((f) => !f.front || f.front.errors.length > 0);
      if (broken) throw new Error(`cannot generate the index: the front matter of ${broken.path} does not parse (DDV-ADR-001)`);
      const text = generateIndex(repo);
      if (flags.has("--write")) writeFileSync(join(root, INDEX_FILE), text);
      else process.stdout.write(text);
      return 0;
    }
    if (command === "init") {
      const unknown = [...flags].filter((f) => f !== "--process-adrs" && f !== "--dry-run");
      if (unknown.length || paths.length > 1) throw new Error(`unexpected arguments: ${[...unknown, ...paths.slice(1)].join(" ")}`);
      const opts = {
        processAdrs: flags.has("--process-adrs"),
        dryRun: flags.has("--dry-run"),
        version: pkg.version,
        repository: pkg.repository.url,
      };
      init(root, opts, (line) => console.log(line));
      for (const f of claudeFiles(root)) {
        console.error(`dd-dev: warning: ${f} exists; Claude Code reads it instead of AGENTS.md. Move its content into AGENTS.md and remove it.`);
      }
      return 0;
    }
    if (command === "upgrade") {
      const unknown = [...flags].filter((f) => f !== "--dry-run");
      if (unknown.length || paths.length > 1) throw new Error(`unexpected arguments: ${[...unknown, ...paths.slice(1)].join(" ")}`);
      const opts = { dryRun: flags.has("--dry-run"), version: pkg.version, packageName: pkg.name, repository: pkg.repository.url };
      upgrade(root, opts, (pinned) => runPinned(pkg.name, pinned), (line) => console.log(line), (line) => console.error(line));
      return 0;
    }
    throw new Error(`unknown command: ${command}`);
  } catch (e) {
    console.error(`dd-dev: ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
