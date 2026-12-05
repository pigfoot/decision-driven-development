# ユースケース：リライトの第一版、C/C++ のコードから Rust へ

[English](../guide/use-case-rewrite-first-version.md) · [繁體中文](use-case-rewrite-first-version.zh-TW.md) · 日本語

> この文書は英語版の[ユースケース](../guide/use-case-rewrite-first-version.md)の翻訳です。内容が異なる場合は英語版が優先されます。

あるチームが、大規模で成熟した C/C++ のシステムを Rust で書き直そうとしています。新しいシステムは古いシステムと同じように
動作し、それを使う製品の中で古いシステムとそのまま置き換えられなければなりません。古いコードは参照にすぎません。新しい
システムには古いコードを一切リンクせず、モジュール単位で置き換えることもしません。

誰かが Rust を書き始める前に、チームは古いシステムが何をしているのか、そしてリライトがどの決定に左右されるのかを知る必要が
あります。このページでは、dd-dev で用意したリポジトリで、1 つのエージェントセッションがこの最初のステップとして何を作り、
何を人に残したのかを示します。

**成果物は提案された決定の集まりであり、リライトそのものではありません。** このセッションが書いたのは調査メモ、brief、
そして `proposed` の ADR です。spec もコードも書いておらず、その決定はまだ誰にも承認されていません。以下の時間とコストは、
リライトのコストではなく、決定の初稿にかかったコストとして読んでください。

## 構成

* `npx @decision-driven/dd-dev@0.0.2 init` で用意した、ほかに何も入っていない新しい git リポジトリ。
* その隣に置いた古いコードのチェックアウト。エージェントは読むだけで、変更はしていません。古いコードには ADR も設計文書も
  ありませんでした。
* 非対話の Claude Code セッション 1 つ（Claude Code 2.1.336、`claude -p`）。モデルは Claude Opus 5.5（`claude-opus-5-5`）で、
  Claude Code 自身のバックグラウンド処理の一部には Claude Haiku 5.5 も使われました。セッションはプロジェクトの設定だけを
  読み込んだ（`--setting-sources project`）ため、指示は `init` が書いた `AGENTS.md` だけで、利用者自身の設定は含まれません。
* 実行中、質問に答えたり何かを承認したりする人はいませんでした。

使ったプロンプト（システム名と目標は一般的な書き方に変えてあります）：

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

プロンプトはどの skill も指定していません。`AGENTS.md` がワークフローの skill の本文を指しているため、エージェントはその
本文を読みましたが、skill を呼び出してはいません。

## 作られたもの

| | |
| --- | --- |
| 時間 | 49 分 |
| コスト | 約 US$38。Claude Code が API 価格で報告した額で、サブスクリプションの場合は目安にすぎません |
| 調査 | 古いコードの調査 7 本。セッションが起動した 7 つのサブエージェントが、それぞれ一部分を読んで書きました。すべての主張にファイルと行番号を付けるか、推測であると明記しています |
| Brief | brief 1 本：問題、目標、計画した capability（将来の spec）と古いコードのモジュールとの対応、ADR を決める順序、未解決の質問、リスク |
| ADR | ADR 24 本。すべて `proposed` で、Decision Drivers と、却下したすべての選択肢の長所と短所を含む MADR の完全な形式です。うち 18 本は、依存する ADR を `depends-on` に挙げています |
| Validator | エラー 0、警告 1。この警告は想定どおりです（後述） |
| レビュー | 終了前に、このセッションは会話を見ていない別のエージェントに、古いコードと照らして草稿を確認させました。妥当な修正は反映し、残り（一部の ADR の分割など）は人の判断に残しました |

ADR はリライトを左右する決定を扱っています。「互換」とは何を意味し、どうテストするか。新しいシステムが古いシステムをどう
置き換えるか。どのプラットフォームをサポートするか。unsafe なコードとサードパーティの crate をどんな条件で使えるか。そして
どんな場合に古いシステムと異なる動作を許すか。`depends-on` の一覧から決める順序がわかります。6 本はほかのどれにも依存して
いません。

このセッションは、人にしか答えられない未解決の質問も挙げています。たとえば、どの製品がどのプラットフォームで古いシステムを
使っているか、テスト用の入力をどこから得るか、といったものです。また、古いコードの中で見つけ、その担当者に知らせるべき
欠陥も挙げています。

## しなかったこと

* **spec もコードもありません。** dd-dev では、spec は人が承認した ADR だけを引用できます。そのためこれらの ADR を引用する
  spec は validator で失敗し、人がいなければこの実行は `proposed` の決定で止まります。プロンプト自体もコードを書かないこと、何も承認しないことを求めていたので、
  この実行からは、エージェントが自分ならどこで止まっていたかはわかりません。
* **承認された決定はありません。** すべての ADR が人の判断を待っています。セッションは誰も decision-maker として記録して
  いません。

## 人が次にすること

1. brief を読み、示された順序で ADR を 1 本ずつ決めます。承認、却下、または修正の依頼をし、誰が決めたかはエージェントが
   記録します（[ワークフロー](../guide/workflow.md)）。
2. 未解決の質問に答えます。答えによっては推奨の選択肢が変わります。
3. ある capability が依存する決定がすべて承認されたら、`ddd-spec` でその spec を書き、`ddd-build` で実装し、新しい
   セッションで `ddd-review` によりレビューします（[はじめに](../guide/getting-started.md)）。

## このような第一版で確認すること

以下はこの実行で見つかったことで、同様の第一版ではどれも確認する価値があります。

* **決定の順序と capability の対応表。** brief は最初の 7 本の ADR を決めれば最初の spec に着手できるとしていましたが、
  同じ brief の capability 表では、その spec の前提がその 7 本の外にありました。先に決める ADR が、書きたい spec を本当に
  解放するかを確認してください。
* **`applies-to`。** 24 本の ADR はすべて `["**"]`（リポジトリ全体）を使っていました。システムの一部分だけを扱うものも
  同じです。それぞれを実際に扱うファイルに絞ってください。
* **却下した選択肢。** レビューのエージェントは、却下した選択肢の一部が「方針なし」のような藁人形だと指摘しました。validator は
  却下した選択肢に長所と短所があるかは確認しますが、それが本当の選択肢だったかは確認しません。
* **束ねられた決定。** ある ADR は、ツールチェーンの固定と言語エディションの選択を一緒に決めていました。決める人は
  一方を承認し、もう一方を却下したいかもしれません。決める前にこうした ADR を分割してください。
* **scope の警告。** spec フォルダーがまだない計画中の capability を scope にした ADR には、警告 DDV-ADR-012 が出ます。
  第一版ではこれは想定どおりで、spec ができれば消えます。このセッションはその ADR の scope をそのまま残しました。
* **既存の ADR。** 古いリポジトリにすでに別の形式やフォルダー（`docs/adr/` など）の ADR がある場合、validator はそれを
  読みません。また dd-dev にはまだインポーターがありません。

## 数字の読み方

これらは 1 回の実行、1 つのモデル、1 つのコードベースから得た数字です。時間はエージェントが `proposed` の決定に至るまでの
作業だけで、人が決める時間は含まず、リライトにかかる期間についても何も示しません。
