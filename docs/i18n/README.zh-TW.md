# dd-dev

[![ci](https://github.com/pigfoot/decision-driven-development/actions/workflows/ci.yml/badge.svg)](https://github.com/pigfoot/decision-driven-development/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@decision-driven/dd-dev.svg)](https://www.npmjs.com/package/@decision-driven/dd-dev)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](../../LICENSE)

**Agent 提案，人來決定，validator 讓紀錄保持正確。**

[快速開始](#快速開始) · [運作方式](#運作方式) · [文件](#文件) · [決策](../adrs/index.md)

[English](../../README.md) · 繁體中文 · [日本語](README.ja.md)

> 本文翻譯自英文 [README](../../README.md)（0.0.2 版）。內容有出入時，以英文版為準。

`dd-dev` 是一套 **Decision-Driven Development**（DDD，不是 Domain-Driven Design）的工具，給程式碼由 AI agent
撰寫的團隊使用。每個決策都是一份 ADR（Architecture Decision Record），保留被否決的選項和否決的理由。Spec 只能建立在
已接受的 ADR 上，程式碼建立在 spec 上，由 validator 檢查這些關聯，而不是寄望 prompt 讓 agent 自己守住。

> **狀態：0.0.2，早期版本。** validator、ADR index 產生器和 `dd-dev init` 都能用，測試在 Linux、macOS 和 Windows
> 上執行。五個工作流程 skill 已在 macOS 上的 Claude Code 和 Codex 端對端跑過。在 CI 裡執行 validator 的兩種
> GitHub Actions 設定放在 [CI 指南](../guide/ci.md)。`dd-dev upgrade` 可以把用較早版本設定的 repository 升級到新版；CI 裡的 AI review job 還沒有做。請見[路線圖](#路線圖)。

## 實際示範

我們用五個 skill 做了一個簡單的待辦清單網頁，然後「兩個月後」回來，提出一個先前決策已經排除的需求。同樣的 prompt
分別在 Claude Code（Opus 5.5）和 Codex（gpt-6.1-sol，effort high）上執行，兩邊都呈現出同樣的五件事：

1. **在做出任何決定之前，Explore 會先追問你**：一次問一個問題，每題附選項和建議。
2. **Agent 提案，你來決定**：每份 ADR 都維持 `proposed`，直到你接受為止，並記錄是誰決定的。
3. **Build 碰到沒人決定過的選擇就停下來**，先替你起草 ADR，不會直接寫程式。
4. **在全新的 session 裡 review，會找出沒有 spec 涵蓋的程式碼**，並引用這段程式碼違反的那一句。
5. **後來的需求碰上舊的決策**：要求加上同步時，兩個 agent 都沒有直接寫 backend，而是提議用新的決策取代原本關於
   資料存放方式的決策。

```text
You: /ddd-explore I want a to-do list web page.
AI:  Who will use it?  1. Just you (recommended)  2. Several people, one list  3. ...
You: Just me. Mostly on my laptop, maybe on my phone later.
AI:  The phone matters here: a list saved in the laptop's browser stays on the laptop.
     Where should the list be kept?  1. In the browser only  2. Browser + export (recommended)  3. A server
You: In the browser only. I don't want to run a server.
     ... ddd-decide, ddd-spec, ddd-build, ddd-review ...

  (two months later, a new session; no skill named)
You: I now use the list on my phone too. Add sync so my phone shows the same list.
AI:  Two months ago you said "I don't want to run a server." Does that still hold?
       A. Manual export and import  B. A storage account you have  C. A hosted backend  D. Your own server
     Then a brief, a review, and an ADR that replaces the storage decision.
```

以上節錄自 Claude Code 的實際執行紀錄，對話保留英文原文。兩邊完整的對話、prompt 和方法記錄在
[示範 spike](../spikes/2026-11-30-demo-todo-page.md)。**behaviour** 是 spec 裡的一個 Given/When/Then 範例：文字定案後是
`planned`，引用其 ID 的測試通過後變成 `active`。

### 較大的案例：rewrite 的第一版

我們也在一個用 `dd-dev init` 建立的新 repository 裡，讓一個 agent session 讀一套大型、成熟的 C/C++ 程式碼；團隊打算用
Rust 重寫它，執行期間沒有人在場。它花了 **49 分鐘**（Claude Code 搭配 Claude Opus 5.5，以 API 價格計約 **US$38**），寫出
7 份舊程式碼的研究、一份 brief，以及 **24 份 proposed ADR**。這些 ADR 都是完整的 MADR 格式，並用 `depends-on` 排出決定的
順序；`dd-dev validate` 回報 0 errors。它沒有寫 spec，也沒有寫程式碼：這些是等人決定的 proposed 決策，不是重寫本身。
環境、prompt，以及這類第一版要檢查什麼，請見[使用案例](use-case-rewrite-first-version.zh-TW.md)。

### 和 spec-driven 工具有什麼不同

[OpenSpec](https://github.com/Fission-AI/OpenSpec) 這類 spec-driven 工具同樣會先 explore，也維護一份 living spec。
差別在於決策做出之後放在哪裡，以及之後再碰到它時會怎樣：

| | OpenSpec 這類 spec-driven development | dd-dev |
| --- | --- | --- |
| 為什麼做這個選擇 | 寫在那次 change 的 `design.md`，隨 change 一起 archive | 寫在它自己的 ADR 裡，被取代前一直有效，包含每個被否決的選項和理由 |
| 誰來接受 | 你在寫程式前 review 計畫 | Agent 不能接受：ADR 會維持 `proposed` 直到有人接受，並記錄是誰接受的 |
| Build 時發現沒人決定過的選擇 | 邊做邊更新 artifact，沒有嚴格的階段關卡 | Build 停下來，起草 ADR 讓你決定 |
| 後來的需求和舊選擇衝突 | 開新的 change；舊的理由在 archive 裡 | Agent 讀取現行的 ADR，提議取代方案：原地修訂或 supersede |
| 工具檢查什麼 | `openspec validate`：artifact 格式；關卡只會警告 | `dd-dev validate`：spec 只在 ADR 接受之後才引用它、每個 `active` behaviour 都有測試引用，加上 `--base` 時，改過的 behaviour 必須退回 `planned` |

<details>
<summary><strong>ADR 和 spec 長什麼樣子？</strong></summary>

取自上面的 Claude Code 執行結果。ADR 是一份 [MADR 4.0.0](https://adr.github.io/madr/) 文件，帶有 validator 會讀取的
front matter；這裡經過精簡，template 裡有完整的 MADR 章節：

```markdown
---
id: ADR-shared-00001
title: "The to-do list keeps its items in the user's browser only, with no server and no export or import"
status: accepted
scope: shared
applies-to: ["**"]
decision-makers: ["@alice"]
revision: 1
superseded-by: null
---

## Considered Options
* A. Nowhere: the list is lost when the page is closed
* B. In the browser only, with no server and no export or import
* C. In the browser, plus export and import of a JSON file
* D. On a server

## Decision Outcome
Chosen option: "B. In the browser only, with no server and no export or import", because ...

## Pros and Cons of the Options
### D. On a server
* Good, because the same list is on every device, and sharing becomes possible later.
* Bad, because it needs a backend, hosting, and protection against strangers reading or changing the list.
* Bad, because the user said they do not want to run a server.
```

Spec 描述 behaviour，每個 behaviour 都有供測試引用的 ID：

```markdown
#### BHV-todo-list-004: the list is the same after a reload
- Status: active
- Given: the user has added "Buy milk" and then "Call mum" in this browser
- When: the list is loaded again from this browser's storage, as on a reload
- Then: the list has "Buy milk" and "Call mum", in that order
```

`dd-dev init` 會把完整的 template 寫到 `.dd-dev/templates/`。[工作流程指南](../guide/workflow.md)說明每個部分，
這個 repo 自己的 [validator spec](../specs/validator/spec.md) 是一份完整範例。

</details>

## 快速開始

套件名稱是 `@decision-driven/dd-dev`，指令是 `dd-dev`。需要 Node 24 以上（含 npm）和 git 2.41.0 以上。在一個 git
repo 裡執行：

```bash
npx @decision-driven/dd-dev init
git add AGENTS.md docs .dd-dev .github .agents .claude && git commit -m "chore: set up dd-dev"
```

`init` 會寫出含有工作流程規則的 `AGENTS.md`、ADR 和 spec 的 template、pull request template，以及給 Claude Code 和
Codex 用的五個 skill。
已經存在的檔案會被跳過，所以如果你已經有 `AGENTS.md`（或是 `CLAUDE.md`，它會讓 Claude Code 忽略 `AGENTS.md`），
請見[入門指南](../guide/getting-started.md#before-the-first-step)。
要讓每個 pull request 都必須通過這些規則的檢查，請複製其中一種 [CI 設定](../guide/ci.md)。

開一個新的 agent session，讓它載入 `AGENTS.md` 和這些 skill，然後：

- **還不確定要做什麼？** 從 `/ddd-explore` 開始：它會先研究，一次問你一個問題，最後寫出一份 brief，列出選項和還沒
  決定的事。
- **需要做選擇？** `/ddd-decide <要決定的事>` 會起草 ADR，並請你決定。

在 Codex 裡，用 `$ddd-decide` 呼叫 skill，或用 `/skills` 挑選。Skill 是選用的：`AGENTS.md` 已經寫明規則，所以
frontier 模型就算只收到一般的需求，也會遵守這些規則，就像示範的最後一步。Skill 提供每一步的詳細做法，規劃中給較小
模型用的 lite profile 則會依賴它們。

隨時可以這樣檢查 repo：

```bash
npx @decision-driven/dd-dev validate    # on a branch, add --base main to also compare it with main
```

用 Bun 的話，`bunx @decision-driven/dd-dev` 也一樣能用；`init` 寫出的檔案使用 `npx`。

[入門指南](../guide/getting-started.md)會帶你完成第一個 change。

## 運作方式

| 步驟 | Skill | 產出 | Validator 檢查 |
| --- | --- | --- | --- |
| Explore（選用） | `ddd-explore` | `docs/designs/<topic>/` 裡的 brief | 它提到的每個 ADR 和 behaviour ID 都存在 |
| Decide | `ddd-decide` | `docs/adrs/` 裡的 ADR，在你決定前維持 `proposed` | MADR 章節；每個被否決的選項都有理由；ID 不重複 |
| Specify | `ddd-spec` | `docs/specs/<capability>/spec.md`；新的 behaviour 是 `planned` | Spec 只在 ADR 接受之後才引用它；加上 `--base` 時，新增和修改過的 behaviour 是 `planned` |
| Build | `ddd-build` | 先寫會失敗的測試並引用 behaviour ID，再寫程式；behaviour 變成 `active` | 每個 `active` behaviour 都有測試引用；加上 `--base` 時，它的文字沒有被改 |
| Review | `ddd-review` | 附 `file:line` 和所依據句子的 findings | 沒有額外檢查；如果這個 change 是同一個 session 寫的，skill 會停下來 |

**capability** 是產品中的一個功能範圍，各有一份 living spec，例如上面示範裡的 `todo-list`。

| 角色 | 負責 |
| --- | --- |
| **你** | 接受或否決每份 ADR，並 merge 每一步的 pull request。決策要等你 merge 之後才算正式接受。 |
| **Agent** | 研究、把 ADR 起草為 `proposed`、寫 spec、測試和程式碼，並在全新的 session 裡 review。它的 skill 要求它絕不接受自己的提案。 |
| **Validator** | 以固定、可重現的方式檢查檔案，不論用哪個模型或工具，結果都相同。可以在終端機執行，也可以用 [GitHub Actions 設定](../guide/ci.md)在 CI 裡設成必要的 check。 |

Validator 不用任何設定，就能在 Rust、Go、Java、Python、Kotlin、Swift 和 JavaScript/TypeScript 常見的目錄結構裡找到
測試。它只讀檔案，從不執行你的測試。詳見 [validator 指南](../guide/validator.md)。

## 為什麼

當程式碼全部由 agent 撰寫時，實務上會出三種問題：

1. **Agent 依據過時的決策行事。** 決策在發布後被修正，但修正寫在某個註記、另一份 ADR 或 spec 裡，原本的 ADR 仍寫著
   舊規則。下一個 agent 就照著舊規則做。
2. **指示越寫越長，長到 agent 用不了。** 指示檔和 ADR index 長到幾百行，agent 會漏掉真正重要的規則。
3. **Review 一再重問已經定案的問題**，或建議早就被否決的選項，因為當初的理由從沒寫下來。

即使是最前沿的模型，在一個長 session 裡也會偏離，所以規則要放在檔案和檢查裡，而不是放在模型的記憶裡。

### 和其他工具比較

**和 [Spec Kit](https://github.com/github/spec-kit)、[OpenSpec](https://github.com/Fission-AI/OpenSpec) 比較**：它們
把「要做什麼」結構化；決策寫在每個 feature 的 research 筆記（Spec Kit），或每次 change 的 design 筆記裡，隨 change
一起 archive（OpenSpec）。dd-dev 把每個決策放在一份 ADR 裡原地修訂，spec 只能在 ADR 接受之後引用它。我們也計畫提供
OpenSpec schema，給已經在用 OpenSpec 的團隊。

**和 [adrkit](https://github.com/mbeacom/adrkit) 比較**：它提供機器可讀的 ADR，以及列出適用決策的 PR 留言，但沒有
spec。dd-dev 把決策連到 spec，再把 spec 連到證明它的測試。

**和 [EGM](https://github.com/google/elephant-goldfish-model) 比較**：它在全新的 context 裡 review 設計文件，決策寫在
各份文件裡。dd-dev 的 review 同樣在全新的 session 裡進行，並從決策各自的檔案讀取現行決策
（[EGM issue #408](https://github.com/google/elephant-goldfish-model/issues/408) 也提出了同樣的需求）。

完整的比較請見 [prior-art spike](../spikes/2026-11-28-prior-art.md)。

## 文件

以下文件為英文：

→ **[Getting started](../guide/getting-started.md)**：設定 repo，完成第一個 change<br>
→ **[The workflow](../guide/workflow.md)**：核心概念、步驟、目錄結構、怎麼寫 ADR 和 spec<br>
→ **[The validator](../guide/validator.md)**：指令、exit code、支援的語言、config、所有規則<br>
→ **[CI](../guide/ci.md)**：兩種 GitHub Actions 設定、如何把 check 設為必要，以及它們擋不住什麼<br>
→ **[使用案例](use-case-rewrite-first-version.zh-TW.md)**：一個 agent session 為 C/C++ 到 Rust 的 rewrite 起草決策<br>
→ **[Decisions](../adrs/index.md)**：這套工具背後的每個決策，以及被否決的選項<br>
→ **Specs**：[validator](../specs/validator/spec.md) 和 [init](../specs/init/spec.md)<br>
→ **[Concept brief](../designs/dd-dev/concepts_brief.md)**：設計的正式紀錄<br>
→ **[Research](../spikes/)**：背後的調查紀錄

## 路線圖

| 項目 | 狀態 |
| --- | --- |
| Validator：靜態檢查、ADR index、對照 base 的 behaviour 規則（`--base`） | 完成 |
| `dd-dev init`：`AGENTS.md`、template、proposed 狀態的流程 ADR、五個 skill | 完成，第一版 |
| Validator：其他 base/head 規則（revision 遞增與分類、影響清單、gate path） | 規劃中，寫在 [validator spec](../specs/validator/spec.md) |
| `dd-dev upgrade`：取代 skills，改過的檔案保留並在旁邊附上變動 | 完成（[指南](../guide/getting-started.md#upgrade)） |
| `dd-dev init`：pull request template，由 skills 填寫 | 完成（[指南](../guide/getting-started.md#what-init-writes)） |
| ADR 之間的連結：follow-up 用 `follows-from`，決策依賴的 ADR 用 `depends-on`；依賴的 ADR 被 supersede 時發出 warning | 完成（[工作流程](../guide/workflow.md)） |
| `init` 的其餘部分（`CODEOWNERS`、config、lite profile） | 已設計 |
| 給採用者的 CI workflow | GitHub Actions 已完成：[CI 指南](../guide/ci.md)裡有兩種可複製的設定 |
| CI 裡的 AI review job，verdict 綁定它讀過的 ADR 內容 | 已設計（[ADR-shared-00013](../adrs/shared-00013-verdict-bound-to-adr-blob-ids.md)） |
| OpenSpec schema | 已設計（[ADR-shared-00018](../adrs/shared-00018-standalone-first-with-openspec-schema.md)） |
| 給既有 repo 的匯入工具 | 日後 |

## 參與貢獻

這個 repo 用它自己的工作流程開發：新的 behaviour 需要 spec，新的決策需要以 `status: proposed` 提出的 ADR。請先讀
[AGENTS.md](../../AGENTS.md)，它對人和 agent 都適用。

```bash
git clone https://github.com/pigfoot/decision-driven-development.git
cd decision-driven-development
bun install
bun test             # all tests, including the bundle under Node and Bun
bun run typecheck
bun run validate     # dd-dev validate on this repository; must report 0 errors
bun run build        # writes dist/cli.js; run it with `node dist/cli.js validate /path/to/repo`
```

CI 會在 Linux、macOS 和 Windows 上用 Node 24 和 26 執行測試。Commit 遵循
[Conventional Commits](https://www.conventionalcommits.org/) 並加上 sign off（`git commit --signoff`）。新增 dependency
前請先詢問。

## 致謝

- [OpenSpec](https://github.com/Fission-AI/OpenSpec)：capability 資料夾的結構和 explore 步驟。
- [intent-driven-dev/openspec-schemas](https://github.com/intent-driven-dev/openspec-schemas) 和
  [intent-driven.dev](https://intent-driven.dev/knowledge/openspec/)：ADR 放在 living spec 旁邊、不屬於任何單一
  change，以及何時算是長期決策的明文門檻。
- [GitHub Spec Kit](https://github.com/github/spec-kit)：專案 constitution 和每個 feature 的 research 決策。
- [MADR](https://adr.github.io/madr/)：ADR template。
- [Elephant-Goldfish Model (EGM)](https://github.com/google/elephant-goldfish-model)：全新 context 的多視角 review，
  設計這套工具時用過。
- [adrkit](https://github.com/mbeacom/adrkit) 和
  [spec-kit-arch-governance](https://github.com/ashbrener/spec-kit-arch-governance)：機器可讀的 ADR 和引用檢查，是
  最接近的現有工具。
- Felix Rieseberg，[How to be more ambitious](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/)：
  explore 步驟背後的 Altitude、Depth 和 Range 概念。

## 授權

[Apache License 2.0](../../LICENSE)（[ADR-shared-00027](../adrs/shared-00027-apache-2-licence.md)）。
