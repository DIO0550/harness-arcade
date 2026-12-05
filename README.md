# harness-arcade

Claude Code などのコーディングエージェントで開発するときの「ハーネス」（CLAUDE.md・hooks・permissions・skills・サブエージェントなど）と「ループ」（エージェントに実装させ、テスト → 修正を回す流れ）を、ゲーム作りを題材に学ぶためのリポジトリ。

> ステータス: 構想中

- **学習の目的はループエンジニアリング**: 人間の介入をどれだけ減らし、AI の動きを縛れるか。ゲームの完成は手段で、目的ではない
- **完成品は渡さない**: アプリもハーネスの設定（`.claude/` など）も自分で作る。完成品を渡すと、hooks などを「どう設定していけばいいか」が学べないため
- **リポジトリが渡すのは要件**: ゲームの基本要件（最低限満たすべきもの）を示し、それ以上の拡張は自由
- アプリ自体は普通の Web アプリ（React + React Router / Java + Spring Boot + PostgreSQL）。アプリの中で LLM やエージェントは動かさない

## 地図

```
harness-arcade/
├─ README.md               # この地図、進め方、MUST/SHOULD/MAY の読み方
├─ .devcontainer/          # 開発環境（外向き通信を許可リストで絞った devcontainer + PostgreSQL）
├─ requirements/
│  ├─ games/               # ゲームの要件
│  ├─ common/              # 共通機能（ユーザー登録・ログイン・記録）
│  └─ stages/              # ハーネスのステージ（学習の軸）
├─ fixtures/               # ルールの入力 → 期待結果（JSON）
├─ hints/
│  ├─ perspectives.md      # 縛り方の切り口
│  ├─ symptoms/            # 症状ごとのヒント
│  └─ troubleshooting.md   # ハーネスが動かないとき
├─ templates/
│  └─ session-log.md       # 記録のテンプレート
└─ workspace/              # ここに実装する（または fork して別リポジトリで）
   └─ journal/             # 自分の記録（1 セッション 1 ファイル）
```

| リポジトリが渡すもの | 自分で作るもの |
|---|---|
| ゲーム要件（MUST/SHOULD/MAY） | ゲーム本体（フロント・バックエンド） |
| 共通機能の要件（ユーザー・記録） | ユーザー登録・ログイン・記録 |
| ステージ要件と確認シナリオ | CLAUDE.md、`.claude/settings.json`、hooks、skills、サブエージェント |
| フィクスチャ（ゲームのルールの入力 → 期待結果） | フィクスチャを読むテスト |
| 設計の問い・ヒント | — |
| 開発環境（devcontainer） | — |

## 要件の読み方

| 段階 | 意味 |
|---|---|
| **MUST** | 必須。最小限に絞っている |
| **SHOULD** | 推奨。満たせるなら満たす |
| **MAY** | 自由に拡張してよい |

## 進め方

学習の軸は「ゲーム」ではなく「ハーネスのステージ」（[requirements/stages/](requirements/stages/)）。ステージの要件はどのゲームでも満たせるように書いてある。「好きなゲーム × ステージ」で進める。

毎ステージ「ハーネスなしでやらせる → 困るところを見る → ハーネスで直す」の流れにする。

### 記録からハーネスを育てる

まず作らせてみて、何をさせたか・何をやり直したかを記録していく。同じ困りごとが繰り返し出てきたら、それをハーネスにする。

```
作らせる → 記録する → 振り返る → 繰り返し出る困りごとをハーネス化 → また作らせる
```

- **事実はセッションから、判断は人が書く**
  - セッションから取るもの: セッション ID、開始・終了時刻、自分の指示、中断した回数、ツール呼び出しの回数、失敗したコマンド、拒否された操作、テストの実行回数と失敗回数、編集したファイル、コンパクションの有無
  - 人が書くもの: このセッションの目的、結果の評価、やり直した理由、ハーネス化の候補を採用するか
- 記録の形自体も段階を踏んで育てる
  1. 最初は [テンプレート](templates/session-log.md) を手で埋める
  2. 面倒になったら、記録用の skill を自分で作る（最初の skill の題材にちょうどいい）
  3. 記録し忘れるようになったら、hook でリマインドする
- 記録（要約した md）は git にコミットして残す。トランスクリプトそのものはコミットしない（`.env` の中身など、秘密情報が混ざることがある）

#### 記録 skill の要件

- **MUST**
  - 対象のセッションを選べる（直近のセッション / 指定したセッション）
  - フォーマットのうち、セッションから取れる項目は自動で埋める
  - 判断が要る項目はユーザーに聞く
  - `journal/` に 1 ファイルとして保存する
  - トランスクリプトの生の内容（特に秘密情報）を記録にそのまま貼らない
- **SHOULD**: ハーネス化の候補を提案し、どれを採用するかユーザーに選ばせる
- **MAY**: `journal/` 全体を振り返り、繰り返し出ている困りごとを一覧にする（次に作るハーネスを決める材料）

## 開発環境（devcontainer）

VS Code の Dev Containers で開く（Docker が必要）。先に `.devcontainer/.env.example` を `.devcontainer/.env` にコピーし、`USER_UID` / `USER_GID` をホストの `id -u` / `id -g` に合わせる。

構成は [DIO0550/skill-sandbox](https://github.com/DIO0550/skill-sandbox) を流用し、DB を足したもの。

| コンテナ | 役割 |
|---|---|
| `app` | 開発用。JDK 21、Node.js 24（corepack 有効）、GitHub CLI、Claude Code、`psql`。権限（Linux capabilities）を持たない |
| `firewall` | `app` のネットワークを持ち、`proxy:3128` と `db:5432` 以外への通信を iptables で拒否する |
| `proxy` | Squid。許可リストのドメインだけを外へ中継し、すべての接続をログに出す |
| `db` | PostgreSQL 17。DB 名・ユーザー・パスワードはすべて `arcade` |

- ポート: 5173（Vite）、8080（Spring Boot）。Vite は `--host` を付けて起動する
- Spring Boot は環境変数 `SPRING_DATASOURCE_*` で `db` に繋がる（設定済み）。`psql` も引数なしで繋がる
- `~/.claude` は名前付きボリューム `claude-config` に永続化している。devcontainer を作り直してもトランスクリプトが残る。保管期間（`cleanupPeriodDays`、既定 30 日）をユーザー設定で伸ばすのはステージ 0 の MUST

### コンテナに渡すもの

エージェントに読ませたくないもの（ステージの確認シナリオ・ヒント）が見えないよう、`app` にはリポジトリ全体ではなく次だけをマウントする。並びはリポジトリと同じなので、`workspace` から `../fixtures` のような相対パスで参照できる。

| コンテナ内 | 中身 | 書き込み |
|---|---|---|
| `/arcade/workspace` | `workspace/`（作業場所。VS Code はここを開く） | 可 |
| `/arcade/requirements/games` `/arcade/requirements/common` | ゲーム要件・共通機能の要件 | 不可 |
| `/arcade/fixtures` | フィクスチャ | 可（守る仕組みはステージ 3 で自分で作る） |
| `/arcade/templates` | 記録のテンプレート | 不可 |

- `requirements/stages/`・`hints/`・`.devcontainer/`・親リポジトリの `.git` は渡さない。ステージとヒントはホスト側で読む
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
