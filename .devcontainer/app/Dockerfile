# 開発用コンテナ（React / Spring Boot / Claude Code）。
# 外への通信は proxy 経由でしかできない（compose.yaml）。ビルド時の取得はホストのネットワークで行う。
FROM ubuntu:24.04

ARG USERNAME=vscode
ARG USER_UID=1000
ARG USER_GID=1000
ARG NODE_VERSION=24
ARG JAVA_VERSION=21

ENV DEBIAN_FRONTEND=noninteractive
ENV LANG=C.UTF-8

# `curl ... | bash` の curl が失敗したらビルドを止める。
# pipefail がないと失敗が握りつぶされ、Ubuntu 標準の古い nodejs（npm なし）が黙って入る
SHELL ["/bin/bash", "-o", "pipefail", "-c"]

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        git \
        gnupg \
        jq \
        less \
        procps \
        ripgrep \
        tmux \
        unzip \
        vim-tiny \
        zip \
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

RUN corepack enable

# Claude Code はネイティブインストーラーで入れる（npm 版は使わない）。
# root で HOME=/opt/claude に入れて /usr/local/bin にリンクし、開発ユーザーからは書き換えられないようにする。
# 更新はイメージの作り直しで行う（DISABLE_AUTOUPDATER）
RUN export HOME=/opt/claude \
    && mkdir -p "$HOME" \
    && curl -fsSL https://claude.ai/install.sh | bash \
    && ln -sfn "$(readlink -f "$HOME/.local/bin/claude")" /usr/local/bin/claude \
    && rm -rf "$HOME/.claude" "$HOME"/.claude.json* \
    && chown -R root:root "$HOME" \
    && chmod -R go-w,a+rX "$HOME" \
    && claude --version

# セッションのトランスクリプトを消さない（既定は 30 日で自動削除）。
# managed settings はユーザー設定・プロジェクト設定より優先され、root 所有なのでコンテナの中から変えられない
COPY managed-settings.json /etc/claude-code/managed-settings.json

# ubuntu:24.04 の uid 1000 の ubuntu ユーザーを、ホストに合わせた uid / gid の開発ユーザーに作り直す
RUN if [ "${USER_UID}" = "0" ]; then echo "USER_UID must not be 0: the dev user has to be non-root" >&2; exit 1; fi \
    && userdel -r ubuntu 2>/dev/null || true \
    && groupadd -o -g "${USER_GID}" "${USERNAME}" \
    && useradd -o -m -s /bin/bash -u "${USER_UID}" -g "${USER_GID}" "${USERNAME}" \
    && mkdir -p /arcade/workspace \
    && chown "${USER_UID}:${USER_GID}" /arcade/workspace

USER ${USERNAME}

# Gradle と Maven は HTTPS_PROXY 環境変数を読まないので、プロキシを設定ファイルで渡す
# ~/.claude/skills はマウント先より先に開発ユーザーの持ち物として作っておく（Docker に root で作らせない）
RUN mkdir -p ~/.gradle ~/.m2 ~/.claude/skills/session-log \
    && printf '%s\n' \
        'systemProp.http.proxyHost=proxy' 'systemProp.http.proxyPort=3128' \
        'systemProp.https.proxyHost=proxy' 'systemProp.https.proxyPort=3128' \
        'systemProp.http.nonProxyHosts=localhost|127.0.0.1|db' \
        > ~/.gradle/gradle.properties \
    && printf '%s\n' \
        '<settings><proxies>' \
        '  <proxy><id>http</id><active>true</active><protocol>http</protocol><host>proxy</host><port>3128</port><nonProxyHosts>localhost|127.0.0.1|db</nonProxyHosts></proxy>' \
        '  <proxy><id>https</id><active>true</active><protocol>https</protocol><host>proxy</host><port>3128</port><nonProxyHosts>localhost|127.0.0.1|db</nonProxyHosts></proxy>' \
        '</proxies></settings>' \
        > ~/.m2/settings.xml

ENV HOME=/home/${USERNAME} \
    CLAUDE_CONFIG_DIR=/home/${USERNAME}/.claude \
    DISABLE_AUTOUPDATER=1 \
    SHELL=/bin/bash

WORKDIR /arcade/workspace
CMD ["sleep", "infinity"]
