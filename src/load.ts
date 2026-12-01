import { existsSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { type Document, isMap, isScalar, LineCounter, parseDocument } from "yaml";
import { CONFIG_FILE, type Config, configThatApplies } from "./config.ts";
import { repositoryFiles } from "./files.ts";
import { matchPaths } from "./match.ts";
import { type Body, readBody, splitLines } from "./markdown.ts";

export const ADR_DIR = "docs/adrs";
export const SUPERSEDED_DIR = "docs/adrs/superseded";
export const REJECTED_DIR = "docs/adrs/rejected";
export const SPEC_DIR = "docs/specs";
export const INDEX_FILE = "docs/adrs/index.md";
export const TASK_DIR = "docs/tasks";
export const TASK_ARCHIVE_DIR = "docs/tasks/archive";

export interface Position {
  line: number;
  column: number;
}

export interface FrontMatter {
  /** Parsed value, or undefined when the YAML has errors. */
  data: unknown;
  doc: Document;
  counter: LineCounter;
  /** 1-based line of the opening `---`. */
  open: number;
  /** 1-based line of the closing `---`. */
  close: number;
  errors: { position: Position; message: string }[];
}

export interface MarkdownFile {
  /** Path relative to the repository root, with forward slashes. */
  path: string;
  text: string;
  lines: string[];
  /** Undefined when the file does not start with a front-matter block. */
  front?: FrontMatter;
  body: Body;
}

export interface TestFile {
  path: string;
  text: string;
}

export interface Repository {
  root: string;
  /** The repository's files (ADR-validator-00007), relative and sorted. */
  files: string[];
  /** ADR files in `docs/adrs/`, `docs/adrs/superseded/` and `docs/adrs/rejected/` whose names look like ADR files. */
  adrs: MarkdownFile[];
  /** Markdown files in the ADR folders that are neither ADRs nor the index. */
  strayAdrFiles: string[];
  /** Every Markdown file under `docs/specs/`, relative paths. */
  specFiles: string[];
  /** Spec files: `docs/specs/<capability>/spec.md`. */
  specs: MarkdownFile[];
  /** `AGENTS.md` and every Markdown file under `docs/` except `docs/tasks/archive/`, for reference checks. */
  documents: MarkdownFile[];
  /** Every Markdown file under `docs/tasks/`, archive included, relative paths. */
  taskFiles: string[];
  /** Task files: Markdown files directly in `docs/tasks/`. */
  tasks: MarkdownFile[];
  /** Test files that are valid UTF-8 (ADR-shared-00033). */
  tests: TestFile[];
  index: MarkdownFile | undefined;
}

/** The name of an ADR file: a lowercase scope, five digits and a slug (DDV-ADR-003 checks the exact form). */
export const ADR_NAME = /^[a-z][a-z0-9-]*-\d{5}-.*\.md$/;

export function toPosix(path: string): string {
  return path.split(sep).join("/");
}

/** Markdown files of the file set under `dir`. */
function markdownUnder(files: string[], dir: string): string[] {
  return files.filter((p) => p.startsWith(`${dir}/`) && p.endsWith(".md"));
}

const TEST_FOLDERS = new Set(["test", "tests", "__tests__"]);
const EXCLUDED_FOLDERS = new Set(["fixtures", "testdata"]);
/** Xcode and SwiftPM test targets: `<Product>Tests`, `<Product>UITests`. */
const TEST_TARGET = /^.+Tests$/;
/** Gradle, Android and Kotlin Multiplatform test source sets, directly inside `src/`. */
const TEST_SOURCE_SET = /^(test|[a-z][A-Za-z0-9]*Test)([A-Z][A-Za-z0-9]*)?$/;
const TEST_NAME =
  /(^[^/]+\.test\.[^/]+$)|(^[^/]+_test\.[^/]+$)|(^[^/]+\.spec\.[^/]+$)|(^test_[^/]+\.py$)|(^tests\.py$)|(^tests\.rs$)/;

const isDocsMarkdown = (path: string): boolean => path.startsWith("docs/") && path.endsWith(".md");

/** Test files by the default rule of ADR-shared-00041; folders count at any depth. */
export function isTestFile(path: string): boolean {
  if (isDocsMarkdown(path)) return false;
  const parts = path.split("/");
  const name = parts[parts.length - 1]!;
  const folders = parts.slice(0, -1);
  if (folders.some((f) => EXCLUDED_FOLDERS.has(f.toLowerCase()))) return false;
  const testFolder = (f: string, i: number): boolean =>
    TEST_FOLDERS.has(f.toLowerCase()) ||
    TEST_TARGET.test(f) ||
    (i > 0 && folders[i - 1] === "src" && f !== "testFixtures" && TEST_SOURCE_SET.test(f));
  return folders.some(testFolder) || TEST_NAME.test(name);
}

const UTF8 = new TextDecoder("utf-8", { fatal: true });

/** The file's text, or undefined when it is not valid UTF-8. */
function readUtf8(root: string, path: string): string | undefined {
  try {
    return UTF8.decode(readFileSync(join(root, path)));
  } catch (e) {
    if (e instanceof TypeError) return undefined;
    throw e;
  }
}

/** A `---` delimiter line; trailing spaces are allowed. */
const isDelimiter = (line: string | undefined): boolean => line !== undefined && line.trimEnd() === "---";

function parseFrontMatter(lines: string[]): FrontMatter | undefined {
  if (!isDelimiter(lines[0])) return undefined;
  const close = lines.findIndex((l, i) => i > 0 && isDelimiter(l));
  if (close < 0) return undefined;
  const counter = new LineCounter();
  const doc = parseDocument(lines.slice(1, close).join("\n"), { lineCounter: counter, uniqueKeys: true, prettyErrors: false });
  const toPos = (offset: number): Position => {
    const p = counter.linePos(offset);
    return { line: p.line + 1, column: p.col };
  };
  const errors = doc.errors.map((e) => ({ position: toPos(e.pos[0]), message: e.message.split("\n")[0] ?? e.message }));
  return { data: errors.length ? undefined : doc.toJS(), doc, counter, open: 1, close: close + 1, errors };
}

export function readMarkdown(root: string, path: string): MarkdownFile {
  return markdownFromText(path, readFileSync(join(root, path), "utf8"));
}

/** A Markdown file from its text, for files read from git objects. */
export function markdownFromText(path: string, raw: string): MarkdownFile {
  const text = raw.startsWith("\uFEFF") ? raw.slice(1) : raw;
  const lines = splitLines(text);
  const front = parseFrontMatter(lines);
  const start = front ? front.close + 1 : 1;
  return { path, text, lines, front, body: readBody(lines, start) };
}

/** Line and column of a value in the front matter, given a path of keys and indexes. */
export function positionOf(front: FrontMatter, path: (string | number)[]): Position {
  const node = front.doc.getIn(path, true) as { range?: [number, number, number] } | undefined;
  if (node && node.range) {
    const p = front.counter.linePos(node.range[0]);
    return { line: p.line + 1, column: p.col };
  }
  return { line: front.open, column: 1 };
}

/** Line and column of a key in the top-level front-matter map. */
export function keyPosition(front: FrontMatter, key: string): Position {
  const contents = front.doc.contents;
  if (isMap(contents)) {
    for (const pair of contents.items) {
      if (isScalar(pair.key) && pair.key.value === key && pair.key.range) {
        const p = front.counter.linePos(pair.key.range[0]);
        return { line: p.line + 1, column: p.col };
      }
    }
  }
  return { line: front.open, column: 1 };
}

/**
 * The test files: the default rule's, plus those an `extend-include` entry matches, minus those an `extend-exclude`
 * entry matches, never Markdown under `docs/` (ADR-shared-00051); entries are matched by git (ADR-validator-00009).
 */
export function testFiles(files: string[], config: Config): string[] {
  const [include, exclude] = matchPaths(files, [config.include, config.exclude]);
  return files.filter((p) => !isDocsMarkdown(p) && (isTestFile(p) || include!.has(p)) && !exclude!.has(p));
}

/** Fails unless `root` is a folder with Decision-Driven Development content. */
export function checkRoot(root: string): void {
  if (!existsSync(root) || !statSync(root).isDirectory()) {
    throw new Error(`not a directory: ${root}`);
  }
  if (![ADR_DIR, SPEC_DIR, "AGENTS.md"].some((p) => existsSync(join(root, p)))) {
    throw new Error(`no Decision-Driven Development content at ${root}: expected docs/adrs/, docs/specs/ or AGENTS.md`);
  }
}

export interface LoadOptions {
  /**
   * The text of the config that applies (ADR-shared-00043): the base's under `--base` (null when the base has none);
   * when undefined, the working tree's `.dd-dev/config.yaml`, if the repository holds one.
   */
  config?: string | null;
}

export function loadRepository(root: string, options: LoadOptions = {}): Repository {
  checkRoot(root);
  const files = repositoryFiles(root);
  const configText = options.config === undefined ? (files.includes(CONFIG_FILE) ? readFileSync(join(root, CONFIG_FILE), "utf8") : undefined) : options.config ?? undefined;
  const config = configThatApplies(configText);
  const adrPaths: string[] = [];
  const strayAdrFiles: string[] = [];
  for (const p of markdownUnder(files, ADR_DIR)) {
    if (p === INDEX_FILE) continue;
    const dir = p.slice(0, p.lastIndexOf("/"));
    const name = p.slice(p.lastIndexOf("/") + 1);
    const allowedDir = dir === ADR_DIR || dir === SUPERSEDED_DIR || dir === REJECTED_DIR;
    (allowedDir && ADR_NAME.test(name) ? adrPaths : strayAdrFiles).push(p);
  }
  const specFiles = markdownUnder(files, SPEC_DIR);
  const specPaths = specFiles.filter((p) => /^docs\/specs\/[^/]+\/spec\.md$/.test(p));
  const docPaths = [
    ...(files.includes("AGENTS.md") ? ["AGENTS.md"] : []),
    ...markdownUnder(files, "docs").filter((p) => !p.startsWith(`${TASK_ARCHIVE_DIR}/`)),
  ];
  const taskFiles = markdownUnder(files, TASK_DIR);
  const taskPaths = taskFiles.filter((p) => !p.slice(TASK_DIR.length + 1).includes("/"));
  const tests: TestFile[] = [];
  for (const p of testFiles(files, config)) {
    const text = readUtf8(root, p);
    if (text !== undefined) tests.push({ path: p, text });
  }

  const cache = new Map<string, MarkdownFile>();
  const read = (p: string): MarkdownFile => {
    let file = cache.get(p);
    if (!file) {
      file = readMarkdown(root, p);
      cache.set(p, file);
    }
    return file;
  };

  return {
    root,
    files,
    adrs: adrPaths.map(read),
    strayAdrFiles,
    specFiles,
    specs: specPaths.map(read),
    documents: docPaths.map(read),
    taskFiles,
    tasks: taskPaths.map(read),
    tests,
    index: files.includes(INDEX_FILE) ? read(INDEX_FILE) : undefined,
  };
}

export function relativePath(root: string, abs: string): string {
  return toPosix(relative(root, abs));
}
