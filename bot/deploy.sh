#!/usr/bin/env bash
# Cruoto bot + rewards server: one-command launch on Cloudflare (free plan is enough).
# Run from the project folder:   bash bot/deploy.sh
# Safe to run again: existing database, settings and secrets are reused; it only redeploys and re-links the bot.
#
# What you type yourself: the Cloudflare login (opens the browser), the bot token from @BotFather,
# your Telegram ID and the bot's username. Two other secrets are generated here and kept in bot/.secrets.local.
set -euo pipefail

cd "$(dirname "$0")"
WR="npx --yes wrangler@4"
DB_NAME="cruoto-rewards"
SECRETS_FILE=".secrets.local"

say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

say "1/7  Вход в Cloudflare"
if ! $WR whoami 2>/dev/null | grep -qi "associated with the email\|account id"; then
  echo "Сейчас откроется браузер: войдите в Cloudflare и нажмите Allow."
  $WR login
fi

say "2/7  База данных"
if [ ! -f wrangler.toml ]; then
  DB_ID="$($WR d1 create "$DB_NAME" 2>&1 | grep -oE '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' | head -1 || true)"
  if [ -z "$DB_ID" ]; then
    # Already created earlier: look it up.
    DB_ID="$($WR d1 list --json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const x=JSON.parse(s).find(d=>d.name==='$DB_NAME');console.log(x?x.uuid:'')})")"
  fi
  [ -n "$DB_ID" ] || { echo "Не удалось создать базу. Пришлите мне вывод выше."; exit 1; }

  read -r -p "Имя бота без @ (например CruotoWalletBot): " BOT_USERNAME
  read -r -p "Ваш Telegram ID, цифры (узнать у @userinfobot): " ADMIN_ID
  [[ "$ADMIN_ID" =~ ^[0-9]+$ ]] || { echo "Telegram ID должен состоять из цифр."; exit 1; }

  sed -e "s/PASTE_DATABASE_ID_HERE/$DB_ID/" \
      -e "s/^BOT_USERNAME = \"\"/BOT_USERNAME = \"${BOT_USERNAME#@}\"/" \
      -e "s/^ADMIN_IDS = \"\"/ADMIN_IDS = \"$ADMIN_ID\"/" \
      wrangler.toml.example > wrangler.toml
  echo "Настройки записаны в bot/wrangler.toml"
else
  echo "bot/wrangler.toml уже есть, использую его."
fi

say "3/7  Таблицы"
$WR d1 execute "$DB_NAME" --remote --file=./schema.sql --yes >/dev/null
echo "Готово (повторный запуск ничего не стирает)."

say "4/7  Публикация сервера"
DEPLOY_OUT="$($WR deploy 2>&1)" || { echo "$DEPLOY_OUT"; exit 1; }
URL="$(printf '%s' "$DEPLOY_OUT" | grep -oE 'https://[A-Za-z0-9.-]+\.workers\.dev' | head -1)"
[ -n "$URL" ] || { echo "$DEPLOY_OUT"; echo "Не нашёл адрес сервера в выводе."; exit 1; }
echo "Сервер: $URL"

say "5/7  Секреты"
umask 077
if [ ! -f "$SECRETS_FILE" ]; then
  {
    echo "# Cruoto bot secrets. Keep a copy in your password manager. PHONE_SALT must never change after launch."
    echo "WEBHOOK_SECRET=$(openssl rand -hex 24)"
    echo "PHONE_SALT=$(openssl rand -hex 32)"
  } > "$SECRETS_FILE"
  NEW_SECRETS=1
else
  NEW_SECRETS=0
fi
# shellcheck disable=SC1090
source <(grep -E '^(WEBHOOK_SECRET|PHONE_SALT)=' "$SECRETS_FILE")
EXISTING="$($WR secret list 2>/dev/null || true)"
if [ "$NEW_SECRETS" = 1 ] || ! printf '%s' "$EXISTING" | grep -q WEBHOOK_SECRET; then
  printf '%s' "$WEBHOOK_SECRET" | $WR secret put WEBHOOK_SECRET >/dev/null
fi
if [ "$NEW_SECRETS" = 1 ] || ! printf '%s' "$EXISTING" | grep -q PHONE_SALT; then
  printf '%s' "$PHONE_SALT" | $WR secret put PHONE_SALT >/dev/null
fi
if ! printf '%s' "$EXISTING" | grep -q BOT_TOKEN; then
  echo "Вставьте токен бота от @BotFather (символы не будут видны) и нажмите Enter:"
  $WR secret put BOT_TOKEN
fi
echo "Секреты на месте. Копия WEBHOOK_SECRET и PHONE_SALT: bot/$SECRETS_FILE"

say "6/7  Подключение бота к серверу"
sleep 3
SETUP="$(curl -sS -X POST "$URL/setup" -H "X-Setup-Key: $WEBHOOK_SECRET")"
if printf '%s' "$SETUP" | grep -q '"ok":false'; then
  echo "$SETUP"
  echo "Telegram отказал. Чаще всего это неверный токен: запустите  npx wrangler secret put BOT_TOKEN  в папке bot и затем этот скрипт снова."
  exit 1
fi
echo "Webhook, команды и кнопка меню установлены."

say "7/7  Адрес сервера для приложения"
echo "VITE_REWARDS_API=$URL"
if command -v gh >/dev/null 2>&1; then
  read -r -p "Записать этот адрес в настройки GitHub (переменная VITE_REWARDS_API)? [y/N] " ANS
  if [ "${ANS:-n}" = "y" ] || [ "${ANS:-n}" = "Y" ]; then
    gh variable set VITE_REWARDS_API --body "$URL" --repo egor-drozdov/cruoto-wallet
    echo "Записано. Приложение возьмёт адрес при следующей публикации main."
  fi
else
  echo "GitHub CLI не найден. Добавьте вручную: GitHub → Settings → Secrets and variables → Actions → Variables → VITE_REWARDS_API = $URL"
fi

say "Готово. Напишите боту /start в Telegram."
