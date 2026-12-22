# ラーメン屋訪問記録 開発者向け仕様書

## 概要

訪問したラーメン屋の店名、メニュー、評価、コメントを記録する。店名またはメニューの検索、評価の絞り込み、登録順・評価順の並べ替えができる。

## データ構造

`ramen.js` の配列 `records` に訪問記録を保存する。

| キー | 型 | 内容・制約 |
| --- | --- | --- |
| `id` | 整数 | 自動採番される記録ID |
| `name` | 文字列 | 店名。必須 |
| `menu` | 文字列 | 食べたメニュー。必須 |
| `rating` | 整数 | 評価。1〜5、必須 |
| `comment` | 文字列 | 感想。任意、空欄は空文字列 |

```json
{
  "id": 1,
  "name": "ラーメン店A",
  "menu": "醤油ラーメン",
  "rating": 4,
  "comment": "スープがおいしかった"
}
```

同じ店やメニューを複数回登録できる。IDは1から増加し、削除後もサーバー起動中は再利用しない。評価は5つの星で表し、例えば4は★★★★☆と表示する。

## ページ遷移

```mermaid
stateDiagram-v2
    state "一覧・検索" as List
    state "新規登録" as Create
    state "詳細" as Detail
    state "編集" as Edit
    state "削除確認" as Confirm
    [*] --> List
    List --> List: 検索・絞り込み・並べ替え
    List --> Create: 訪問記録を追加
    Create --> List: 登録または戻る
    List --> Detail: 店名を選択
    Detail --> List: 一覧へ戻る
    Detail --> Edit: 編集
    Edit --> List: 更新または戻る
    Detail --> Confirm: 削除
    Confirm --> Detail: キャンセル
    Confirm --> List: 削除確定
```

## HTTPメソッドとリソース

| メソッド | リソース | 処理 |
| --- | --- | --- |
| GET | `/ramen` | 一覧、検索・絞り込み・並べ替え |
| GET | `/ramen/create` | 新規登録フォーム |
| GET | `/ramen/:id` | 詳細表示 |
| GET | `/ramen/edit/:id` | 編集フォーム |
| GET | `/ramen/delete/:id` | 削除の確認画面 |
| POST | `/ramen` | 登録後、一覧へリダイレクト |
| POST | `/ramen/update/:id` | 更新後、一覧へリダイレクト |
| POST | `/ramen/delete/:id` | 削除後、一覧へリダイレクト |

## 一覧の検索条件

| クエリ | 値 | 処理 |
| --- | --- | --- |
| `search` | 文字列 | 店名とメニューの部分一致。英字の大文字・小文字を区別しない |
| `rating` | 空欄、1〜5 | 評価の完全一致。空欄は全評価 |
| `sort` | 空欄、`high`、`low` | 登録順、評価の高い順、評価の低い順 |

フィルタと並べ替えは同時に使用できる。同じ評価の記録は登録順に並べる。

## REST API

| メソッド | リソース | 入力 | 正常時 |
| --- | --- | --- | --- |
| GET | `/api/ramen` | 一覧のクエリ（任意） | 200、JSON配列 |
| GET | `/api/ramen/:id` | 記録ID | 200、対象のJSON |
| POST | `/api/ramen` | 店名、メニュー、評価、コメント（任意） | 201、登録したデータ |
| PUT | `/api/ramen/:id` | 店名、メニュー、評価、コメント（任意） | 200、更新後のデータ |
| DELETE | `/api/ramen/:id` | 記録ID | 204、本文なし |

POSTとPUTの本文はJSONまたはフォーム形式で受け付ける。例

```json
{"name":"ラーメン店A","menu":"醤油ラーメン","rating":4,"comment":""}
```

## 主な処理とエラー

- `list` は配列を `filter` で絞り込み、評価順の場合は `sort` で並べ替える。
- `input` で必須項目と評価の値を検証する。
- `create` は新しいIDを付けて配列に追加する。
- `find` でIDを検索し、`update` で変更、`remove` で削除する。
- 不正な入力ではHTTP 400を返す。画面では入力内容を保持し、エラーを表示する。存在しないIDは404。APIのエラーはJSONで返す。
- 削除画面で削除するボタンを押したときに実際の削除を実行する。

## 保存と制約

データは画面とREST APIで共有する。サーバー再起動時は0件に戻る。

## 確認結果

一覧・詳細・登録・編集・削除、削除確認、必須項目、任意コメント、評価範囲、同一店・メニューの再登録、部分一致検索、評価絞り込み、評価順、API全操作、存在しないIDのエラーを確認済み。

関連ファイル：[ramen.js](../ramen.js)、[一覧](../views/ramen.ejs)、[登録・編集](../views/ramen_form.ejs)、[詳細](../views/ramen_detail.ejs)、[削除確認](../views/ramen_confirm.ejs)
