# harness-arcade

Claude Code などのコーディングエージェントで開発するときの「ハーネス」（CLAUDE.md・hooks・permissions・skills・サブエージェントなど）と「ループ」（エージェントに実装させ、テスト → 修正を回す流れ）を、ゲーム作りを題材に学ぶためのリポジトリ。

> ステータス: 構想中

- **学習の目的はループエンジニアリング**: 人間の介入をどれだけ減らし、AI の動きを縛れるか。ゲームの完成は手段で、目的ではない
- **完成品は渡さない**: アプリもハーネスの設定（`.claude/` など）も自分で作る。例外は記録用の skill `session-log`、セッションを残す設定（`.claude/settings.json` の `cleanupPeriodDays`）、起動できるだけのアプリの雛形と pnpm・Gradle の設定（学ぶ対象ではない環境部分）だけ。完成品を渡すと、hooks などを「どう設定していけばいいか」が学べないため
- **リポジトリが渡すのは要件**: ゲームの基本要件（最低限満たすべきもの）を示し、それ以上の拡張は自由
- アプリ自体は普通の Web アプリ（React + React Router / Java + Spring Boot + PostgreSQL）。アプリの中で LLM やエージェントは動かさない

## 地図

```
harness-arcade/
├─ README.md               # この地図、進め方、MUST/SHOULD/MAY の読み方
├─ .devcontainer/          # 開発環境（外向き通信を許可リストで絞った devcontainer + PostgreSQL）
├─ requirements/
│  ├─ games/               # ゲームの要件
│  └─ common/              # 共通機能（ユーザー登録・ログイン・記録）
├─ fixtures/               # ルールの入力 → 期待結果（JSON）
├─ hints/
│  ├─ perspectives.md      # 縛り方の切り口
│  ├─ layers.md            # 着目点の段
│  ├─ symptoms.md          # 症状ごとのヒント
│  └─ troubleshooting.md   # ハーネスが動かないとき
└─ workspace/              # ここに実装する（または fork して別リポジトリで）
   ├─ pnpm-workspace.yaml  # pnpm の設定（サプライチェーン対策）
   ├─ frontend/            # 雛形: React + React Router + Vite
   ├─ backend/             # 雛形: Spring Boot + PostgreSQL（Gradle）
   ├─ .claude/
   │  ├─ settings.json     # セッションを残す設定（cleanupPeriodDays: 9999）
   │  └─ skills/session-log/  # 記録用の skill
   └─ journal/             # 自分の記録（1 セッション 1 ファイル）
```

| リポジトリが渡すもの | 自分で作るもの |
|---|---|
| ゲーム要件（MUST/SHOULD/MAY） | ゲーム本体（フロント・バックエンド） |
| 共通機能の要件（ユーザー・記録） | ユーザー登録・ログイン・記録 |
| フィクスチャ（ゲームのルールの入力 → 期待結果） | フィクスチャを読むテスト |
| ヒント（症状ごとの問いかけ・縛り方の切り口） | CLAUDE.md、`.claude/settings.json` に足す設定、hooks、skills（記録用以外）、サブエージェント |
| 記録用の skill（`session-log`） | — |
| 開発環境（devcontainer） | — |
| 雛形（起動できるだけのフロント・バックエンドと、pnpm・Gradle の設定） | — |

## 要件の読み方

| 段階 | 意味 |
|---|---|
| **MUST** | 必須。最小限に絞っている |
| **SHOULD** | 推奨。満たせるなら満たす |
| **MAY** | 自由に拡張してよい |

## 進め方

最初に [ゲーム](requirements/games/) を 1 つ選び、そのゲーム 1 本を `workspace/` で作る。ゲームごとにフォルダやアプリを分けない。

決まった順番や課題はない。まずハーネスなしで作らせ、困ったところを記録し、繰り返し出る困りごとをハーネスで直していく。何を作るかに迷ったら [hints/](hints/) の症状の一覧と切り口・段を見る。

### 記録からハーネスを育てる

まず作らせてみて、何をさせたか・何をやり直したかを記録していく。同じ困りごとが繰り返し出てきたら、それをハーネスにする。

```
作らせる → 記録する → 振り返る → 繰り返し出る困りごとをハーネス化 → また作らせる
```

- **事実はセッションから、判断は人が書く**
  - セッションから取るもの: セッション ID、開始・終了時刻、自分の指示、中断した回数、ツール呼び出しの回数、失敗したコマンド、拒否された操作、テストの実行回数と失敗回数、編集したファイル、コンパクションの有無
  - 人が書くもの: このセッションの目的、結果の評価、やり直した理由、ハーネス化の候補を採用するか
- 記録には、リポジトリが渡すプロジェクトの skill [`session-log`](workspace/.claude/skills/session-log/SKILL.md)（`workspace/.claude/skills/session-log/`）を使う。セッションの終わりや次のセッションの始めに「記録して」と頼む。普通のファイルなので、自分の記録の付け方に合わせて直してよい
  - 事実はトランスクリプトからスクリプトで集め、判断が要ることはユーザーに聞いて、`workspace/journal/` に 1 ファイルで書く
  - 記録し忘れるようになったら、hook でリマインドする
- 記録（要約した md）は git にコミットして残す。トランスクリプトそのものはコミットしない（`.env` の中身など、秘密情報が混ざることがある）

## 開発環境（devcontainer）

VS Code の Dev Containers で開く（Docker が必要）。先に `.devcontainer/.env.example` を `.devcontainer/.env` にコピーし、`USER_UID` / `USER_GID` をホストの `id -u` / `id -g` に合わせる。

構成は [DIO0550/skill-sandbox](https://github.com/DIO0550/skill-sandbox) を流用し、DB を足したもの。

| コンテナ | 役割 |
|---|---|
| `app` | 開発用。JDK 21、Node.js 24（corepack 有効）、GitHub CLI、Claude Code、`psql`。権限（Linux capabilities）を持たない |
| `firewall` | `app` のネットワークを持ち、`proxy:3128` と `db:5432` 以外への通信を iptables で拒否する |
| `proxy` | Squid。許可リストのドメインだけを外へ中継し、すべての接続をログに出す |
| `db` | PostgreSQL 17。DB 名・ユーザー・パスワードはすべて `arcade` |

- ポート: 5173（Vite）、8080（Spring Boot）。Vite はホストから開けるよう設定済み（`vite.config.ts` の `server.host`）
- pnpm は corepack で入り、版は `workspace/package.json` の `packageManager` で固定している。依存を入れるときの決まりは [workspace/README.md](workspace/README.md)
- Spring Boot は環境変数 `SPRING_DATASOURCE_*` で `db` に繋がる（設定済み）。`psql` も引数なしで繋がる
- セッションのトランスクリプトはずっと残す。`~/.claude` は名前付きボリューム `claude-config` に置いているので devcontainer を作り直しても消えず、保管期間もプロジェクトの設定 `workspace/.claude/settings.json` で `cleanupPeriodDays: 9999`（既定は 30 日。`0` は無期限ではなく設定エラーになる）にしてある

### コンテナに渡すもの

エージェントに読ませたくないもの（ヒント）が見えないよう、`app` にはリポジトリ全体ではなく次だけをマウントする。並びはリポジトリと同じなので、`workspace` から `../fixtures` のような相対パスで参照できる。

| コンテナ内 | 中身 | 書き込み |
|---|---|---|
| `/arcade/workspace` | `workspace/`（作業場所。VS Code はここを開く） | 可 |
| `/arcade/requirements/games` `/arcade/requirements/common` | ゲーム要件・共通機能の要件 | 不可 |
| `/arcade/fixtures` | フィクスチャ | 可（書き換えさせない仕組みは自分で作る） |

- `hints/`・`.devcontainer/`・親リポジトリの `.git` は渡さない。ヒントはホスト側で読む
- コンテナの中で git を使うときは、`workspace/` で `git init` して独立したリポジトリにする（親リポジトリは `workspace/` の中身を追跡しない）

### 外向き通信の制限と監視

`app` から外へ出られるのは `proxy` 経由の HTTP(S) だけで、宛先は [`.devcontainer/proxy/allowed-domains.txt`](.devcontainer/proxy/allowed-domains.txt) のドメインに限られる（npm・Maven Central・Gradle・GitHub・Anthropic・VS Code Marketplace など）。

- `app` は外への経路がない内部ネットワークにいて、さらに `firewall` の iptables で `proxy` と `db` 以外への接続を拒否している。プロキシを通さない通信や、IP アドレス直指定での接続はできない
- HTTPS の中身は復号しない。接続先のドメインに加えて、TLS で名乗るサーバー名（SNI）も許可リストと照らすので、許可ドメインを名乗って別のサイトへ繋ぐこともできない
- `.devcontainer/` は `app` に渡していないので、エージェントが許可リストを広げることはできない

ホスト側の `.devcontainer` フォルダで次を実行する。

```bash
docker compose logs -f proxy        # 接続のログ（TCP_TUNNEL = 通した / TCP_DENIED = 拒否した）
docker compose exec proxy reload    # allowed-domains.txt の変更を反映する（再起動は不要）
```

困ったときは [troubleshooting.md](hints/troubleshooting.md)。
