# 🚀 Пошаговое руководство по запуску Cruoto Wallet ($CRU)

Это простое и понятное руководство на русском языке: как тестировать кошелёк прямо сейчас на компьютере (без единого аккаунта и ключа), а затем — когда вы будете готовы — выложить его бесплатно на GitHub Pages, подключить к Telegram через `@BotFather` и запустить токен `$CRU`.

---

## Шаг 1. Локальный запуск на вашем компьютере (работает сразу «из коробки»)

Проект уже настроен на бесплатные публичные безключевые RPC блокчейнов (TON, Ethereum, Base, Arbitrum) и публичные API курсов.

```bash
npm install
npm run dev
```

Откройте адрес `http://localhost:5173` в браузере.
Вы можете:
1. Сразу посмотреть живые курсы, графики (линии / свечи / OHLC), симулятор Paper Trading, 11 протоколов DeFi Earn и квесты (режим **Explore-First**).
2. Нажать на верхний баннер **«Create or Import Your Self-Custodial Wallet»**, принять 4 пункта юридического щита и создать настоящий некастодиальный кошелёк (12 или 24 слова + PIN + опциональный секретный Decoy PIN «двойного дна»).

---

## Шаг 2. Привязка вашего личного адреса для получения комиссий (`src/config/brand.ts`)

Все комиссии интерфейса (`0.50%` со свопов и `0.30%` с Multi-Sender) автоматически приходят напрямую на ваш личный кошелёк через смарт-контракты DEX.

1. Создайте свой основной кошелёк прямо внутри **Cruoto Wallet** и надёжно сохраните 12/24 слов и зашифрованный `.cruoto` файл.
2. Откройте **Настройки (⚙️)** → блок **Founder 1-Click Fee Config Helper**.
3. Нажмите кнопку **«Copy My Wallet Addresses as brand.ts Fee Config»**.
4. Откройте файл [`src/config/brand.ts`](src/config/brand.ts) и замените строки `FEE_RECIPIENT_TON` и `FEE_RECIPIENT_EVM` на скопированные адреса.

---

## Шаг 3. Бесплатный авто-деплой на GitHub Pages ($0/мес)

В проекте уже готов файл автоматической публикации [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

1. Создайте бесплатный репозиторий на [github.com](https://github.com) (например, `cruoto-wallet`).
2. Загрузите код из папки проекта:
   ```bash
   git init
   git add .
   git commit -m "Initial Cruoto Wallet release"
   git branch -M main
   git remote add origin https://github.com/<ВАШ_ЛОГИН>/cruoto-wallet.git
   git push -u origin main
   ```
3. В настройках репозитория на GitHub откройте **Settings → Pages → Source** и выберите **GitHub Actions**.
4. Через 1–2 минуты ваш кошелёк автоматически откроется по постоянной HTTPS-ссылке:
   `https://<ВАШ_ЛОГИН>.github.io/cruoto-wallet/`

---

## Шаг 4. Подключение Telegram Mini App через `@BotFather` (2 минуты)

1. Откройте в Telegram официального бота **@BotFather**.
2. Отправьте команду `/newbot`, придумайте имя (`Cruoto Wallet`) и username (например, `CruotoWalletBot`).
3. Отправьте `/newapp` → выберите вашего бота → укажите ссылку вашего GitHub Pages (`https://<ВАШ_ЛОГИН>.github.io/cruoto-wallet/`).
4. *(Опционально)* Если хотите, чтобы бот отвечал на `/start` красивой кнопкой:
   - Разверните файл [`bot/worker.ts`](bot/worker.ts) на бесплатном **Cloudflare Workers** (0 баз данных, 0 логов пользователей).
   - Добавьте переменные окружения `BOT_TOKEN` и `MINI_APP_URL` и установите webhook:
     `https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://<ВАШ-WORKER>.workers.dev`

---

## Шаг 5. Запуск токена `$CRU` и пула STON.fi с сожжённой ликвидностью

Все скрипты находятся в папке `contracts/`:
1. **`contracts/deploy-cru.ts`** — выпуск стандартного TON Jetton (`TEP-74`) на ровно `100,000,000 CRU` (80% в пул STON.fi, 20% в автономный контракт квестов).
2. **`contracts/setup-stonfi-pool-and-burn-lp.ts`** — добавление ликвидности в **STON.fi v2** и безвозвратное сжигание 100% LP-токенов на нулевой адрес `0:000...000` (даёт зелёный значок `LP Burned ✅` на DexScreener и GeckoTerminal).
3. **`contracts/revoke-admin.ts`** — безвозвратный отказ от прав администратора и минта (`Mint Revoked ✅`).
4. После выпуска впишите адрес контракта `$CRU` в `CRU_JETTON_MASTER` внутри `src/config/brand.ts` и сделайте `git push` — GitHub Pages обновит кошелёк автоматически!
