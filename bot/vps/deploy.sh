#!/usr/bin/env bash
# Cruoto bot on your own VPS (Contabo, Ubuntu + Docker + the Caddy already running there).
# Run from the project folder:   bash bot/vps/deploy.sh
# Re-run after any bot change: it rebuilds, uploads and restarts; .env and the database are kept.
set -euo pipefail

HOST="${VPS_HOST:-185.174.254.50}"
KEY="${VPS_KEY:-$HOME/.ssh/id_ed25519_server}"
PUBLIC_HOST="${PUBLIC_HOST:-cruoto.${HOST//./-}.sslip.io}"
SSH=(ssh -i "$KEY" -o ConnectTimeout=15 "root@$HOST")

cd "$(dirname "$0")/.."
echo "Сборка сервера..."
mkdir -p node/dist
../node_modules/.bin/esbuild node/server.ts --bundle --platform=node --format=esm --target=node22 \
  --outfile=node/dist/server.mjs --log-level=warning

echo "Загрузка на $HOST..."
"${SSH[@]}" 'mkdir -p /opt/cruoto-bot && chmod 700 /opt/cruoto-bot'
scp -i "$KEY" -q node/dist/server.mjs schema.sql vps/docker-compose.yml vps/remote-setup.sh vps/avatar.jpg vps/guide.pdf vps/backup.sh "root@$HOST:/opt/cruoto-bot/"

"${SSH[@]}" -t "bash /opt/cruoto-bot/remote-setup.sh '$PUBLIC_HOST' '${ADMIN_ID:-}'"

if [ -t 0 ] && command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  read -r -p "Записать адрес сервера в GitHub (переменная VITE_REWARDS_API)? [y/N] " ANS
  if [ "${ANS:-n}" = "y" ] || [ "${ANS:-n}" = "Y" ]; then
    gh variable set VITE_REWARDS_API --body "https://$PUBLIC_HOST" --repo egor-drozdov/cruoto-wallet
  fi
fi
printf '\n\033[1mГотово. Напишите боту /start в Telegram.\033[0m\n'
