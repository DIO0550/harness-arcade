# トラブルシューティング

ハーネスそのもの（と開発環境）が動かないときのためのもの。

## ハーネス

- hook が動かない → 設定ファイルの JSON が壊れていないか、どの設定ファイルが読まれているかを確認する
- permissions の許可が効かない → フォルダを信頼（trust）しているかを確認する
- 設定がどれから来ているか分からない → 設定の優先順位（ユーザー / プロジェクト / ローカル）を確認する

## devcontainer

- 外部への通信が失敗する（`Connection refused` / `icmp-admin-prohibited`） → devcontainer は外向き通信を許可リストで絞っている。必要な通信先なら `.devcontainer/init-firewall.sh` の `ALLOWED_DOMAINS` に足してコンテナを再起動する
- 許可しているはずのドメインに途中から届かなくなった → 許可先の IP はコンテナ起動時に 1 回だけ解決している。CDN の IP が変わった可能性があるので、コンテナを再起動する
- DB に繋がらない → `pg_isready`（環境変数 `PGHOST` などは設定済み）で `db` サービスが起きているか確認する
- `/resume` に前のセッションが出ない → `~/.claude` は `claude-config` ボリュームに残している。`docker compose down -v` などでボリュームごと消していないか確認する
