#!/bin/bash
# Двойной клик — запускает сайт ALA-TOO и открывает его в браузере
cd "$(dirname "$0")"
clear
echo "  ALA-TOO · запуск…"
if ! command -v node >/dev/null 2>&1; then
  for p in /opt/homebrew/bin /usr/local/bin; do [ -x "$p/node" ] && export PATH="$p:$PATH"; done
fi
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "  Нужен Node.js (бесплатно). Сейчас откроется сайт nodejs.org —"
  echo "  скачайте версию LTS, установите и снова дважды кликните start.command"
  open "https://nodejs.org/"
  read -n 1 -s -r -p "  Нажмите любую клавишу, чтобы закрыть…"
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "  Первый запуск: устанавливаю зависимости…"
  npm install --no-audit --no-fund || { read -n 1 -s -r -p "Ошибка установки. Нажмите клавишу…"; exit 1; }
fi
[ -f .env ] || cp .env.example .env
OPEN_BROWSER=1 node server.js
