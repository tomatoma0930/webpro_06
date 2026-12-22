# ポケモン図鑑 開発者向け仕様書

## 概要

ポケモンの図鑑番号、名前、タイプ、分類、高さ、重さを管理する。図鑑の一覧から個別の情報を参照し、登録、更新、削除できる。データはサーバー起動時に配列へ読み込まれ、初期状態では全国図鑑No.0001〜0009を保持する。

## データ構造

`app5.js` 内の配列 `pokemon` に、以下のオブジェクトを格納する。

| キー | 型 | 内容・制約 |
| --- | --- | --- |
| `number` | 整数 | 図鑑番号。正の安全な整数、重複不可。識別子として使用する |
| `name` | 文字列 | 名前。必須 |
| `type` | 文字列 | タイプ。必須 |
| `category` | 文字列 | 分類。必須 |
| `height` | 数値 | 高さ（m）。正の有限な数値 |
| `weight` | 数値 | 重さ（kg）。正の有限な数値 |

データ例

```json
{
  "number": 1,
  "name": "フシギダネ",
  "type": "くさ・どく",
  "category": "たねポケモン",
  "height": 0.7,
  "weight": 6.9
}
```

図鑑番号は画面上で4桁以上のゼロ埋め表示とする。編集時は図鑑番号を固定し、他の項目を更新する。初期データの出典は[ポケモンずかん](https://zukan.pokemon.co.jp/)。

## ページ遷移

```mermaid
stateDiagram-v2
    state "図鑑一覧" as List
    state "新規登録" as Create
    state "詳細" as Detail
    state "編集" as Edit
    state "削除確認" as Confirm
    [*] --> List
    List --> Create: ポケモンを追加
    Create --> List: 登録または戻る
    List --> Detail: 名前を選択
    Detail --> List: 図鑑に戻る
    Detail --> Edit: 編集
    Edit --> List: 更新
    Edit --> Detail: 詳細に戻る
    Detail --> Confirm: 削除
    Confirm --> Detail: キャンセル
    Confirm --> List: OK
```

## HTTPメソッドとリソース

| メソッド | リソース | 処理 |
| --- | --- | --- |
| GET | `/pokemon` | 図鑑番号、名前、タイプを表で表示 |
| GET | `/pokemon/create` | 新規登録HTMLへリダイレクト |
| GET | `/public/pokemon_add.html` | 登録フォームを表示 |
| GET | `/pokemon/:number` | 指定図鑑番号の詳細を表示 |
| GET | `/pokemon/edit/:number` | 現在の内容を入力済みの編集フォームを表示 |
| POST | `/pokemon` | 新規登録後、一覧へリダイレクト |
| GET | `/pokemon_add` | クエリパラメータによる新規登録 |
| POST | `/pokemon/update/:number` | 内容の更新後、一覧へリダイレクト |
| POST | `/pokemon/delete/:number` | 指定データを削除後、一覧へリダイレクト |

画面に送るテンプレートは `pokemon.ejs`、`pokemon_detail.ejs`、`pokemon_edit.ejs`。削除前の確認はブラウザの確認ダイアログで行う。

## REST API

| メソッド | リソース | 入力 | 正常時 |
| --- | --- | --- | --- |
| GET | `/api/pokemon` | なし | 200、一覧のJSON配列 |
| GET | `/api/pokemon/:id` | 図鑑番号 | 200、対象のJSONオブジェクト |
| POST | `/api/pokemon` | 全6項目 | 201、新しいデータ |
| PUT | `/api/pokemon/:id` | 名前、タイプ、分類、高さ、重さ | 200、更新後のデータ |
| DELETE | `/api/pokemon/:id` | 図鑑番号 | 204、本文なし |

POST、PUTの本文はJSONまたはフォーム形式で指定する。PUTに図鑑番号を指定する場合はURLの番号と一致させる。

## 主な処理とエラー

- `pokemonByNumber` でURLの図鑑番号を検証し、配列から該当データを検索する。
- `pokemonInput` で必須文字列と高さ・重さの正の数値を確認する。
- `newPokemon` で図鑑番号の検証と重複確認を行い、データを追加する。
- 更新時は検証に成功した場合に対象オブジェクトを変更する。削除時は `splice` で対象データを取り除く。
- 入力条件に違反した場合はHTTP 400、データが存在しない場合は404を返す。画面にはエラー内容と戻るリンクを表示し、APIはエラーのJSONを返す。

## 保存と制約

画面とREST APIは同じ配列を使用する。サーバー終了時に登録内容は失われ、再起動すると初期の9件へ戻る。

## 確認結果

一覧・詳細・登録・更新・削除、REST API全操作、図鑑番号の重複、負の高さ、存在しない番号、画面とAPIのデータ共有を確認済み。

関連ファイル：[app5.js](../app5.js)、[新規登録HTML](../public/pokemon_add.html)、[一覧](../views/pokemon.ejs)、[詳細](../views/pokemon_detail.ejs)、[編集](../views/pokemon_edit.ejs)
