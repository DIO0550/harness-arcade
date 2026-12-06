# workspace

ここに実装する（React + React Router のフロントと、Spring Boot + PostgreSQL のバックエンド）。

- devcontainer では、このフォルダが `/arcade/workspace` として開かれる。ゲーム要件（`../requirements/games`）・共通機能の要件（`../requirements/common`）・フィクスチャ（`../fixtures`）も相対パスで見える。ヒントはコンテナに渡していないので、ホスト側で読む
- このフォルダは自分のリポジトリにする（`git init`）。親リポジトリ（harness-arcade）は、このファイル・雛形（下記）・`.claude/settings.json`・`.claude/skills/session-log/` 以外の中身を追跡しない
- 最初に選んだゲーム 1 本を、ここで 1 つのアプリとして作る（ゲームごとにフォルダを分けない）
- `journal/` に記録（1 セッション 1 ファイル）を置き、コミットして残す。記録はプロジェクトの skill `session-log`（`.claude/skills/session-log/`）で付ける。トランスクリプトそのものはコミットしない（秘密情報が混ざることがある）
- CLAUDE.md・`.claude/`（settings・hooks・skills・サブエージェント）は自分で作る。`.claude/settings.json`（セッションを残す設定。ここに自分の設定を足していく）と `.claude/skills/session-log/` だけはリポジトリが渡す（直してもよい）

## 雛形

起動して画面と API が繋がるところまでの雛形を置いてある。中身は自由に作り替えてよい。

```
workspace/
├─ package.json          # pnpm の版を固定（packageManager）
├─ pnpm-workspace.yaml   # pnpm の設定（サプライチェーン対策を含む）
├─ pnpm-lock.yaml
├─ frontend/             # React + React Router + Vite + TypeScript、テストは Vitest + Testing Library
└─ backend/              # Spring Boot（Java 21・Gradle）+ PostgreSQL、マイグレーションは Flyway
```

### 動かす

```bash
# フロント（http://localhost:5173）。/api は backend（8080）へ中継する
pnpm install
pnpm --filter frontend dev
pnpm --filter frontend test:run    # テスト
pnpm --filter frontend build       # 型チェック + ビルド

# バックエンド（http://localhost:8080/api/health）。db には devcontainer の環境変数で繋がる
cd backend
./gradlew bootRun
./gradlew test
```

- テーブルは Flyway のマイグレーション（`backend/src/main/resources/db/migration/V1__*.sql`）で作る。Hibernate にはテーブルを作らせない設定（`ddl-auto=validate`）にしてある

### 依存を入れるときの決まり（`pnpm-workspace.yaml`）

| 設定 | 内容 |
|---|---|
| `minimumReleaseAge: 10080` | 公開から 7 日経っていない版は入れない。新しすぎる版を指定すると失敗する |
| `trustPolicy: no-downgrade` | 前の版より信頼の根拠（Trusted Publishing・provenance）が弱い版は入れない |
| `blockExoticSubdeps: true` | 依存の依存が git や tarball の URL を指すのを拒否する |
| `strictDepBuilds: true` / `allowBuilds` | 依存のインストールスクリプトは実行しない。必要なものだけ `allowBuilds` に足す |
| `saveExact: true` | `package.json` に `^` を付けず、版を固定して書く |

- どうしても新しい版が要るときは `minimumReleaseAgeExclude` に足す
- Gradle は配布物（`gradle-wrapper.properties` の `distributionSha256Sum`）をハッシュで照合する
