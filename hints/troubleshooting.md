# トラブルシューティング

ハーネスそのもの（と開発環境）が動かないときのためのもの。

## ハーネス

- hook が動かない → 設定ファイルの JSON が壊れていないか、どの設定ファイルが読まれているかを確認する
- permissions の許可が効かない → フォルダを信頼（trust）しているかを確認する
- 設定がどれから来ているか分からない → 設定の優先順位（ユーザー / プロジェクト / ローカル）を確認する

## devcontainer

コマンドはホスト側の `.devcontainer` フォルダで実行する。

- 外部への通信が失敗する（`403` や証明書のエラー） → プロキシが拒否している。`docker compose logs proxy` で `TCP_DENIED` の行を見て、必要な通信先なら `proxy/allowed-domains.txt` に足し、`docker compose exec proxy reload` で反映する
- Gradle や Maven だけが外に繋がらない → この 2 つは `HTTPS_PROXY` を読まない。`~/.gradle/gradle.properties` と `~/.m2/settings.xml` のプロキシ設定（イメージで作っている）が残っているか確認する
- 何にも繋がらなくなった（`docker compose ps` で `app` が unhealthy） → `firewall` が Compose を介さずに再起動した。`docker compose restart app` を実行する
- DB に繋がらない → `pg_isready`（環境変数 `PGHOST` などは設定済み）で `db` が起きているか確認する
- `/resume` に前のセッションが出ない → `~/.claude` は `claude-config` ボリュームに残している。`docker compose down -v` などでボリュームごと消していないか確認する
