# workspace

ここに実装する（React + React Router のフロントと、Spring Boot + PostgreSQL のバックエンド）。

- devcontainer では、このフォルダが `/arcade/workspace` として開かれる。ゲーム要件（`../requirements/games`）・共通機能の要件（`../requirements/common`）・フィクスチャ（`../fixtures`）も相対パスで見える。ステージとヒントはコンテナに渡していないので、ホスト側で読む
- このフォルダは自分のリポジトリにする（`git init`）。親リポジトリ（harness-arcade）は、このファイルと `.claude/settings.json`・`.claude/skills/session-log/` 以外の中身を追跡しない
- 最初に選んだゲーム 1 本を、ここで 1 つのアプリとして作る（ゲームごとにフォルダを分けない）
- `journal/` に記録（1 セッション 1 ファイル）を置き、コミットして残す。記録はプロジェクトの skill `session-log`（`.claude/skills/session-log/`）で付ける。トランスクリプトそのものはコミットしない（秘密情報が混ざることがある）
- CLAUDE.md・`.claude/`（settings・hooks・skills・サブエージェント）は自分で作る。`.claude/settings.json`（セッションを残す設定。ここに自分の設定を足していく）と `.claude/skills/session-log/` だけはリポジトリが渡す（直してもよい）
