FROM ubuntu:24.04

ARG USERNAME=vscode
ARG NODE_VERSION=24
ARG JAVA_VERSION=21
# Claude Code のバージョン。更新はコンテナの作り直しで行う（実行時の自動更新は切っている）
ARG CLAUDE_CODE_VERSION=latest

ENV DEBIAN_FRONTEND=noninteractive
ENV LANG=C.UTF-8

# `curl ... | bash` の curl が失敗したらビルドを止める。
# pipefail がないと失敗が握りつぶされ、Ubuntu 標準の古い nodejs（npm なし）が黙って入る
SHELL ["/bin/bash", "-o", "pipefail", "-c"]

# iptables / ipset / dnsutils / aggregate / iproute2 は init-firewall.sh が使う
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        git \
        gnupg \
        jq \
        less \
        tmux \
        unzip \
        vim-tiny \
        zip \
        iptables \
        ipset \
        iproute2 \
        dnsutils \
        aggregate \
        postgresql-client \
        openjdk-${JAVA_VERSION}-jdk-headless \
    && curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

# GitHub CLI（公式 apt リポジトリ）
RUN curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
        -o /usr/share/keyrings/githubcli-archive-keyring.gpg \
    && echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
        > /etc/apt/sources.list.d/github-cli.list \
    && apt-get update \
    && apt-get install -y --no-install-recommends gh \
    && rm -rf /var/lib/apt/lists/*

RUN npm install -g "@anthropic-ai/claude-code@${CLAUDE_CODE_VERSION}" \
    && corepack enable

# ubuntu:24.04 には uid 1000 の ubuntu ユーザーがいるので、消してから同じ uid で作る
# （ホストのファイル所有者と uid を揃えるため）
RUN userdel -r ubuntu 2>/dev/null || true \
    && useradd -m -s /bin/bash -u 1000 "$USERNAME"

# ~/.claude は名前付きボリュームで永続化する（docker-compose.yml）。
# 空のボリュームは最初のマウント時にイメージ側のディレクトリの所有者を引き継ぐので、
# ここで vscode の持ち物として作っておく。
ENV CLAUDE_CONFIG_DIR=/home/${USERNAME}/.claude
RUN mkdir -p "/home/${USERNAME}/.claude" \
    && chown -R "${USERNAME}:${USERNAME}" "/home/${USERNAME}/.claude"

# 開発ユーザー（vscode）には sudo を与えない。
# 特権が要る初期化（ファイアウォール）はコンテナ起動時に root の entrypoint.sh で済ませる。
# そのため最終 USER は root のままにし、開発セッションは devcontainer.json の remoteUser で vscode になる。
WORKDIR /workspace
