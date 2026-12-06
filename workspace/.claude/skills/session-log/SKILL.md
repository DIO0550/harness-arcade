---
name: session-log
description: Claude Code のセッションを振り返り、journal/ に 1 セッション 1 ファイルの記録を書く。「記録して」「セッションログ」「振り返りを残す」と頼まれたときに使う。
---

# セッションの記録

**事実はセッションから、判断は人に聞く。** トランスクリプトから取れる事実はスクリプトで集め、目的・評価・理由のような判断は必ずユーザーに聞く。推測で埋めない。

## 手順

コマンドはプロジェクトのルート（`workspace/`）で実行する。

### 1. 対象のセッションを選ぶ

```bash
node .claude/skills/session-log/scripts/session-facts.mjs --list
```

作業フォルダのセッションが新しい順に出る（`first_prompt` は最初の指示）。いま実行しているこのセッション自体も一覧に入るので、既定の候補は「このセッションを除いて最も新しいもの」とし、どれを記録するかユーザーに確認する。

### 2. 事実を集める

```bash
node .claude/skills/session-log/scripts/session-facts.mjs <session-id>
```

| 出力 | 記録のどこに使うか |
|---|---|
| `session_id` `started_at` `duration_min` | frontmatter |
| `prompts` | 「させたこと」（要約して書く） |
| `interrupts` `tool_calls` `failed_commands` `tests` | 「数字」 |
| `denied_operations` | 「手で介入したこと」の候補（権限の確認に答えた） |
| `edited_files` `compactions` | 「数字」の後ろに一言添える |

`skipped_lines` が 0 でなければ、読めなかった行があったことを記録の末尾に書く。

### 3. 判断が要ることをユーザーに聞く

一度に全部聞かず、次の順に聞く。事実から候補が出せるものは候補を示してから聞く。

1. このセッションの目的（`goal`）と、選んでいるゲーム（`game`）
2. 結果の評価（`result`: done / partial / gave_up）
3. やり直したこと（何を・なぜ・どう直したか）。`failed_commands` や `tests.failed` から候補を出す
4. 手で介入したこと（種類・何があったか・AI に足りなかったもの）。`interrupts` と `denied_operations` から候補を出す。介入の回数（`interventions`）はユーザーが決める
5. 見たヒント（`hints_used`）
6. ハーネス化の候補。介入とやり直しから提案し、採用するものをユーザーに選んでもらう
7. その時点のハーネスの状態（`harness`。タグ名など。なければ空でよい）

### 4. 記録を書く

[template.md](template.md) の形で、作業フォルダの `journal/YYYY-MM-DD-<game>-<内容>.md` に書く（例: `journal/2026-12-05-minesweeper-chain-open.md`）。同じ名前があれば末尾に `-2` などを付ける。

- トランスクリプトの生の内容をそのまま貼らない。指示もコマンドも要約して書く
- パスワード・トークン・`.env` の中身などの秘密情報は、事実の出力に含まれていても書かない
- 書き終えたらファイルのパスを伝え、コミットするかはユーザーに任せる
