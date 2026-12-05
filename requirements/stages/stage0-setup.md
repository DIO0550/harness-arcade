# ステージ 0: 準備

主に学ぶもの: devcontainer、Claude Code の導入、最初の CLAUDE.md

## MUST

- devcontainer で起動できる / compose で PostgreSQL が立ち上がる / Spring Boot と React + React Router の雛形が起動する
- CLAUDE.md に、スタック・ビルドとテストのコマンド・ディレクトリ構成を書く
- 記録のテンプレート（[`templates/session-log.md`](../../templates/session-log.md)）を `journal/` に置き、最初のセッションから手で記録を始める
- ユーザー設定（`~/.claude/settings.json`）で `cleanupPeriodDays` を大きな値（例: `36500`）にし、`~/.claude` を devcontainer の外に永続化して、トランスクリプトが消えないようにする
  - `0` は無期限ではなく設定エラーになる（最小値は 1）

## 確認シナリオ

- devcontainer を作り直したあとも、前のセッションが `/resume` に残っている

## 設計の問い

- CLAUDE.md に何を書き、何を書かないか（長すぎると読まれない）
