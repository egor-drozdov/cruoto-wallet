#!/usr/bin/env bash
# Runs ON the VPS (called by bot/vps/deploy.sh). Safe to run again: keeps .env, data and the Caddy block.
set -euo pipefail
cd /opt/cruoto-bot

PUBLIC_HOST="${1:?public host}"
CADDY_CONTAINER="supabase-caddy"
CADDYFILE="/opt/supabase/volumes/proxy/caddy/Caddyfile"
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

say "1/5  Настройки и секреты"
umask 077
if [ ! -f .env ] || ! grep -q '^BOT_TOKEN=.' .env; then
  ADMIN_ID="${2:-}"   # optional; can be added to .env later (ADMIN_IDS=...)
  [[ -z "$ADMIN_ID" || "$ADMIN_ID" =~ ^[0-9]+$ ]] || { echo "ID должен состоять из цифр."; exit 1; }
  echo
  echo ">>> Вставьте токен бота от @BotFather (символы не видны) и нажмите Enter:"
  read -r -s BOT_TOKEN; echo
  [[ "$BOT_TOKEN" =~ ^[0-9]+:[A-Za-z0-9_-]{30,}$ ]] || { echo "Это не похоже на токен бота."; exit 1; }
  {
    echo "# Cruoto bot settings. PHONE_SALT must never change after launch: keep a copy in your password manager."
    echo "BOT_TOKEN=$BOT_TOKEN"
    echo "WEBHOOK_SECRET=$(openssl rand -hex 24)"
    echo "PHONE_SALT=$(openssl rand -hex 32)"
    echo "MINI_APP_URL=https://egor-drozdov.github.io/cruoto-wallet/"
    echo "ALLOWED_ORIGIN=https://egor-drozdov.github.io"
    echo "BOT_USERNAME=cruotwalletbot"
    echo "ADMIN_IDS=$ADMIN_ID"
    echo "REQUIRED_CHANNELS="
    echo "DISTRIBUTION_STARTED=false"
    echo "PUBLIC_HOST=$PUBLIC_HOST"
  } > .env
  unset BOT_TOKEN
  echo "Записано в /opt/cruoto-bot/.env (доступ только root)."
else
  echo "/opt/cruoto-bot/.env уже есть, использую его."
fi
chmod 600 .env
mkdir -p data && chown 1000:1000 data && chmod 700 data
umask 022

say "2/5  Запуск контейнера"
docker compose up -d --force-recreate
for i in $(seq 1 20); do
  docker exec cruoto-bot wget -qO- http://127.0.0.1:8787/healthz >/dev/null 2>&1 && break
  sleep 1
  [ "$i" = 20 ] && { docker logs --tail 30 cruoto-bot; echo "Сервер не запустился."; exit 1; }
done
echo "Контейнер cruoto-bot работает."

say "3/5  HTTPS через ваш Caddy"
if grep -q "^$PUBLIC_HOST " "$CADDYFILE"; then
  echo "Адрес $PUBLIC_HOST уже есть в Caddyfile."
else
  BACKUP="$CADDYFILE.bak-$(date +%Y%m%d%H%M%S)-before-cruoto"
  cp "$CADDYFILE" "$BACKUP"
  printf '\n# Cruoto Wallet bot (stack in /opt/cruoto-bot)\n%s {\n    request_body {\n        max_size 64KB\n    }\n    reverse_proxy cruoto-bot:8787\n    header -server\n}\n' "$PUBLIC_HOST" >> "$CADDYFILE"
  # Same start-up step as the container itself: the dashboard password is bcrypt-hashed before Caddy reads the file.
  if ! docker exec "$CADDY_CONTAINER" sh -c 'PROXY_AUTH_PASSWORD=$(caddy hash-password --plaintext "$PROXY_AUTH_PASSWORD") && caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 && caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile'; then
    cp "$BACKUP" "$CADDYFILE"
    echo "Caddy не принял настройку, вернул прежний Caddyfile. Ничего из других сайтов не менялось."
    exit 1
  fi
  echo "Добавлено (копия прежнего файла: $BACKUP)."
fi
for i in $(seq 1 60); do
  curl -fsS "https://$PUBLIC_HOST/healthz" >/dev/null 2>&1 && break
  sleep 2
  [ "$i" = 60 ] && { echo "HTTPS ещё не готов (сертификат). Запустите скрипт ещё раз через пару минут."; exit 1; }
done
echo "https://$PUBLIC_HOST отвечает."

say "4/5  Подключение бота (webhook, команды, описания, кнопка меню)"
WEBHOOK_SECRET="$(grep '^WEBHOOK_SECRET=' .env | cut -d= -f2-)"
SETUP="$(curl -sS -X POST "https://$PUBLIC_HOST/setup" -H "X-Setup-Key: $WEBHOOK_SECRET")"
if printf '%s' "$SETUP" | grep -q '"ok":false'; then
  printf '%s\n' "$SETUP" | head -c 2000; echo
  echo "Telegram отказал. Чаще всего это неверный токен: удалите строку BOT_TOKEN из /opt/cruoto-bot/.env и запустите снова."
  exit 1
fi
echo "Готово."

# Daily database copy at 03:15, 14 days kept
install -m 700 /opt/cruoto-bot/backup.sh /usr/local/sbin/cruoto-bot-backup
printf '15 3 * * * root /usr/local/sbin/cruoto-bot-backup >/dev/null 2>&1\n' > /etc/cron.d/cruoto-bot-backup
chmod 644 /etc/cron.d/cruoto-bot-backup

say "5/5  Итог"
echo "VITE_REWARDS_API=https://$PUBLIC_HOST"
echo "Сохраните PHONE_SALT из /opt/cruoto-bot/.env в менеджер паролей."
