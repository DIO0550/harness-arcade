# workspace

ここに実装する（React + React Router のフロントと、Spring Boot + PostgreSQL のバックエンド）。

- devcontainer では、このフォルダが `/arcade/workspace` として開かれる。ゲーム要件（`../requirements/games`）・共通機能の要件（`../requirements/common`）・フィクスチャ（`../fixtures`）・テンプレート（`../templates`）も相対パスで見える。ステージとヒントはコンテナに渡していないので、ホスト側で読む
- このフォルダは自分のリポジトリにする（`git init`）。親リポジトリ（harness-arcade）は、このファイル以外の中身を追跡しない
- `journal/` に記録（1 セッション 1 ファイル）を置き、コミットして残す。テンプレートは [`templates/session-log.md`](../templates/session-log.md)。トランスクリプトそのものはコミットしない（秘密情報が混ざることがある）
- CLAUDE.md・`.claude/`（settings・hooks・skills・サブエージェント）は自分で作る
