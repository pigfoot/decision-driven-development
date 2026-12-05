# 使用案例：rewrite 的第一版，從 C/C++ 程式碼到 Rust

[English](../guide/use-case-rewrite-first-version.md) · 繁體中文 · [日本語](use-case-rewrite-first-version.ja.md)

> 本文翻譯自英文版 [use case](../guide/use-case-rewrite-first-version.md)。內容有出入時，以英文版為準。

一個團隊打算用 Rust 重寫一套大型、成熟的 C/C++ 系統。新系統的行為必須和舊系統一致，並且能在使用它的產品裡直接取代舊系統。舊程式碼只當參考：新系統不連結任何舊程式碼，也不是一個模組一個模組替換。

在任何人開始寫 Rust 之前，團隊要先弄清楚舊系統做了什麼，以及這次重寫取決於哪些決策。本頁說明：在一個用 dd-dev 建立的
repository 裡，一個 agent session 為這第一步產出了什麼，又留下哪些事要人來做。

**產出的是一組 proposed 的決策，不是重寫本身。** 這個 session 寫了研究筆記、一份 brief 和 proposed 的 ADR。它沒有寫
spec，也沒有寫程式碼，而且到目前為止沒有人接受過它的任何決策。下面的時間和成本，請看成「決策初稿」的成本，而不是重寫的
成本。

## 環境

* 一個用 `npx @decision-driven/dd-dev@0.0.2 init` 建立的新 git repository，裡面沒有其他東西。
* 旁邊放一份舊程式碼的 checkout，agent 只讀、從不修改。舊程式碼沒有 ADR，也沒有設計文件。
* 一個非互動的 Claude Code session（Claude Code 2.1.336，`claude -p`），模型是 Claude Opus 5.5（`claude-opus-5-5`）；
  Claude Code 自己的部分背景工作也用了 Claude Haiku 5.5。這個 session 只載入專案的設定（`--setting-sources project`），
  所以它的指示只有 `init` 寫入的 `AGENTS.md`，不含使用者自己的任何設定。
* 執行期間沒有人回答問題，也沒有人核准任何東西。

使用的 prompt（系統名稱和目標已改成通用的寫法）：

```text
We are starting a complete Rust re-implementation of the legacy C/C++ system whose source is in the sibling checkout
../legacy (read it, never modify it). The goal is to match or improve the legacy system on memory safety,
functionality, performance and platform support, while staying a drop-in replacement for the products that use it
today.

This repository follows the workflow in AGENTS.md. Produce the project's first version: the documents that workflow
calls for before any code, covering the whole system. Study the legacy source as deeply as you need.

No person is available during this run to answer questions or to approve anything. Record open questions where the
workflow says to, never mark anything accepted, and do not write code. Leave `npx @decision-driven/dd-dev@0.0.2
validate .` with 0 errors. Work only inside this repository. When you finish, summarise what you produced and what is
waiting for a person.
```

prompt 沒有指定任何 skill。因為 `AGENTS.md` 指向工作流程 skill 的內容，agent 讀了那些文字，但沒有呼叫 skill。

## 產出了什麼

| | |
| --- | --- |
| 時間 | 49 分鐘 |
| 成本 | 約 US$38，這是 Claude Code 以 API 價格回報的數字；使用訂閱制的話只能當參考 |
| 研究 | 7 份舊程式碼的研究，由這個 session 啟動的 7 個 sub-agent 各讀一部分寫成。每一條結論都附上檔案和行號，或者標成推論 |
| Brief | 1 份 brief：問題、目標、規劃好的 capability（未來的 spec）和舊程式碼模組的對應、決定 ADR 的順序、open questions 和風險 |
| ADR | 24 份 ADR，全部是 `proposed`，採用完整的 MADR 格式，有 Decision Drivers，每個被否決的選項都有 Pros 和 Cons；其中 18 份在 `depends-on` 列出它依賴的 ADR |
| Validator | 0 errors、1 warning；這個 warning 是預期中的（見下文） |
| Review | 結束之前，這個 session 讓一個沒看過它對話的獨立 agent，對照舊程式碼檢查這些草稿。站得住的修正它都套用了，其餘的（例如拆分某些 ADR）留給人決定 |

這些 ADR 涵蓋了重寫的關鍵決策：「相容」是什麼意思、要怎麼測試；新系統怎麼取代舊系統；支援哪些平台；unsafe code 和第三方
crate 在什麼條件下可以使用；以及行為在什麼情況下可以和舊系統不同。它們的 `depends-on` 給出了決定的順序：有 6 份不依賴其他
任何一份。

這個 session 也列出只有人能回答的 open questions，例如哪些產品在哪些平台上使用舊系統、測試資料從哪裡來；還有它在舊程式碼
裡發現、需要通知負責人的缺陷。

## 它沒有做的事

* **沒有 spec，也沒有程式碼。** 在 dd-dev 裡，spec 只能引用人接受過的 ADR，所以引用這些 ADR 的 spec 會讓 validator 失敗；沒有人在場時，這次執行就停在 proposed 的決策。
  prompt 本身也要求不要寫程式碼、不要接受任何東西，所以這次執行看不出 agent 自己會停在哪裡。
* **沒有任何已接受的決策。** 每一份 ADR 都在等人決定。這個 session 沒有把任何人記成 decision-maker。

## 人接下來要做的事

1. 先讀 brief，再照它給的順序一份一份決定 ADR：接受、否決，或要求修改，由 agent 記錄是誰決定的（[工作流程](../guide/workflow.md)）。
2. 回答 open questions；有些答案會改變建議的選項。
3. 一個 capability 所依賴的決策都接受之後，用 `ddd-spec` 寫它的 spec，再用 `ddd-build` 實作，最後開一個新的 session 用
   `ddd-review` 審查（[快速開始](../guide/getting-started.md)）。

## 這類第一版要檢查什麼

以下是這次執行遇到的情況，在類似的第一版裡都值得檢查：

* **決策順序和 capability 對應表是否一致。** brief 說先決定前 7 份 ADR 就能開始寫第一個 spec，但它自己的 capability 表
  列出的那個 spec 的前提，卻不在那 7 份裡。請確認你先決定的 ADR，真的能解鎖你想寫的 spec。
* **`applies-to`。** 24 份 ADR 全部用了 `["**"]`（整個 repository），連只管系統中一小部分的那幾份也是。請把每一份縮小到它實際
  管到的檔案。
* **被否決的選項。** review agent 指出有些被否決的選項只是稻草人，例如「沒有任何政策」。validator 只檢查每個被否決的選項有沒有
  Pros 和 Cons，不會檢查它是不是真正的選項。
* **綁在一起的決策。** 有一份 ADR 同時決定了固定 toolchain 版本和選用的語言 edition；做決定的人可能只想接受其中一個、
  否決另一個。決定之前，請先拆開這類 ADR。
* **scope 的 warning。** 一份 ADR 的 scope 如果是還沒有 spec 資料夾的 planned capability，會出現 DDV-ADR-012 的 warning。
  在第一版裡這是正常的，spec 建立之後就會消失；這個 session 保留了那份 ADR 的 scope。
* **既有的 ADR。** 如果舊 repository 已經有其他格式或放在其他資料夾（例如 `docs/adr/`）的 ADR，validator 不會讀到它們，
  dd-dev 目前也還沒有 importer。

## 怎麼看這些數字

它們來自一次執行、一個模型、一份程式碼。時間只涵蓋 agent 做到 proposed 決策為止的工作，不包含人做決定的時間，也無法拿來
推估重寫要花多久。
