# ダーツ練習記録 開発者向け仕様書

## 概要

1投ずつダーツの命中位置を記録し、得点、試合進行、成績、アワードを計算する。1〜4人の練習・対戦に対応し、終了済み試合は最新50件まで保存する。

## ゲームの種類

| 種別 | ゲーム | ルール |
| --- | --- | --- |
| 01 | 301、501、701、901、1101、1501 | 残り得点を0にする。IN・OUT・BULLと上限ラウンドを設定できる |
| CRICKET | STANDARD CRICKET、CUT THROAT | 15〜20とBULLを3マークで閉じる。CUT THROATは2〜4人 |
| 練習 | COUNT-UP | 全命中の有効得点を加算 |
| 練習 | CRICKET COUNT-UP | 20〜15、BULL、最後は全クリケット対象の順に得点 |
| 練習 | EAGLE'S EYE | BULLのみ得点。25/50点 |
| 練習 | BULL練習、ナンバー練習、自由練習 | 目標と投数に応じて得点 |

301・501の初期上限は10ラウンド、701〜1501および対戦CRICKETは20ラウンド、通常練習は8ラウンド。01は1〜100ラウンド、独自練習は1人1〜300投を設定できる。

## データ構造

`darts.js` で進行中の試合 `active` と終了済みの試合配列 `history` を管理する。

| 項目 | 型 | 内容 |
| --- | --- | --- |
| `id` | 整数 | 保存時に自動採番する試合ID |
| `date` | 文字列 | ISO形式の日時 |
| `settings` | オブジェクト | ゲーム設定 |
| `events` | 配列 | 投球を発生順に保持 |
| `result` | オブジェクト | 終了時に計算された得点、順位、成績 |
| `note` | 文字列 | 任意の練習メモ |

### settings

| キー | 型 | 内容 |
| --- | --- | --- |
| `game` | 文字列 | 対応ゲーム名 |
| `names` | 配列 | プレイヤー名（1〜4人） |
| `rounds` | 整数 | ラウンド上限 |
| `throws` | 整数 | 独自練習の1人あたりの投数 |
| `number` | 文字列 | ナンバー練習の対象（1〜20） |
| `inRule`、`outRule` | 文字列 | OPEN、DOUBLE、MASTER |
| `bull` | 文字列 | FAT、SEPARATE |

### events の要素

| キー | 型 | 内容 |
| --- | --- | --- |
| `player` | 整数 | プレイヤーの配列位置（0始まり） |
| `round` | 整数 | ラウンド番号（1始まり） |
| `dart` | 整数 | ラウンド内の投数（0〜2） |
| `hit` | 文字列 | S1〜S20、D1〜D20、T1〜T20、S-BULL、D-BULL、MISS |

`result` は計算結果の `players`、`round`、`current`、`winner`、`finished`、`used`、`dart` を持つ。各プレイヤーの得点、順位、マーク数、ラウンド別記録、成績を保持する。

## ページ遷移

```mermaid
stateDiagram-v2
    state "ゲーム選択" as Select
    state "プレイヤー・ルール設定" as Setup
    state "投球記録" as Play
    state "訂正確認" as Correct
    state "試合結果" as Result
    state "履歴一覧" as History
    state "履歴詳細" as Detail
    [*] --> Select
    Select --> Setup: ゲーム選択
    Setup --> Play: 開始
    Setup --> Select: 戻る
    Play --> Play: 投球・取消
    Play --> Correct: 訂正で後続投球が無効
    Correct --> Play: 訂正確定またはキャンセル
    Play --> Result: ゲーム終了
    Result --> Play: 投球訂正により続行
    Result --> Detail: 保存
    Select --> History: 試合履歴
    History --> Detail: 記録を選択
    Detail --> Detail: メモ更新
    Detail --> History: 削除または戻る
    Play --> Select: ゲーム選択・破棄
    History --> Select: 戻る
```

## HTTPメソッドとリソース

| メソッド | リソース | 処理 |
| --- | --- | --- |
| GET | `/darts` | ゲーム選択と進行中の試合情報 |
| GET | `/darts/create?game=...` | プレイヤー・ルールの設定 |
| POST | `/darts/start` | 設定を検証して新規試合を開始 |
| GET | `/darts/play` | 得点・記録用紙・終了時の成績を表示 |
| POST | `/darts/throw` | 1投分の命中位置を追加 |
| POST | `/darts/correct` | 指定投球を訂正し、必要に応じて確認画面を表示 |
| POST | `/darts/undo` | 最新の投球を取り消す |
| POST | `/darts/discard` | 進行中の試合を破棄 |
| POST | `/darts/save` | 終了済み試合を履歴に保存し詳細へ移動 |
| GET | `/darts/history` | 履歴一覧 |
| GET | `/darts/:id` | 履歴詳細 |
| POST | `/darts/update/:id` | 練習メモ更新後、詳細へ移動 |
| POST | `/darts/delete/:id` | 試合削除後、履歴一覧へ移動 |

## 得点・進行処理

`darts_rules.js` の `calculate(settings, events)` で投球記録を先頭から順に処理する。プレイヤー、ラウンド、投球順を検証し、得点・進行状態を再構成する。

- 01では有効なIN条件に達してから得点を減算する。残点が負、制限されたOUTで残点が1、または0でもOUT条件を満たさないとBUST。ラウンド開始時の得点へ戻し、次のプレイヤーに交代する。FAT BULLはS-BULL・D-BULLとも50点、SEPARATEは25点・50点。
- STANDARD CRICKETでは各対象のマークを3まで増やし、閉じた後の有効な追加マークを自分に加点する。CUT THROATでは対象を閉じていない対戦相手に加点する。BULLは1マーク25点。全対象を閉じて、STANDARDでは同点以上、CUT THROATでは同点以下なら勝利となる。
- 3投、BUSTまたは設定上限で交代し、ラウンド上限または勝利条件で終了する。01とCUT THROATは少ない得点順、その他は多い得点順で順位を決める。
- 訂正後に進行順が変わる場合は、後続の無効になる投球数を確認画面で示し、承認後に無効部分を取り除く。該当分は再入力する。
- 名称未入力時はPlayer番号を使用する。進行中の試合がある状態で新規開始しようとしたときはエラーを表示する。

### 成績とアワード

| 指標 | 算出方法 |
| --- | --- |
| PPD | 有効得点合計 ÷ 全記録投球数 |
| PPR | PPD × 3 |
| MPR | 有効マーク合計 ÷ 全記録投球数 × 3 |
| 命中率 | 対象への命中回数 ÷ 全記録投球数 × 100 |
| 最高ラウンド得点 | ラウンド得点の最大値 |

BUSTラウンドの得点は0、投球は命中統計に含める。アワードは有効なラウンドの結果から集計し、同一ラウンドで複数条件を満たす場合はそれぞれ加算する。

| アワード | 判定 |
| --- | --- |
| LOW TON | 100〜150点（CRICKET対戦を除く） |
| HIGH TON | 151〜180点（CRICKET対戦を除く） |
| HAT TRICK | 3投すべてBULL |
| TON 80 | 3投すべてT20 |
| THREE IN THE BLACK | 3投すべてD-BULL |
| THREE IN A BED | 同じナンバーのダブルまたはトリプルに3投 |
| WHITE HORSE | CRICKET対戦で15〜20の異なるトリプルに3投 |

## REST API

| メソッド | リソース | 入力 | 正常時 |
| --- | --- | --- | --- |
| GET | `/api/darts` | なし | 200、履歴配列 |
| GET | `/api/darts/:id` | 試合ID | 200、試合データ |
| POST | `/api/darts` | settings、events、note（任意） | 201、新しい試合データ |
| PUT | `/api/darts/:id` | note（文字列） | 200、更新済み試合 |
| DELETE | `/api/darts/:id` | 試合ID | 204、本文なし |

登録時は終了済みの正しい投球順の記録が必要であり、得点・成績はサーバー側で計算する。更新対象は練習メモ。例

```json
{
  "settings": {
    "game": "自由練習",
    "names": ["Player 1"],
    "rounds": 1,
    "throws": 1,
    "number": "20",
    "inRule": "OPEN",
    "outRule": "OPEN",
    "bull": "FAT"
  },
  "events": [
    {"player": 0, "round": 1, "dart": 0, "hit": "T20"}
  ],
  "note": ""
}
```

POSTの本文と投球順に不正がある場合は400、存在しないIDは404を返す。

## 保存と制約

画面とAPIで履歴を共有し、51件目保存時に最古の記録を取り除く。サーバー停止時にデータが失われる。得点と成績は本仕様書に記載した個人練習用のルールで計算する。

## 確認結果

全14ゲームの開始と終了、1〜4人の設定、01のIN・OUTとBUST、CRICKETの得点・マーク、投球訂正、命中集計・アワード、履歴保存・更新・削除・50件上限、REST API全操作を確認済み。

参考資料：[DARTSLIVEアプリ アワードの出現条件](https://dlapp.zendesk.com/hc/ja/articles/360055745754)、[DARTSLIVE3サービスマニュアル](https://www.dartslive.jp/info/support/pdf/D3E_service_ver2.0.pdf)。

関連ファイル：[darts.js](../darts.js)、[darts_rules.js](../darts_rules.js)、`views/darts*.ejs`
