# Spike: default test-file rules for the supported languages

- Date: 2026-11-30
- Question: @pigfoot asked that Rust, Go, Java, Python, Kotlin and Swift be supported by default, at the level of the
  static check: the default test-file rules of ADR-shared-00033 find each language's tests in its usual layout, with
  no configuration (the fails-on-base reports are not part of it). JavaScript/TypeScript, already supported, is
  assumed to stay; the ADR settles the list. Do the current rules do that, and which rule would?
- Method: path lists of public repositories (blobless clones, `git ls-tree -r --name-only HEAD`, no file contents),
  plus projects scaffolded locally with `swift package init` (Swift 6.4.2) and `cargo new --lib` (Cargo 1.100.0), plus
  constructed paths. The current matcher (`isTestFile` in `src/load.ts`) and candidate rules were run over every list
  with Bun 1.4.5, on macOS, on 2026-11-30. Scripts are not kept; repositories and commits are listed so the counts can
  be rerun. Documentation was read page by page; quotes are short.
- Tags: [T] tested locally, [O] observed in a public repository's file list, [V] official documentation or source,
  read on the page, [S] secondary source or search summary, [I] inference.
- Related: ADR-shared-00033 (test files and citation), ADR-shared-00037 (base side of the fails-on-base check),
  [fails-on-base spike](2026-11-30-fails-on-base.md) (test reports per runner; not repeated here).

## 1. Where each language keeps its tests

| Language | Usual layout | Evidence |
| --- | --- | --- |
| Rust | Unit tests in each `src/` file, in a module named `tests` annotated `cfg(test)`; integration tests in a top-level `tests/` folder | [Rust Book 11.3](https://doc.rust-lang.org/book/ch11-03-test-organization.html): "You'll put unit tests in the src directory in each file with the code that they're testing" [V]; `cargo new --lib` writes `#[cfg(test)] mod tests` into `src/lib.rs` and creates no `tests/` [T]. A module in its own file (`tests.rs`, `tests/mod.rs`) is not on that page; 2 `tests.rs` in ripgrep, 6 in tokio [O] |
| Go | Files named `*_test.go`, next to the code | `go help test` (Go 1.27.4): files "matching the file pattern \"*_test.go\"" [T] |
| Java | `src/test/java/` (Maven, and Gradle by the same convention) | [Maven standard layout](https://maven.apache.org/guides/introduction/introduction-to-the-standard-directory-layout.html): "`src/test/java` Test sources" [V]; Gradle [I] |
| Python | `test_*.py` or `*_test.py` (pytest); `tests.py` per app and `test*.py` (Django, unittest) | [pytest good practices](https://docs.pytest.org/en/stable/explanation/goodpractices.html): "search for `test_*.py` or `*_test.py` files" [V]; [Django testing](https://docs.djangoproject.com/en/stable/topics/testing/overview/): "The default startapp template creates a `tests.py` file in the new application" and discovers "any file named `test*.py`" [V] |
| Kotlin (JVM) | `src/test/kotlin/` | Gradle convention [I]; observed in nowinandroid [O] |
| Kotlin (Android) | `src/test/` (local) and `src/androidTest/` (instrumented); per variant, for example `src/androidTestDemoDebug/`, `src/testDemo/` | [Local tests](https://developer.android.com/training/testing/local-tests): "placed in `module-name/src/test/`"; [instrumented tests](https://developer.android.com/training/testing/instrumented-tests): "`module-name/src/androidTest/java/`"; [build variants](https://developer.android.com/build/build-variants): "testing source sets that target specific build variants, such as `src/androidTestDemoDebug/`" [V]; `testDemo` in nowinandroid [O] |
| Kotlin (Multiplatform) | `src/commonTest/`, `src/<target>Test/` | [KMP DSL reference](https://kotlinlang.org/docs/multiplatform/multiplatform-dsl-reference.html): `commonTest` is "Test code and resources shared between all platforms"; target source sets are `<targetName><compilationName>`, "Examples: `jsTest`, `jvmMain`" [V]; `iosTest`, `androidHostTest` in KaMPKit [O] |
| Swift (package) | `Tests/<Target>Tests/` | `swift package init` writes `Tests/GreeterTests/GreeterTests.swift`, with or without `--enable-swift-testing` [T]; [SwiftPM `PackageBuilder.swift`](https://github.com/swiftlang/swift-package-manager/blob/9caab5a8450be278726f89c5545e2d3ade90960b/Sources/PackageLoading/PackageBuilder.swift): `predefinedTestDirectories = ["Tests", "Sources", "Source", "src", "srcs"]` [V] |
| Swift (Xcode app) | A folder per test target, `<Product>Tests/` and `<Product>UITests/` | Apple's [archived quick start](https://developer.apple.com/library/archive/documentation/DeveloperTools/Conceptual/testing_with_xcode/chapters/02-quick_start.html) shows a `SampleCalcTests` bundle but states no naming rule [V]; `CodeEditTests/`, `CodeEditUITests/`, `KaMPKitiOSTests/`, `KaMPKitiOSUITests/` [O]; a fresh Xcode project was not created |
| JavaScript / TypeScript | `__tests__/`, `*.test.*`, `*.spec.*` | [Vitest `include`](https://vitest.dev/config/include): "Default: `['**/*.{test,spec}.?(c|m)[jt]s?(x)']`" [V]; [Jest `testMatch`](https://jestjs.io/docs/configuration) default with `__tests__` and `.test`/`.spec` [S] |

## 2. The current rule and the candidates

- **R0** (current, ADR-shared-00033): a folder named exactly `test`, `tests` or `__tests__`, or a file named
  `*.test.*`, `*_test.*`, `*.spec.*` or `test_*.py`; nothing under `fixtures/` or `testdata/`. Compared with case.
- **R3**: folder names compared without case, and a folder also counts when one of its words is `test` or `tests`,
  with words split at separators (`-`, `_`, `.`, space) and at camel-case boundaries.
- **R4**: as R3, but words are split only at spaces and at camel-case boundaries (a lower-case letter or digit
  followed by an upper-case one, or an upper-case run before a capitalised word). `androidTestDemo` is
  android/test/demo, `CodeEditUITests` is code/edit/ui/tests, `Other Tests` is other/tests; `tokio-test`,
  `e2e-tests`, `latest`, `pytest` and `testing` are one word each and do not count.
- **F**: R4, plus the file names `tests.py` and `tests.rs`, and never a Markdown file under `docs/` (section 3
  explains the last part).
- **R5** (chosen in ADR-shared-00041): F's names and exclusions, but folders count only where an ecosystem puts them:
  a folder named `test`, `tests` or `__tests__` without case; a folder whose name ends in `Tests`, with that case,
  after at least one character (Xcode and SwiftPM targets); a folder directly inside `src/` whose name matches
  `^(test|[a-z][A-Za-z0-9]*Test)([A-Z][A-Za-z0-9]*)?$` and is not `testFixtures` (Gradle, Android and Kotlin
  Multiplatform source sets).

"Looks like a test" is a name heuristic (`*Test.kt`, `*Tests.swift`, `*IT.java`, `*_test.go`, `test_*.py`,
`*.test.ts`, ...), used only to find misses; files under `fixtures/` or `testdata/` are left out of it.

| Repository (commit) | Files | R0 | R3 | R4 | Looks like a test, missed by R0 | Missed by R4 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| swift-argument-parser (`d225b6f`) | 285 | 0 | 128 | 128 | 52 | 0 |
| Alamofire (`d0c82bb`) | 571 | 0 | 82 | 82 | 40 | 0 |
| CodeEdit, Xcode app (`fa2aebd`) | 874 | 0 | 58 | 58 | 31 | 0 |
| SwiftPM scaffold [T] | 3 | 0 | 1 | 1 | 1 | 0 |
| KaMPKit, KMP + iOS (`4af0200`) | 112 | 0 | 16 | 16 | 8 | 0 |
| architecture-samples, Android (`ee66e15`) | 119 | 8 | 25 | 15 | 7 | 0 |
| nowinandroid, Android (`2982e63`) | 715 | 172 | 225 | 208 | 17 | 1, build logic in `src/main`, not a test |
| kotlinx-datetime, KMP (`b9e4f49`) | 908 | 116 | 124 | 116 | 1 | 1, `FieldSpec.kt`, not a test |
| guava (`cdb3863`) | 3343 | 1281 | 1414 | 1281 | 14 | 14, in `guava-testlib/src/`, a published testing library |
| spring-petclinic (`6b2ad3e`) | 134 | 21 | 21 | 21 | 0 | 0 |
| ripgrep (`3e85c6c`) | 231 | 28 | 28 | 28 | n/a | inline tests, section 4 |
| tokio (`0dfdc6a`) | 892 | 315 | 335 | 315 | n/a | inline tests, section 4 |
| Cargo scaffold [T] | 2 | 0 | 0 | 0 | n/a | `src/lib.rs`, section 4 |
| gin (`eb4d4b5`), cobra (`adbc881`) | 196 | 57 | 57 | 57 | 0 | 0 |
| requests (`3c7baaa`), flask (`49943b5`) | 366 | 111 | 111 | 111 | 0 | 0 |
| djangoproject.com (`2e42ee2`) | 677 | 28 | 33 | 28 | 0 | 11 `tests.py` files, missed by every rule |
| ky (`3541888`) | 115 | 47 | 68 | 47 | 0 | 0 |
| vitest (`c08e4db`) | 3322 | 1004 | 1008 | 1004 | 0 | 0 |
| this repository (`git ls-files`) | 116 | 11 | 11 | 11 | 0 | 0 |

No file counted by R0 is lost by R3 or R4 in any list [T].

Findings:

1. R0 finds no Swift test in any list, and no instrumented, variant or multiplatform Kotlin test [T]. Go, Java under
   Maven or Gradle, and JavaScript/TypeScript are covered. Python is covered for pytest's names, not for Django's
   `tests.py` [T, O].
2. R4 finds every Swift and Kotlin test that R3 finds in these lists [T]; the folders R3 adds on top come from
   splitting at `-` and `_` (section 3).
3. No folder rule finds Django's `tests.py`; it needs a name rule (`tests.py`; `test*.py` would also take
   `testing.py` and `testutils.py`) [T on the lists, I on the alternatives].

## 3. False positives

Repositories chosen because their production code is named after tests (testing tools and libraries), run with the
same rules [T, O]:

| Repository (commit) | Files | R0 | R3 | R4 | Folders R4 adds | Folders R3 adds (examples) |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| jest (`aa88f7c`) | 3628 | 1660 | 1756 | 1660 | none | `jest-test-result`, `jest-test-sequencer`, `test-utils`, `test-environment` |
| react (`edae846`) | 7280 | 686 | 714 | 687 | `TraceUpdatesTest` (a test) | `react-test-renderer`, `internal-test-utils` |
| playwright (`a804c19`) | 3157 | 1480 | 1521 | 1481 | `androidTest` (a test) | `playwright-test`, `test-reporter-api`, `test-results-db` |
| pytest (`f822919`) | 664 | 109 | 110 | 109 | none | `collect_init_tests` |
| cargo (`dbaabd2`) | 3102 | 2314 | 2347 | 2314 | none | `cargo-test-support`, `cargo-test-macro` |

In the language lists of section 2, R3 also adds `tokio-test` (a published crate of test helpers), `data-test`,
`test-utils` and `guava-tests` [T].

F, run over every list with each added file listed by the folder or name that made it count [T]:

| Added by | Where (files) | Tests? |
| --- | --- | --- |
| `Tests/` | swift-argument-parser (124), Alamofire (82), SwiftPM scaffold (1) | yes |
| `<Product>Tests/`, `<Product>UITests/` | CodeEdit (47, 11), KaMPKit iOS (2, 2) | yes |
| `androidTest/` | nowinandroid (12 across 10 modules), architecture-samples (7), playwright (1) | yes |
| `testDemo/` | nowinandroid (23) | yes: the test source set of the `demo` flavour |
| `commonTest/`, `iosTest/`, `androidHostTest/` | KaMPKit (8, 2, 2) | yes |
| `tests.py` | djangoproject.com (11) | yes, one per Django app |
| `tests.rs` | tokio (6, all under `tokio/src/`) | yes, unit-test module files |
| `Sources/ArgumentParserTestHelpers/` | swift-argument-parser (4) | **no**: a library target of test helpers |
| `src/app/TraceUpdatesTest/` | react, in `react-devtools-shell` (1) | **no**: a demo page of a development shell |

No file counted by R0 stops counting under F in any list [T].

R5 against F over every list [T]: they count the same files except `Sources/ArgumentParserTestHelpers/` (4 files) and
react's `src/app/TraceUpdatesTest/` (1), which only F counts; R5 counts nothing F does not, and no file counted by R0
stops counting under R5. On the constructed paths, R5 does not count `TestFlight`, `XCTestSupport` or
`src/testFixtures`, and counts `src/androidTestDemoDebug`, `src/iosArm64Test`, `src/androidUnitTest`,
`src/androidInstrumentedTest`, `Other Tests` and `MyAppUITests`; neither rule counts `latest`, `contest`, `Contests`
or `Latest` [T]. R5's source-set clause also counts test-support folders directly inside `src/`, such as
`src/testUtils/`, `src/testHelpers/` and `src/testSupport/` (not `src/testing/`), as the shipped `isTestFile` shows
[T]; @pigfoot chose to keep them counted rather than list exclusions beyond `testFixtures`.

Constructed paths [T]:

| Path | R0 | R3 | R4 | Note |
| --- | --- | --- | --- | --- |
| `packages/react-test-renderer/src/index.js` | no | yes | no | production package |
| `packages/test-utils/src/index.ts` | no | yes | no | production package |
| `e2e-tests/login.ts` | no | yes | no | a test folder R4 misses; files there are usually named `*.test.*` or `*.spec.*` |
| `src/testFixtures/java/Foo.java` | no | yes | yes | Gradle test fixtures: code for tests, not tests |
| `app/TestFlight/Info.plist` | no | yes | yes | a production folder R4 counts; not observed |
| `Sources/XCTestSupport/a.swift` | no | yes | yes | as above; not observed |
| `docs/specs/test-runner/spec.md` | no | yes | no | a spec file |
| `docs/specs/tests/spec.md`, `docs/specs/test/spec.md` | **yes** | yes | yes | a spec file, already a test file under R0 |

The last row is a defect of the current rule, independent of languages. With the `valid` fixture copied, its citing
test removed and the capability renamed from `sample` to `tests`, `dd-dev validate` no longer reports DDV-BHV-005 for
the uncited `active` behaviour and reports DDV-BHV-013 (a citation of the retired behaviour) at the spec itself;
under the name `sample` it reports DDV-BHV-005 as expected [T]. The spec's own headings count as citations because
the spec is a test file.

## 4. Rust tests inside `src/`

A folder named `tests` counts at any depth, so `src/foo/tests/mod.rs` is already a test file under R0;
`src/foo/tests.rs` and a `tests` module written inside `src/foo.rs` are not [T]. In ripgrep, 47 files under `src/` hold a `#[cfg(test)]`
module, against 17 files under `tests/` (its 2 `tests.rs` files are under `tests/` too) [T]; tokio has 6 `tests.rs`
module files under `src/` [O]; the tokio count of inline modules was not finished.

The base side of ADR-shared-00037 restores every file of the change that is not a test file and keeps test files as
on the head. Four options and what each means there [I, except where tagged]:

1. **Citations only in `tests/`.** No rule changes. Integration tests use only the crate's public interface, which
   fits the black-box wording ADR-shared-00033 asks of behaviours. The layout the Rust Book teaches first cannot cite,
   and an agent must be told where to put the test.
2. **Also a module file: `tests.rs` or `src/**/tests/`.** A path rule (add the name `tests.rs`; the folder already
   counts). Tried with Cargo 1.100.0 on a crate with `src/greet.rs` declaring `#[cfg(test)] mod tests;` and the test in
   `src/greet/tests.rs`, restoring `greet.rs` from the base and keeping `tests.rs` [T]:
   - the base already declared `mod tests;`: the new test runs against the base code and fails (`panicked at
     src/greet/tests.rs`), as intended;
   - the change added the `mod tests;` line: the base side runs 0 tests, so the test is absent;
   - the test names a function the change adds: the crate does not compile (`E0425`) and no test runs, as for any
     Rust test (fails-on-base spike, Rust row).
3. **Content: a `.rs` file containing `#[cfg(test)]` may cite, but stays a non-test file for the base side.** The base
   side restores it, the new test is absent there, and the check always warns for such a behaviour unless a test in
   `tests/` also cites it. Any ID in the production part of the file also counts as a citation.
4. **Content: such a file is a test file.** The base side keeps it as on the head, with the new code in it, so the
   base side is no longer the base and the test can never be seen failing.

## 5. What has to be decided [I]

1. A new ADR: the languages supported by default and what "supported" means.
2. The default rule: R0, R4, R5 or another, the name `tests.py` (and `tests.rs` if option 2 of section 4 is chosen),
   and how ADR-shared-00033 records the change (a revision, or a pre-release edit approved by @pigfoot).
3. Rust tests inside `src/`: the options of section 4.
4. The spec-file defect of section 3: which files under `docs/` are never test files. Excluding all of `docs/` would
   drop 7 test files of djangoproject.com, whose Django app named `docs` has `docs/tests/test_*.py` [T, O];
   excluding Markdown files under `docs/` keeps them.
5. Seen in passing, a rule of R0 that every candidate keeps: the name pattern `*_test.*` counts
   `.github/workflows/build_test.yaml` in architecture-samples as a test file [T, O].
6. Not covered: a fresh Xcode project's folder names; Kotlin Multiplatform with the newer Android library plugin
   beyond `androidHostTest`; Bazel, Buck and other build systems that set their own layouts.
