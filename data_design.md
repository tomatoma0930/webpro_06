# データ表示アプリの設計

ポケモン図鑑、ラーメン屋訪問記録、ダーツ練習記録の3つを、サーバー側の配列とEJSで実装する。

| アプリ | 一覧 | 詳細 | 登録・設定 |
| --- | --- | --- | --- |
| ポケモン図鑑 | `/pokemon` | `/pokemon/:number` | `/pokemon/create` |
| ラーメン屋訪問記録 | `/ramen` | `/ramen/:id` | `/ramen/create` |
| ダーツ練習記録 | `/darts/history` | `/darts/:id` | `/darts` でゲームを選択 |

各アプリのデータ構造、ページ遷移、HTTPメソッド、REST APIは[仕様書一覧](spec.md)に記載する。

京葉線とポケモン図鑑の共通操作は[ページ遷移図](page_sequence.md)、HTMLフォームとEJSの使い分けは[フォームの基礎](form_notes.md)を参照する。

サーバーを再起動するとデータは初期状態に戻る。
