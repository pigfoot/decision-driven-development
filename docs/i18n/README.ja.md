# dd-dev

[![ci](https://github.com/pigfoot/decision-driven-development/actions/workflows/ci.yml/badge.svg)](https://github.com/pigfoot/decision-driven-development/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@decision-driven/dd-dev.svg)](https://www.npmjs.com/package/@decision-driven/dd-dev)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](../../LICENSE)

**エージェントが提案し、人が決め、validator が記録の正しさを保ちます。**

[クイックスタート](#クイックスタート) · [仕組み](#仕組み) · [ドキュメント](#ドキュメント) · [決定一覧](../adrs/index.md)

[English](../../README.md) · [繁體中文](README.zh-TW.md) · 日本語

> この文書は英語版 [README](../../README.md)（0.0.2）の翻訳です。内容が異なる場合は英語版が優先されます。

`dd-dev` は **Decision-Driven Development**（DDD。Domain-Driven Design ではありません）のためのツールキットで、
AI エージェントがコードを書くチームを対象としています。すべての決定は ADR（Architecture Decision Record）として
記録され、却下した選択肢とその理由も残ります。spec は承認済みの ADR だけに基づいて書き、コードは spec に基づいて書きます。
プロンプト任せにせず、validator がこれらのつながりを検査します。

> **ステータス：0.0.2、初期段階。** validator、ADR index の生成、`dd-dev init` は動作し、テストは Linux、macOS、
> Windows で実行しています。5 つのワークフロー skill は、macOS 上の Claude Code と Codex で最初から最後まで通しで実行しました。
> CI で validator を実行する 2 つの GitHub Actions 設定は [CI ガイド](../guide/ci.md)にあります。`dd-dev upgrade` は
> 以前のリリースで設定したリポジトリを新しいリリースに更新します。CI 上の AI レビュージョブはまだありません。
> [ロードマップ](#ロードマップ)を参照してください。

## 実際の動き

5 つの skill で小さな ToDo リストの Web ページを作り、「2 か月後」に、以前の決定で除外したことを要望しました。同じ
プロンプトを Claude Code（Opus 5.5）と Codex（gpt-6.1-sol、effort high）で実行し、どちらでも次の 5 点が見られました。

1. **Explore は何かを決める前に、あなたに徹底的に質問します**：質問は 1 つずつで、それぞれに選択肢と推奨案が付きます。
2. **エージェントが提案し、あなたが決めます**：どの ADR もあなたが承認するまで `proposed` のままで、誰が決めたかも
   記録されます。
3. **build ステップは誰も決めていない選択で止まり**、コードを書く前に ADR の下書きを用意します。
4. **新しいセッションでのレビューは、どの spec にもないコードを見つけ**、違反している一文を引用します。
5. **後日の要望が古い決定とぶつかります**：同期を頼まれても、どちらのエージェントもバックエンドを書かず、保存方法の
   決定を置き換える新しい決定を提案しました。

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

Claude Code での実行結果を短くしたもので、会話は英語の原文のままです。両方の完全な記録、プロンプト、方法は
[デモの spike](../spikes/2026-11-30-demo-todo-page.md) にあります。**behaviour** は spec の中の Given/When/Then の例
1 つのことで、文面が合意されると `planned`、その ID を参照するテストが通ると `active` になります。

### より大きな例：リライトの第一版

`dd-dev init` で用意した新しいリポジトリで、1 つのエージェントセッションに、チームが Rust で書き直そうとしている大規模で
成熟した C/C++ のコードを読ませました。実行中、人はいませんでした。**49 分**（Claude Code と Claude Opus 5.5、API 価格で
約 **US$38**）で、古いコードの調査 7 本、brief 1 本、そして MADR の完全な形式による **`proposed` の ADR 24 本**を書き、
`depends-on` で決める順序を示しました。`dd-dev validate` はエラー 0 でした。spec もコードも書いていません。これは人が
決めるための提案された決定であり、リライトそのものではありません。構成、プロンプト、このような第一版で確認すべきことは
[ユースケース](use-case-rewrite-first-version.ja.md)にあります。

### spec 駆動のツールとの違い

[OpenSpec](https://github.com/Fission-AI/OpenSpec) のような spec 駆動のツールも、まず explore し、living spec を
保ちます。違いは、決定がその後どこに置かれるか、そしてその決定に関わる要望が再び出たときに何が起きるかです。

| | OpenSpec のような spec 駆動開発 | dd-dev |
| --- | --- | --- |
| その選択をした理由 | その change の `design.md` に書かれ、change とともに archive される | その決定専用の ADR に書かれ、置き換えられるまで有効。却下したすべての選択肢と理由も残る |
| 誰が承認するか | コードを書く前にあなたが計画をレビューする | エージェントには承認できない。ADR は人が承認するまで `proposed` のままで、誰が承認したかを記録する |
| build 中に見つかった、誰も決めていない選択 | 作業しながら成果物を更新する。厳密なフェーズゲートはない | build ステップが止まり、あなたが決めるための ADR を下書きする |
| 古い選択と矛盾する後日の要望 | 新しい change を作る。以前の理由は archive の中にある | エージェントが現行の ADR を読み、置き換えを提案する（同じ ADR を改訂するか、新しい ADR で supersede する） |
| ツールが検査するもの | `openspec validate`：成果物の形式。ゲートは警告のみ | `dd-dev validate`：spec が ADR を承認後にのみ参照していること、すべての `active` な behaviour がテストから参照されていること、`--base` 付きなら変更された behaviour が `planned` に戻ること |

<details>
<summary><strong>ADR と spec はどのようなものですか？</strong></summary>

上の Claude Code の実行から抜粋しました。ADR は [MADR 4.0.0](https://adr.github.io/madr/) 形式の文書で、validator が
読む front matter を持ちます。ここでは短くしていますが、テンプレートには MADR のすべての節があります。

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

spec は behaviour を記述し、それぞれにテストが参照する ID があります。

```markdown
#### BHV-todo-list-004: the list is the same after a reload
- Status: active
- Given: the user has added "Buy milk" and then "Call mum" in this browser
- When: the list is loaded again from this browser's storage, as on a reload
- Then: the list has "Buy milk" and "Call mum", in that order
```

`dd-dev init` は完全なテンプレートを `.dd-dev/templates/` に書き出します。[ワークフローのガイド](../guide/workflow.md)
が各部分を説明しており、このリポジトリ自身の [validator spec](../specs/validator/spec.md) が完全な例です。

</details>

## クイックスタート

パッケージ名は `@decision-driven/dd-dev`、コマンド名は `dd-dev` です。Node 24 以降（npm を含む）と git 2.41.0
以降が必要です。git リポジトリの中で実行します。

```bash
npx @decision-driven/dd-dev init
git add AGENTS.md docs .dd-dev .github .agents .claude && git commit -m "chore: set up dd-dev"
```

`init` は、ワークフローのルールを書いた `AGENTS.md`、ADR と spec のテンプレート、PR テンプレート、Claude Code と
Codex 用の 5 つの skill を書き出します。既存のファイルはスキップするので、すでに `AGENTS.md`（または Claude Code に `AGENTS.md` を
無視させる `CLAUDE.md`）がある場合は [Getting started](../guide/getting-started.md#before-the-first-step) を参照して
ください。すべての pull request でルールの検査を必須チェックにするには、[CI 設定](../guide/ci.md)のどちらかをコピーします。

エージェントの新しいセッションを開いて `AGENTS.md` と skill を読み込ませてから、次のように始めます。

- **何を作るかまだ決まっていない？** `/ddd-explore` から始めましょう。調査してから質問を 1 つずつ行い、選択肢と
  未決定の事項をまとめた brief を書きます。
- **選択に迷っている？** `/ddd-decide <迷っている選択>` が ADR を下書きし、あなたに決定を求めます。

Codex では、`$ddd-decide` で skill を呼び出すか、`/skills` から選びます。skill の利用は任意です。`AGENTS.md` に
ルールが書かれているので、frontier モデルは普通の言葉で頼んでもルールに従います（デモの最後のステップがその例です）。
skill は各ステップの手順を詳しく示すもので、計画中の小さなモデル向け lite profile では skill を前提にします。

リポジトリはいつでも次のコマンドで検査できます。

```bash
npx @decision-driven/dd-dev validate    # on a branch, add --base main to also compare it with main
```

Bun なら `bunx @decision-driven/dd-dev` でも同じように動きます。`init` が書き出すファイルは `npx` を使います。

[Getting started](../guide/getting-started.md) では、最初の change の進め方を順を追って説明しています。

## 仕組み

| ステップ | skill | 書き出すもの | validator が検査すること |
| --- | --- | --- | --- |
| Explore（任意） | `ddd-explore` | `docs/designs/<topic>/` の brief | 言及しているすべての ADR と behaviour の ID が存在すること |
| Decide | `ddd-decide` | `docs/adrs/` の ADR。あなたが決めるまで `proposed` | MADR の節、却下したすべての選択肢に理由があること、ID が重複しないこと |
| Specify | `ddd-spec` | `docs/specs/<capability>/spec.md`。新しい behaviour は `planned` | spec が ADR を承認後にのみ参照していること。`--base` 付きなら新規と変更済みの behaviour が `planned` であること |
| Build | `ddd-build` | behaviour の ID を参照し、まず失敗することを確かめるテスト、その後にコード。behaviour は `active` に | すべての `active` な behaviour がテストから参照されていること。`--base` 付きなら文面が変わっていないこと |
| Review | `ddd-review` | `file:line` と根拠の一文を付けた指摘 | validator による追加の検査はなし。change を書いたのと同じセッションで実行すると skill は停止する |

**capability** は、living spec を 1 つ持つプロダクトの一領域です。上のデモの `todo-list` がその例です。

| 誰が | 何をするか |
| --- | --- |
| **あなた** | 各 ADR を承認または却下し、各ステップの pull request をマージします。あなたのマージによって決定が承認済みになります。 |
| **エージェント** | 調査し、ADR を `proposed` として下書きし、spec、テスト、コードを書き、新しいセッションでレビューします。skill は、エージェントが自分の提案を決して承認しないよう指示しています。 |
| **validator** | どのモデルやツールを使っていても、ファイルを同じように決定的に検査します。ターミナルで実行でき、[GitHub Actions 設定](../guide/ci.md)を使えば CI の必須チェックにもできます。 |

validator は設定なしで、Rust、Go、Java、Python、Kotlin、Swift、JavaScript/TypeScript の一般的な構成からテストを
見つけます。ファイルを読むだけで、テストを実行することはありません。詳しくは [validator のガイド](../guide/validator.md)
を参照してください。

## なぜ必要か

エージェントがコードをすべて書くようになると、実際には次の 3 つの問題が起きます。

1. **エージェントが古い決定に基づいて動く。** リリース後に決定が修正されても、その修正はメモや別の ADR、spec に
   書かれ、元の ADR には古いルールが残ります。次のエージェントはその古いルールに従います。
2. **指示が増えすぎて、エージェントが使いこなせなくなる。** 指示ファイルや ADR index が数百行になり、エージェントは
   重要なルールを見失います。
3. **レビューで決着済みの問題が蒸し返される。** すでに却下した選択肢が再び提案されることもあります。どちらも、理由が
   一度も書き残されていないためです。

最先端のモデルでも長いセッションの中ではぶれていくので、ルールはモデルの記憶ではなく、ファイルと検査に置きます。

### 他のツールとの比較

**[Spec Kit](https://github.com/github/spec-kit) と [OpenSpec](https://github.com/Fission-AI/OpenSpec)**：何を作るかを
構造化します。決定は feature ごとの research ノート（Spec Kit）や、change ごとの design ノートに書かれ、change と
ともに archive されます（OpenSpec）。dd-dev は決定ごとに 1 つの ADR を持ち、変更はその ADR 自体を改訂し、spec は ADR を
承認後にのみ参照できます。OpenSpec を使っているチーム向けに OpenSpec スキーマも計画しています。

**[adrkit](https://github.com/mbeacom/adrkit)**：機械可読な ADR と、適用される決定を列挙する PR コメントを提供しますが、
spec は扱いません。dd-dev は決定を spec に、spec をそれを証明するテストに結び付けます。

**[EGM](https://github.com/google/elephant-goldfish-model)**：新しいコンテキストで設計文書をレビューし、決定は各文書の
中に書かれます。dd-dev のレビューも新しいセッションで行い、現行の決定をそれぞれのファイルから読みます
（[EGM issue #408](https://github.com/google/elephant-goldfish-model/issues/408) も同じことを求めています）。

詳しい比較は [prior-art の spike](../spikes/2026-11-28-prior-art.md) にあります。

## ドキュメント

以下のドキュメントは英語です。

→ **[Getting started](../guide/getting-started.md)**：リポジトリを準備し、最初の change を進める<br>
→ **[The workflow](../guide/workflow.md)**：基本的な考え方、ステップ、構成、ADR と spec の書き方<br>
→ **[The validator](../guide/validator.md)**：コマンド、終了コード、対応言語、設定、すべてのルール<br>
→ **[CI](../guide/ci.md)**：2 つの GitHub Actions 設定、チェックを必須にする方法、そして防げないこと<br>
→ **[ユースケース](use-case-rewrite-first-version.ja.md)**：1 つのエージェントセッションが C/C++ から Rust へのリライトの決定を起草<br>
→ **[Decisions](../adrs/index.md)**：このツールキットを支えるすべての決定と、却下した選択肢<br>
→ **Specs**：[validator](../specs/validator/spec.md) と [init](../specs/init/spec.md)<br>
→ **[Concept brief](../designs/dd-dev/concepts_brief.md)**：正となる設計文書<br>
→ **[Research](../spikes/)**：設計の根拠となった調査記録

## ロードマップ

| 項目 | 状態 |
| --- | --- |
| validator：静的検査、ADR index、base と比べる behaviour のルール（`--base`） | 完了 |
| `dd-dev init`：`AGENTS.md`、テンプレート、`proposed` 状態のプロセス ADR、5 つの skill | 完了（初版） |
| validator：その他の base/head ルール（revision の増加と分類、影響リスト、gate path） | 計画中。[validator spec](../specs/validator/spec.md) に記載 |
| `dd-dev upgrade`：skill を置き換え、編集済みのファイルは残して変更点を横に置く | 完了（[ガイド](../guide/getting-started.md#upgrade)） |
| `dd-dev init`：PR テンプレート（skill が記入する） | 完了（[ガイド](../guide/getting-started.md#what-init-writes)） |
| ADR 間のリンク：follow-up には `follows-from`、決定が依存する ADR には `depends-on`。依存先が supersede されると warning | 完了（[ワークフロー](../guide/workflow.md)） |
| `init` の残り（`CODEOWNERS`、設定、lite profile） | 設計済み |
| 導入者向けの CI ワークフロー | GitHub Actions は完了：[CI ガイド](../guide/ci.md)にコピーして使える 2 つの設定 |
| CI 上の AI レビュージョブ。判定は読んだ ADR の文面に結び付ける | 設計済み（[ADR-shared-00013](../adrs/shared-00013-verdict-bound-to-adr-blob-ids.md)） |
| OpenSpec スキーマ | 設計済み（[ADR-shared-00018](../adrs/shared-00018-standalone-first-with-openspec-schema.md)） |
| 既存リポジトリ向けのインポーター | 将来対応 |

## コントリビュート

このリポジトリは自身のワークフローで開発しています。新しい behaviour には spec が、新しい決定には
`status: proposed` で提案する ADR が必要です。まず [AGENTS.md](../../AGENTS.md) を読んでください。人にもエージェント
にも同じように適用されます。

```bash
git clone https://github.com/pigfoot/decision-driven-development.git
cd decision-driven-development
bun install
bun test             # all tests, including the bundle under Node and Bun
bun run typecheck
bun run validate     # dd-dev validate on this repository; must report 0 errors
bun run build        # writes dist/cli.js; run it with `node dist/cli.js validate /path/to/repo`
```

CI は Linux、macOS、Windows で Node 24 と 26 を使ってテストを実行します。コミットは
[Conventional Commits](https://www.conventionalcommits.org/) に従い、Signed-off-by 行を付けます（`git commit --signoff`）。
依存関係を追加する前には相談してください。

## 謝辞

- [OpenSpec](https://github.com/Fission-AI/OpenSpec)：capability フォルダーの構成と explore ステップ。
- [intent-driven-dev/openspec-schemas](https://github.com/intent-driven-dev/openspec-schemas) と
  [intent-driven.dev](https://intent-driven.dev/knowledge/openspec/)：ADR を living spec の横に、特定の change の外に
  置くこと、そして長期的な決定とみなす基準を明文化すること。
- [GitHub Spec Kit](https://github.com/github/spec-kit)：プロジェクトの constitution と、feature ごとの research による
  決定。
- [MADR](https://adr.github.io/madr/)：ADR のテンプレート。
- [Elephant-Goldfish Model (EGM)](https://github.com/google/elephant-goldfish-model)：新しいコンテキストでの多視点
  レビュー。このツールキットの設計中に使いました。
- [adrkit](https://github.com/mbeacom/adrkit) と
  [spec-kit-arch-governance](https://github.com/ashbrener/spec-kit-arch-governance)：機械可読な ADR と参照の検査。
  dd-dev に最も近い既存ツールです。
- Felix Rieseberg、[How to be more ambitious](https://felixrieseberg.com/how-to-be-more-ambitious-a-tutorial-for-humans-with-models/)：
  explore ステップの背景にある Altitude、Depth、Range の考え方。

## ライセンス

[Apache License 2.0](../../LICENSE)（[ADR-shared-00027](../adrs/shared-00027-apache-2-licence.md)）。
