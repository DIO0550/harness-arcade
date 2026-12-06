# hints

ループエンジニアリング（人間の介入を減らし、AI の動きを縛る）のためのヒント。**ゲームの実装のヒントは置かない。** 正解も書かない。

- [symptoms.md](symptoms.md): 介入が起きた症状ごとの問いかけと、使えそうな切り口の一覧。記録の「手で介入したこと」から引く
- [perspectives.md](perspectives.md): 縛り方の切り口
- [layers.md](layers.md): 着目点の段（どの段で直すか）
- [troubleshooting.md](troubleshooting.md): ハーネスや開発環境が動かないとき

見たヒントは記録の `hints_used` に残す。エージェントにヒントを読ませるかどうかは学習者が決める（devcontainer では `hints/` をコンテナに渡していない）。
