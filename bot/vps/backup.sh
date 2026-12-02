#!/bin/sh
# Daily copy of the bot database (run by /etc/cron.d/cruoto-bot-backup). Keeps 14 days in /opt/backups/cruoto-bot.
# The copy is consistent even while the bot is running (SQLite VACUUM INTO).
set -eu
DEST=/opt/backups/cruoto-bot
TMP=/opt/cruoto-bot/data/backup-tmp.sqlite
mkdir -p "$DEST" && chmod 700 "$DEST"
rm -f "$TMP"
docker exec cruoto-bot node -e "const {DatabaseSync}=require('node:sqlite');new DatabaseSync('/data/cruoto.sqlite').exec(\"VACUUM INTO '/data/backup-tmp.sqlite'\")" 2>/dev/null
mv "$TMP" "$DEST/cruoto-$(date +%Y%m%d-%H%M%S).sqlite"
chmod 600 "$DEST"/cruoto-*.sqlite
find "$DEST" -name 'cruoto-*.sqlite' -mtime +14 -delete
