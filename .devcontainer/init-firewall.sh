#!/bin/bash
# =============================================================================
# init-firewall.sh
#
# コンテナからの外向き通信（egress）を許可リスト方式で制限するファイアウォール。
# DNS / localhost / 確立済みコネクション / コンテナが属するネットワーク（db など）を
# 許可したうえで、ALLOWED_DOMAINS と GitHub 以外への通信をすべて拒否する。
#
# entrypoint.sh から root で実行される。許可先を足すときは ALLOWED_DOMAINS に追記し、
# コンテナを再起動する（名前解決は起動時の 1 回だけなので、CDN の IP が変わると
# 途中で届かなくなることがある。そのときも再起動で解決し直す）。
#
# design-composer の init-firewall.sh を元に、次を変えている。
# - Docker の内部 DNS（127.0.0.11）の NAT ルールを残す。消すと compose のサービス名
#   （db）が引けなくなる
# - ホスト側の /24 を推測せず、コンテナのインターフェースが属するサブネットを許可する
# - 許可外の通信は DROP ではなく REJECT にして、待たずにすぐ失敗させる
# =============================================================================
set -euo pipefail
IFS=$'\n\t'

ALLOWED_DOMAINS=(
  # --- npm（React / Vite）---
  "registry.npmjs.org"
  # --- Java: Maven Central / Gradle / Spring Initializr ---
  "repo.maven.apache.org"
  "repo1.maven.org"
  "plugins.gradle.org"
  "plugins-artifacts.gradle.org"
  "services.gradle.org"
  "downloads.gradle.org"
  "start.spring.io"
  # --- GitHub（raw / objects などは meta の範囲外なので個別に許可）---
  "raw.githubusercontent.com"
  "objects.githubusercontent.com"
  "release-assets.githubusercontent.com"
  "codeload.github.com"
  # --- Claude Code ---
  "api.anthropic.com"
  "statsig.anthropic.com"
  "statsig.com"
  "sentry.io"
  "claude.ai"
  "console.anthropic.com"
  "platform.claude.com"
  # --- VS Code（拡張機能の取得）---
  "marketplace.visualstudio.com"
  "vscode.blob.core.windows.net"
  "update.code.visualstudio.com"
)

# --- Docker の内部 DNS のルールを、消す前に退避する ---
DOCKER_DNS_RULES=$(iptables-save -t nat | grep "127\.0\.0\.11" || true)

echo "==> Flushing existing firewall rules..."
iptables -F
iptables -X
iptables -t nat -F
iptables -t nat -X
iptables -t mangle -F
iptables -t mangle -X
ipset destroy allowed-domains 2>/dev/null || true

if [ -n "$DOCKER_DNS_RULES" ]; then
  echo "==> Restoring Docker internal DNS rules..."
  iptables -t nat -N DOCKER_OUTPUT 2>/dev/null || true
  iptables -t nat -N DOCKER_POSTROUTING 2>/dev/null || true
  echo "$DOCKER_DNS_RULES" | xargs -L 1 iptables -t nat
fi

# --- 最初に DNS / localhost を許可（以降のルールで名前解決できるように）---
echo "==> Allowing DNS and localhost..."
iptables -A OUTPUT -p udp --dport 53 -j ACCEPT
iptables -A INPUT  -p udp --sport 53 -j ACCEPT
iptables -A OUTPUT -p tcp --dport 53 -j ACCEPT
iptables -A INPUT  -p tcp --sport 53 -m state --state ESTABLISHED -j ACCEPT
iptables -A INPUT  -i lo -j ACCEPT
iptables -A OUTPUT -o lo -j ACCEPT

ipset create allowed-domains hash:net

# --- GitHub の公開 IP レンジ（github.com / api.github.com / git）を許可 ---
echo "==> Fetching GitHub IP ranges..."
gh_ranges=$(curl -s --max-time 20 https://api.github.com/meta || true)
if [ -n "$gh_ranges" ] && echo "$gh_ranges" | jq -e '.web and .api and .git' >/dev/null 2>&1; then
  while read -r cidr; do
    [ -z "$cidr" ] && continue
    ipset add allowed-domains "$cidr" 2>/dev/null || true
  done < <(echo "$gh_ranges" | jq -r '(.web + .api + .git)[] | select(contains(":") | not)' | aggregate -q)
  echo "    + GitHub ranges added"
else
  echo "    ! Failed to fetch GitHub meta; skipping GitHub ranges."
fi

# --- 許可ドメインを名前解決して ipset に登録 ---
echo "==> Resolving allowed domains..."
for domain in "${ALLOWED_DOMAINS[@]}"; do
  ips=$(dig +short "$domain" A | grep -E '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' || true)
  if [ -z "$ips" ]; then
    echo "    ! Could not resolve $domain (skipping)"
    continue
  fi
  while read -r ip; do
    [ -z "$ip" ] && continue
    ipset add allowed-domains "$ip" 2>/dev/null || true
  done <<< "$ips"
  echo "    + $domain"
done

# --- コンテナが属するネットワーク（compose の db、ホストのゲートウェイ）を許可 ---
while read -r subnet; do
  [ -z "$subnet" ] && continue
  echo "==> Allowing local network $subnet"
  iptables -A INPUT  -s "$subnet" -j ACCEPT
  iptables -A OUTPUT -d "$subnet" -j ACCEPT
done < <(ip -4 route show scope link | awk '{print $1}')

# --- 既定は拒否 ---
echo "==> Setting default policies to DROP..."
iptables -P INPUT DROP
iptables -P FORWARD DROP
iptables -P OUTPUT DROP

iptables -A INPUT  -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A OUTPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A OUTPUT -m set --match-set allowed-domains dst -j ACCEPT
iptables -A OUTPUT -j REJECT --reject-with icmp-admin-prohibited

# --- 動作確認 ---
echo "==> Verifying firewall rules..."
if curl -s --max-time 5 https://example.com >/dev/null 2>&1; then
  echo "    ! ERROR: 許可していない example.com へ到達できました。ファイアウォールが機能していません。"
  exit 1
else
  echo "    OK: 許可外ドメイン (example.com) への通信はブロックされています。"
fi

if curl -s --max-time 20 https://api.github.com/zen >/dev/null 2>&1; then
  echo "    OK: 許可済みドメイン (api.github.com) への通信は成功しました。"
else
  echo "    ! WARNING: api.github.com へ到達できませんでした。許可リストを確認してください。"
fi

echo "==> Firewall configured."
