# ページ遷移図：京葉線とポケモン図鑑

京葉線の駅一覧とポケモン図鑑は、共通の流れで登録・詳細表示・更新・削除を行う。削除は詳細画面で確認してから実行する。

```mermaid
flowchart TD
    List["一覧"] -->|追加| New["新規登録フォーム"]
    New -->|登録| Create["登録処理"]
    Create --> List
    New -->|戻る| List
    List -->|項目名を選ぶ| Detail["詳細"]
    Detail -->|戻る| List
    Detail -->|編集| Edit["編集フォーム"]
    Edit -->|戻る| Detail
    Edit -->|更新| Update["更新処理"]
    Update --> List
    Detail -->|削除を確認| Delete["削除処理"]
    Delete --> List
```

| 画面・処理 | 京葉線の駅一覧 | ポケモン図鑑 |
| --- | --- | --- |
| 一覧 | `GET /keiyo2` | `GET /pokemon` |
| 新規登録フォーム | `GET /keiyo2/create` | `GET /pokemon/create` |
| 登録処理 | `POST /keiyo2` | `POST /pokemon` |
| 詳細 | `GET /keiyo2/:number` | `GET /pokemon/:number` |
| 編集フォーム | `GET /keiyo2/edit/:number` | `GET /pokemon/edit/:number` |
| 更新処理 | `POST /keiyo2/update/:number` | `POST /pokemon/update/:number` |
| 削除処理 | `POST /keiyo2/delete/:number` | `POST /pokemon/delete/:number` |

京葉線の `:number` は配列内の位置で、ポケモン図鑑の `:number` は図鑑番号。両アプリともデータをサーバの配列で管理する。サーバを再起動すると初期データに戻る。
