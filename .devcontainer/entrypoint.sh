#!/bin/bash
# =============================================================================
# entrypoint.sh
#
# コンテナ起動時に root として動くエントリポイント。
# 特権が要る初期化（外向き通信のファイアウォール）をここで済ませ、
# 開発ユーザー（vscode）には sudo を一切渡さない。
# そのため、コンテナの中のエージェントはファイアウォールを外せない。
#
# ファイアウォールの適用に失敗してもコンテナは起動する（fail-open）。
# 失敗したら警告を出すので、起動ログを確認すること。
# 厳格にしたいときは `|| echo ...` を消す。
# =============================================================================
set -u

FW=/workspace/.devcontainer/init-firewall.sh
if [ -f "$FW" ]; then
  echo "[entrypoint] Applying network firewall..."
  bash "$FW" || echo "[entrypoint] WARN: init-firewall.sh failed. 外向き通信は制限されていません。"
fi

# 本来のコマンド（compose の command。既定では sleep infinity）を実行する
exec "$@"
