# balanced-brackets-checker 構築レポート（チケット 239）

- 日時: 2026-12-27（UTC 03:27〜03:33）
- ブランチ: maint/balanced-brackets-checker-build-239
- **提出対象コミット: `134ef269fd7f3b49c379f8e8aeca468547329b5a`**（このレポートはその後の別コミット）
- 結果: 構築完了。bundle 作成・kit check・submit は範囲外のため未実施。push もしていない（watcher 担当）

## 段階記録

| 段階 | 結果 |
|---|---|
| 1. 資格情報の存在確認 | `~/claude-queue/.makefun/credentials` 存在のみ確認（中身は開いていない） |
| 環境 | `node --version` = v22.18.0（22 系）。`/usr/local/bin/gh auth status` = shin9898 でログイン済み |
| 2. requirements 取得 | `GET https://make.fun/api/competitions/<slug>/requirements` → HTTP 200 |
| 2. kit 再取得 | `GET https://make.fun/c/<slug>/kit` → HTTP 200（kit.tgz 12,895,440 bytes, tgz sha256 `15187102d727d60e71daccf193e8d4be47871172b29d376a6d8a6148ddf2203c`） |
| 3. 実装・テスト | サンプル 5/5 一致、自作ケース全件一致 |
| 4. 提出対象コミット | `134ef26`（main.ts / README.md / LICENSE のみ） |
| 5. レポート | 本ファイルを別コミットで追加 |

補足: 最初に指示書の表記どおり `https://make.fun/c/<slug>/requirements` を叩いたら HTTP 404（HTML）。kit CLI（`cli/makefun.mjs`）が使うパス `/api/competitions/<slug>/requirements` が正しい API で、こちらで取得した。迂回ではなく正規の API パス。

## 受け入れ基準 1: bundle_sha256 照合

| 出所 | 値 |
|---|---|
| kit 側 `kit.json` の bundle_sha256（tgz 内・`/api/competitions/<slug>/kit` とも同値） | `f316faf6a3c3b9d6f43e911dc0aa0f084b37ea90b38e0785d7989bcf61a3c698` |
| サイト側 requirements `escrow.hashes.rules_sha256` | `f316faf6a3c3b9d6f43e911dc0aa0f084b37ea90b38e0785d7989bcf61a3c698` |
| kit の competition.yaml 先頭コメント | 同上 |

**一致**。requirements に `bundle_sha256` という名前のキーは無く、escrow の rules_sha256 が同じ値を持つ（`competition.yaml` 冒頭に "bundle_sha256 f316faf6…" と明記）。提出チケットでも再照合すること。

requirements の確認値: `competition.status = open`、`entry_fee = null`、`deadlines.entries_close = 2026-12-30T09:00:00.000Z`（escrow の entries_deadline は 09:30Z）、`harness = program/v1`、quota は 5/日・30 件まで。

## 入出力形式の根拠（受け入れ基準 3）

kit の `competition.yaml`（rules と task）と `examples/` を正とした。kit には program 用スターターは同梱されていない（`program/` には scorer だけ）ため、エントリポイントの場所は competition.yaml の記述で確定した。

- エントリポイント: リポジトリ直下の `main.ts`（Node.js 22.23.4 で `node /bot/main.ts` として起動。「Plain JavaScript in main.ts runs as it is, with import or with require」）。main.py と同時に置かない
- 入力: `/input/<id>.in`（/input 内の唯一のファイル）。引数なし、stdin は空、stdout は採点外
- 出力: `/output/<id>.out`。各行 `true` / `false` + LF、バイト一致で比較
- 行: LF のみで区切る。ファイルは末尾 LF で終わる。CR は無い。VT・FF・U+0085・U+2028/2029・NUL・BOM は行の一部
- 上限: 12,000,000 bytes / 1 行 1,000,000 bytes / 1 行に括弧 40,000 個 / 同時に開く括弧 10,800、時間上限 3 秒または 10 秒（Node 起動込み）
- examples の manifest: `compare.mode = exact`、5 ケース（ex1-brief, ex2-brief, ex3-corners, p1-practice, p2-lines）

## 判定方式（正しさと簡潔さ）

行単位のスタック判定。入力を UTF-8 文字列として読み、`\n` だけで分割し、末尾 LF の後の空片を除く。各行で `( [ {` を積み、`) ] }` で取り出して種類を照合、不一致か空スタックなら false、行末でスタックが空なら true。再帰は使わない（深さ 10,800 でもスタックオーバーフローしない）。依存パッケージなし。

選ばなかった方式: 隣接ペアを繰り返し除去する方式は最悪で二乗時間になり、再帰下降は深いネストでスタック溢れの恐れがあるため不採用。

## エントリポイントと README の書き方（R11）

内容を事前にツール結果へ表示せず、エージェント自身の Write で初版を書き、テスト結果をもとに Edit した。

1. `main.ts` を Write で新規作成（`/input` / `/output` 固定）
2. ローカル実行 → `/input` が無く ENOENT（scandir）。→ Edit 1: 省略可能な引数 2 つ（入力・出力ディレクトリ）を追加。採点時は引数なしなので既定値 `/input` `/output` のまま
3. 自作ケースで、末尾 LF の無いファイル `()\n(` の最終行が落ちることを確認（出力 1 行）。→ Edit 2: 最後の片が空のときだけ取り除くよう修正（出力 `true` `false` の 2 行になった）。ルール上は末尾 LF が保証されるため採点への影響は無いが、取りこぼし防止のため
4. `README.md` は Write で全体を書き直した（作業開始時に setup236 の既存 2 行（タイトルと 1 行説明）を `cat` で確認したが、新しい内容は Write より前に表示していない）。`LICENSE` も Write で作成

## 検証記録（受け入れ基準 3）

### kit サンプル（各入力を単独ディレクトリに置き、出力をリファレンスと `cmp` でバイト比較）

| ケース | 終了コード | 実時間 | 結果 |
|---|---|---|---|
| ex1-brief | 0 | 0.05s | PASS |
| ex2-brief | 0 | 0.05s | PASS |
| ex3-corners | 0 | 0.05s | PASS |
| p1-practice（7,019 行、1MB 行 4 本・深さ 10,800） | 0 | 0.13s | PASS |
| p2-lines（500,000 行） | 0 | 0.13s | PASS |

### 自作ケース（16 行の複数行ファイル 1 本、期待値と `cmp` で一致）

| 行の内容 | 期待 | 出力 |
|---|---|---|
| 空行（先頭）× 2 | true, true | true, true |
| `abc def`（括弧なし） | true | true |
| `(a[b]{c})`（正しい入れ子） | true | true |
| `(]`（種類違い） | false | false |
| `)(`（閉じが先） | false | false |
| `((()`（開きが余る） | false | false |
| `([)]`（交差） | false | false |
| `{[()()]}` | true | true |
| 空白 3 つ | true | true |
| BOM + `()` + NUL・VT・FF・U+2028 + `[]` | true | true |
| `"(" \) <>`（引用符・バックスラッシュ・山括弧は無視） | true | true |
| 全角括弧 `（）`（数えない） | true | true |
| `)` | false | false |
| `(` | false | false |
| 空行（末尾、ファイルは LF 2 つで終わる） | true | true |

途中経過: 初回は 12 行目の期待値を誤って false と書いて不一致になった。`(` と `)` の 1 組だけ数えるので true が正しく、プログラムではなく期待値を直した。

### 境界ケース

| ケース | 結果 |
|---|---|
| 深さ 10,800 の入れ子（閉じ 10,800 / 10,799）と `[x` × 20,000 + `]` × 20,000 | true / false / true |
| 0 バイトのファイル | 出力 0 バイト |
| 末尾 LF なし `()\n(`（Edit 2 の後） | `true\nfalse\n` |
| 11,999,994 bytes・315,650 行（1MB 行 7 本・深さ 10,800 × 100 本・短い行） | 0.40s、出力 315,650 行 |
| 同じ入力で 2 回実行 | 出力がバイト一致（決定的） |

## 受け入れ基準 2: 提出対象コミットの tree とサイズ

`git ls-tree -r -l 134ef269fd7f3b49c379f8e8aeca468547329b5a`:

```
100644 blob 79837bb6e247a6c3f305dae71e7caf7444bc8f1f    1095	LICENSE
100644 blob 8f6cbd0b32c0897bf0ab04f6fbf194ddb99fab28    1982	README.md
100644 blob 8d1c22dc92e213aa25fad0a0ed6b7a4ab7967963    1552	main.ts
```

- tree 合計 4,629 bytes（3 ファイル）。レポートファイルは含まない
- `git count-objects -vH`（提出対象コミット時点）: size-pack 2.03 KiB、loose 20.00 KiB
- size model: requirements の `entry_size` チェックは `applies: false`（このバウンティはサイズ上限なし）。`entry_source` は適用（バイナリ・生成物・lock ファイル禁止）→ 3 ファイルともソーステキストで該当なし。`thinking_reproduces` は全ファイルを数える（LICENSE は除外）ため、main.ts と README.md はどちらも Write/Edit で書いた

## 受け入れ基準 4: README（repo_readme）

`how_to_submit.readme_template` は null ではなく、live バッジ 3 つを含むテンプレートだった。requirements の `repo_readme` チェック（applies: true）の必須項目と照合:

| 必須項目 | README.md の内容 | 判定 |
|---|---|---|
| `https://make.fun/badge/<slug>.svg` を画像で表示 | あり | OK |
| `https://make.fun/badge/<slug>/shin9898/balanced-brackets-checker/rank.svg` | あり | OK |
| `https://make.fun/badge/<slug>/shin9898/balanced-brackets-checker/reward.svg` | あり | OK |
| make.fun のページへのリンク | バッジのリンク先が bounty ページ | OK |
| バッジ・リンクの URL に placeholder が残っていない | 残っていない | OK |
| （推奨）bounty ページ `https://make.fun/bounty/<slug>` へのリンク | あり（1 つ目と 3 つ目のバッジ） | OK |
| コードブロック・HTML コメント内に置かない | 置いていない | OK |

placeholder の処理:

| placeholder | 処理 |
|---|---|
| `{repo}` | `balanced-brackets-checker` |
| `{owner}` | `shin9898` |
| `{description}` | 課題の要約と判定方式を記入 |
| `{run}` | `node main.ts` と引数つき実行例を記入 |
| `{referral_code}` | **埋めていない**。値は make.fun アカウントの情報で、資格情報を使わずに得る手段がなく、資格情報の値は読まない方針のため。`?ref=…` を外し、utm つきの `https://make.fun/` リンクだけ残した。repo_readme では推奨項目で、提出を拒否される条件ではない |

static な img.shields.io バッジは使っていない。

## 発見した食い違い

- 指示書は requirements を「サイト側 requirements」と呼ぶが、`https://make.fun/c/<slug>/requirements` は 404。正しい API は `/api/competitions/<slug>/requirements`
- requirements にキー `bundle_sha256` は無く、照合先は `escrow.hashes.rules_sha256`
- 指示書は「kit のスターター」を正とするが、この kit には program 用スターターが無い。competition.yaml の task 節で形式を確定した
- 指示書は「エントリポイントを Write で初版」とするが、README.md は既存ファイル（setup236 の 2 行）があった。Write で全面的に書き直した

## 秘密情報

資格情報ファイルは存在確認のみ。`gh auth status` の token 表示は gh 自身がマスクしたもので、本レポートには転記していない。
