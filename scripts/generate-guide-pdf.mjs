import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, '..', 'docs', 'CRUOTO_WALLET_USER_GUIDE_RU.pdf');
const doc = new PDFDocument({ size: 'A4', margin: 48, bufferPages: true });
doc.pipe(fs.createWriteStream(outPath));

// Use macOS Arial (full Cyrillic support)
const regularFont = '/System/Library/Fonts/Supplemental/Arial.ttf';
const boldFont = '/System/Library/Fonts/Supplemental/Arial Bold.ttf';

if (fs.existsSync(regularFont)) doc.registerFont('RU', regularFont);
if (fs.existsSync(boldFont)) doc.registerFont('RU-Bold', boldFont);

const setBold = (size = 13, color = '#0f172a') => {
  doc.font(fs.existsSync(boldFont) ? 'RU-Bold' : 'Helvetica-Bold').fontSize(size).fillColor(color);
};
const setBody = (size = 10, color = '#1e293b') => {
  doc.font(fs.existsSync(regularFont) ? 'RU' : 'Helvetica').fontSize(size).fillColor(color);
};

const addHeaderBanner = () => {
  doc.rect(0, 0, doc.page.width, 108).fill('#0f172a');
  setBold(22, '#f8fafc');
  doc.text('CRUOTO WALLET ($CRU)', 48, 28);
  setBody(11, '#93c5fd');
  doc.text('Полное руководство пользователя и тестировщика (простыми словами)', 48, 56);
  setBody(9, '#cbd5e1');
  doc.text('100% Self-Custodial • Zero-Backend • TON W5 Gasless + EVM • Telegram Mini App & Offline PWA', 48, 76);
  doc.moveDown(3.2);
};

const addSection = (title) => {
  if (doc.y > 700) doc.addPage();
  doc.moveDown(0.6);
  doc.rect(48, doc.y, 499, 22).fill('#eff6ff');
  setBold(12, '#1d4ed8');
  doc.text(title, 56, doc.y + 4);
  doc.moveDown(0.7);
};

const addBullet = (lead, text) => {
  if (doc.y > 740) doc.addPage();
  setBold(10, '#0f172a');
  doc.text(`• ${lead}: `, 54, doc.y, { continued: true, width: 490 });
  setBody(10, '#334155');
  doc.text(text, { width: 490, lineGap: 2 });
  doc.moveDown(0.25);
};

addHeaderBanner();

addSection('1. Что это за продукт и зачем он создан');
setBody(10);
doc.text(
  'Cruoto Wallet ($CRU) — это полностью некастодиальный (self-custodial) мультивалютный Web3 супер-кошелёк, который работает прямо в браузере или как Telegram Mini App без единого сервера и без базы данных. Все приватные ключи хранятся только на устройстве пользователя в зашифрованном хранилище AES-256-GCM.',
  54,
  doc.y,
  { width: 490, lineGap: 3 }
);
doc.moveDown(0.4);
addBullet('Юридическая защита разработчика', 'Нулевой бэкенд, нулевой сбор IP/Telegram ID, нет фиата, нет банковских карт и P2P-эскроу. Комиссия интерфейса (0.50% со свопов, 0.30% с Multi-Sender) собирается автоматически смарт-контрактами DEX на адрес из src/config/brand.ts.');
addBullet('Режим Explore-First', 'Новый пользователь сразу видит живые курсы, графики, учебный Paper Trading, 11 DeFi-протоколов и квесты ещё до создания кошелька — а перед генерацией ключей проходит обязательный юридический щит из 4 галочек.');

addSection('2. Верхняя панель (Header) — быстрые настройки');
addBullet('Переключатель аккаунта (слева)', 'Создание нескольких субаккаунтов (Main, Savings, Trading) из одной сид-фразы, переключение на Watch-Only Whales (отслеживание чужих кошельков) и блокировка хранилища.');
addBullet('Валюта ($ / € / ₸ / ₺ / £)', 'Справочный пересчёт балансов без фиатных шлюзов (1 клик меняет валюту).');
addBullet('Глаз приватности (***)', 'Мгновенно скрывает все суммы на экране.');
addBullet('Сканер dApp (QR)', 'Подключение TON Connect 2.0 / WalletConnect v2 + встроенный Антифишинг-файрвол (проверяет домены на подделку).');
addBullet('Темы (5 режимов)', 'Dark, Light, Auto (Telegram), а при наличии 2 000 $CRU открываются VIP Royal Gold (золотой дизайн + звук монет) и VIP Cyber Neon.');
addBullet('Аналитика (Круговая диаграмма)', 'Распределение портфеля, счётчик экономии комиссий с $CRU, экспорт отчётов в CSV и PDF (100% локально) и генератор вирусной PnL-карточки.');
addBullet('Настройки (Шестерёнка)', 'Живая панель Zero-Data Proof (0 баз, 0 байт логов), статус Auto-Failover RPC, экспорт холодного бэкапа .cruoto, локальный TOTP 2FA, ревокер апрувов и кнопка копирования ваших адресов для src/config/brand.ts.');

addSection('3. Вкладка 1: Wallet (Главный экран и суперапп-инструменты)');
addBullet('Баланс и индикатор газа', 'Показывает общую сумму, текущий тариф скидки $CRU и светофор комиссий сети (🟢 Low / 🟡 Normal / 🔴 Congested).');
addBullet('4 главные кнопки', 'Send (отправка), Receive (приём + оффлайн-терминал Cruoto Pay QR), Swap (обмен) и Tools (раскрывающееся меню всех суперапп-инструментов без визуального шума).');
addBullet('Внутри меню Tools', '1) TG Stars / Fragment (покупка Stars, Premium, @username, +888 напрямую через смарт-контракт Fragment); 2) Gift Check (некастодиальный крипто-конверт через #hash ссылки с таймером 72ч); 3) Split Bill (разделение счёта в чате); 4) Multi-Send (массовая рассылка до 100 адресов); 5) Dust → $CRU (обмен мелких остатков <$5 в $CRU); 6) Home +50 CRU (ярлык на экран телефона).');
addBullet('Умные защиты при отправке (Send)', 'Детектор биржевых депозитов (CEX Memo Guard для Binance, Bybit, OKX и др.), проверка GoPlus/OFAC на скам-адреса, блокировка кросс-чейн ошибок (TON vs EVM), X-Ray превью транзакции, .ton/.eth DNS и TON W5 Gasless USDT (комиссия в центах USDT при 0 TON).');
addBullet('Нажатие на любой токен', 'Открывает графики (Line / Candles / OHLC на 24H–1Y), калькулятор "What-If", карточку проверки $CRU (Mint Revoked + LP Burned) и безопасную учебную песочницу Paper Trading (виртуальные кредиты, Long/Short/TP/SL).');
addBullet('Нажатие на транзакцию', 'Открывает встроенный Mini Explorer с расчётом возврата лишнего газа TON (0xd53276db) и кнопками Speed Up / Cancel для зависших EVM-транзакций.');

addSection('4. Вкладка 2: Swap (Обмен, кросс-чейн и лимитные ордера)');
addBullet('24h Market Movers', 'Карусель самых активных токенов за сутки с переходом к обмену в 1 клик.');
addBullet('4 режима работы', 'Instant Swap (мгновенный обмен), Cross-Chain Bridge (мост между сетями), Limit / TP / SL Orders (отложенные ордера) и Dust → $CRU.');
addBullet('Сравнение DEX', 'Автоматически сравнивает до 4 пулов (STON.fi, DeDust, 1inch, 0x, LI.FI), подсвечивает лучший курс, экономию в $ и включает защиту от MEV и проскальзывания.');

addSection('5. Вкладка 3: Earn (11 DeFi-протоколов и Умные копилки)');
addBullet('11 внешних протоколов', 'TON: Tonstakers (tsTON), Bemo (stTON), Hipo (hTON), STON.fi & DeDust LP. EVM: Ethena (sUSDe), Sky/MakerDAO (sUSDS), Morpho Blue, Aave v3, Compound v3, Pendle PT, Lido & Rocket Pool (wstETH/rETH).');
addBullet('Матрица "Compare All 11"', 'Сортировка всех 11 протоколов по историческому APY и TVL в одной таблице.');
addBullet('Умные копилки (Smart Savings Goals)', 'Визуальные цели с прогресс-баром 0% → 100%, привязанные к любому из 11 протоколов.');

addSection('6. Вкладка 4: Bonuses ($CRU, квесты и проверенные dApps)');
addBullet('Уровни скидок $CRU', 'Starter (<500 CRU: 0.50%), Silver (500+ CRU: 0.25% — скидка 50%), VIP Gold (2000+ CRU: 0.00% бесплатно + VIP-темы).');
addBullet('Smart Unlock & Калькулятор', 'Квестовые $CRU сразу активируют скидки внутри кошелька, а внешний вывод разблокируется пропорционально объёму свопов (защита пула от слива). Слайдер показывает годовую экономию в $.');
addBullet('6 бесплатных квестов и каталог', 'Пригласи друга (+100/+50 CRU), Ярлык на экран (+50), Ежедневный чек-ин (+10), Первый своп (+150), Первый Earn (+200), Gift/Split (+50) + каталог только проверенных протоколов (Fragment, Getgems, STON.fi, DeDust, Uniswap, Aave, Lido).');

addSection('7. Как протестировать кошелёк за 2 минуты (чек-лист для знакомого)');
addBullet('Шаг 1', 'Откройте ссылку — сразу полистайте все 4 вкладки (Wallet, Swap, Earn, Bonuses) в режиме Explore-First.');
addBullet('Шаг 2', 'Нажмите на токен CRU → посмотрите свечной график, блок безопасности Mint Revoked / LP Burned и откройте виртуальную сделку в Paper Trading.');
addBullet('Шаг 3', 'Нажмите "Create or Import Wallet" → отметьте 4 галочки юридического щита → создайте 12 слов и задайте PIN (можно и Decoy PIN «двойного дна»).');
addBullet('Шаг 4', 'Нажмите кнопку "Tools" на главном экране → проверьте Fragment Stars, Gift Check, Split Bill и Multi-Sender.');
addBullet('Шаг 5', 'Откройте Настройки (⚙️) → проверьте панель Zero-Data Proof, статус RPC и кнопку копирования конфига brand.ts.');

doc.end();
console.log('PDF generated successfully at:', outPath);
