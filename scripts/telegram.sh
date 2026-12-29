#!/usr/bin/env bash
# Sends one message. Without a bot configured it only prints it: GitHub still emails failed runs.
set -euo pipefail
echo "$1"
if [ -z "${TELEGRAM_BOT_TOKEN:-}" ] || [ -z "${TELEGRAM_CHAT_ID:-}" ]; then exit 0; fi
# The token goes through stdin, so it never shows up in the process list.
curl -fsS --max-time 20 --retry 3 -o /dev/null --data-urlencode "chat_id=$TELEGRAM_CHAT_ID" --data-urlencode "text=$1" --config - \
	<<< "url = \"https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/sendMessage\""
