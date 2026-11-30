/**
 * CRUOTO WALLET: STATELESS TELEGRAM BOT LAUNCHER (CLOUDFLARE WORKER)
 *
 * Compliance rule #1: ZERO DATABASE, ZERO USER LOGGING, ZERO IP TRACKING.
 * It answers /start and /help in the user's Telegram language with the non-custodial disclaimer
 * and the "Open Cruoto Wallet" Mini App button. Nothing is stored or logged.
 *
 * One-time setup in @BotFather (see docs/LAUNCH_GUIDE_RU.md):
 *   /setcommands  ->  start - Open the wallet / help - How it works and safety tips
 *   /setmenubutton -> your Mini App URL (so the menu button opens the wallet directly)
 */

export interface Env {
  BOT_TOKEN: string;
  MINI_APP_URL: string; // e.g. https://<username>.github.io/cruoto-wallet/
}

type Lang = 'en' | 'ru' | 'uk' | 'es' | 'de' | 'fr' | 'th';

interface Texts {
  welcomeTitle: string;
  welcomeBody: string;
  disclaimer: string;
  open: string;
  helpTitle: string;
  help: string[];
}

const TEXTS: Record<Lang, Texts> = {
  en: {
    welcomeTitle: '🔐 Welcome to Cruoto Wallet ($CRU)',
    welcomeBody: 'A self-custodial multi-chain wallet: TON, Ethereum, Base, Arbitrum, BNB Chain, Polygon, TRON and Bitcoin from one recovery phrase.',
    disclaimer: 'Open-source MIT software ("as is"). Your keys never leave your device. No Cruoto database, no user logs.',
    open: '🚀 Open Cruoto Wallet',
    helpTitle: 'ℹ️ How Cruoto works',
    help: [
      'Your recovery phrase is created and encrypted on your device. Nobody, including us, can restore it for you.',
      'Write the 12 or 24 words on paper. Never share them and never type them into chats or websites.',
      'Check the network and address before sending. Transactions cannot be reversed.',
      '$CRU is a utility token for fee discounts, not an investment.',
    ],
  },
  ru: {
    welcomeTitle: '🔐 Добро пожаловать в Cruoto Wallet ($CRU)',
    welcomeBody: 'Самохранимый мультичейн-кошелёк: TON, Ethereum, Base, Arbitrum, BNB Chain, Polygon, TRON и Bitcoin из одной секретной фразы.',
    disclaimer: 'Открытое ПО по лицензии MIT («как есть»). Ваши ключи не покидают устройство. Нет базы данных Cruoto и логов пользователей.',
    open: '🚀 Открыть Cruoto Wallet',
    helpTitle: 'ℹ️ Как работает Cruoto',
    help: [
      'Секретная фраза создаётся и шифруется на вашем устройстве. Никто, включая нас, не сможет её восстановить.',
      'Запишите 12 или 24 слова на бумаге. Никому не сообщайте их и не вводите в чатах и на сайтах.',
      'Проверяйте сеть и адрес перед отправкой. Транзакции нельзя отменить.',
      '$CRU это служебный токен для скидок на комиссии, а не инвестиция.',
    ],
  },
  uk: {
    welcomeTitle: '🔐 Ласкаво просимо до Cruoto Wallet ($CRU)',
    welcomeBody: 'Самохранний мультичейн-гаманець: TON, Ethereum, Base, Arbitrum, BNB Chain, Polygon, TRON і Bitcoin з однієї секретної фрази.',
    disclaimer: 'Відкрите ПЗ за ліцензією MIT («як є»). Ваші ключі не залишають пристрій. Немає бази даних Cruoto та логів користувачів.',
    open: '🚀 Відкрити Cruoto Wallet',
    helpTitle: 'ℹ️ Як працює Cruoto',
    help: [
      'Секретна фраза створюється й шифрується на вашому пристрої. Ніхто, зокрема ми, не зможе її відновити.',
      'Запишіть 12 або 24 слова на папері. Нікому не повідомляйте їх і не вводьте в чатах чи на сайтах.',
      'Перевіряйте мережу й адресу перед надсиланням. Транзакції не можна скасувати.',
      '$CRU це службовий токен для знижок на комісії, а не інвестиція.',
    ],
  },
  es: {
    welcomeTitle: '🔐 Bienvenido a Cruoto Wallet ($CRU)',
    welcomeBody: 'Una cartera multired de autocustodia: TON, Ethereum, Base, Arbitrum, BNB Chain, Polygon, TRON y Bitcoin con una sola frase de recuperación.',
    disclaimer: 'Software de código abierto MIT («tal cual»). Tus claves nunca salen de tu dispositivo. Sin base de datos de Cruoto ni registros de usuarios.',
    open: '🚀 Abrir Cruoto Wallet',
    helpTitle: 'ℹ️ Cómo funciona Cruoto',
    help: [
      'Tu frase de recuperación se crea y se cifra en tu dispositivo. Nadie, ni nosotros, puede restaurarla por ti.',
      'Anota las 12 o 24 palabras en papel. No las compartas ni las escribas en chats o sitios web.',
      'Comprueba la red y la dirección antes de enviar. Las transacciones no se pueden revertir.',
      '$CRU es un token de utilidad para descuentos en comisiones, no una inversión.',
    ],
  },
  de: {
    welcomeTitle: '🔐 Willkommen bei Cruoto Wallet ($CRU)',
    welcomeBody: 'Eine selbstverwahrte Multi-Chain-Wallet: TON, Ethereum, Base, Arbitrum, BNB Chain, Polygon, TRON und Bitcoin mit einer Wiederherstellungsphrase.',
    disclaimer: 'Open-Source-Software unter MIT-Lizenz („wie besehen“). Deine Schlüssel verlassen nie dein Gerät. Keine Cruoto-Datenbank, keine Nutzerprotokolle.',
    open: '🚀 Cruoto Wallet öffnen',
    helpTitle: 'ℹ️ So funktioniert Cruoto',
    help: [
      'Deine Wiederherstellungsphrase wird auf deinem Gerät erzeugt und verschlüsselt. Niemand, auch wir nicht, kann sie für dich wiederherstellen.',
      'Schreibe die 12 oder 24 Wörter auf Papier. Teile sie nie und tippe sie nie in Chats oder Websites.',
      'Prüfe Netzwerk und Adresse vor dem Senden. Transaktionen lassen sich nicht rückgängig machen.',
      '$CRU ist ein Utility-Token für Gebührenrabatte, keine Geldanlage.',
    ],
  },
  fr: {
    welcomeTitle: '🔐 Bienvenue sur Cruoto Wallet ($CRU)',
    welcomeBody: 'Un portefeuille multi-réseaux en auto-garde : TON, Ethereum, Base, Arbitrum, BNB Chain, Polygon, TRON et Bitcoin avec une seule phrase de récupération.',
    disclaimer: 'Logiciel open source MIT (« en l’état »). Vos clés ne quittent jamais votre appareil. Aucune base de données Cruoto, aucun journal d’utilisateurs.',
    open: '🚀 Ouvrir Cruoto Wallet',
    helpTitle: 'ℹ️ Comment fonctionne Cruoto',
    help: [
      'Votre phrase de récupération est créée et chiffrée sur votre appareil. Personne, nous non plus, ne peut la restaurer pour vous.',
      'Notez les 12 ou 24 mots sur papier. Ne les partagez jamais et ne les saisissez jamais dans des chats ou sur des sites.',
      'Vérifiez le réseau et l’adresse avant d’envoyer. Les transactions sont irréversibles.',
      '$CRU est un jeton utilitaire pour des remises sur les frais, pas un investissement.',
    ],
  },
  th: {
    welcomeTitle: '🔐 ยินดีต้อนรับสู่ Cruoto Wallet ($CRU)',
    welcomeBody: 'กระเป๋าหลายเครือข่ายแบบดูแลเอง: TON, Ethereum, Base, Arbitrum, BNB Chain, Polygon, TRON และ Bitcoin จากวลีกู้คืนเดียว',
    disclaimer: 'ซอฟต์แวร์โอเพนซอร์ส MIT ("ตามสภาพ") คีย์ของคุณไม่ออกจากอุปกรณ์ ไม่มีฐานข้อมูลของ Cruoto และไม่มีบันทึกผู้ใช้',
    open: '🚀 เปิด Cruoto Wallet',
    helpTitle: 'ℹ️ Cruoto ทำงานอย่างไร',
    help: [
      'วลีกู้คืนถูกสร้างและเข้ารหัสบนอุปกรณ์ของคุณ ไม่มีใคร รวมถึงเรา กู้คืนให้คุณได้',
      'จดคำ 12 หรือ 24 คำลงกระดาษ อย่าแชร์และอย่าพิมพ์ในแชตหรือเว็บไซต์',
      'ตรวจสอบเครือข่ายและที่อยู่ก่อนส่ง ธุรกรรมย้อนกลับไม่ได้',
      '$CRU เป็นโทเคนยูทิลิตี้สำหรับส่วนลดค่าธรรมเนียม ไม่ใช่การลงทุน',
    ],
  },
};

function pickLang(code: string | undefined): Lang {
  const short = (code ?? 'en').toLowerCase().split('-')[0];
  return (short in TEXTS ? short : 'en') as Lang;
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function send(env: Env, chatId: number, text: string, appUrl: string, buttonText: string): Promise<void> {
  await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      parse_mode: 'HTML',
      text,
      reply_markup: { inline_keyboard: [[{ text: buttonText, web_app: { url: appUrl } }]] },
    }),
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Cruoto Stateless Launcher OK (Zero-DB)', { status: 200 });
    }

    const update = (await request.json().catch(() => null)) as {
      message?: { chat?: { id: number }; text?: string; from?: { language_code?: string } };
    } | null;

    const chatId = update?.message?.chat?.id;
    const text = update?.message?.text ?? '';
    const appUrl = env.MINI_APP_URL || 'https://egor-drozdov.github.io/cruoto-wallet/';
    if (!chatId) return new Response('OK', { status: 200 });

    const tx = TEXTS[pickLang(update?.message?.from?.language_code)];
    const command = text.split(/[\s@]/)[0];

    if (command === '/start') {
      await send(
        env,
        chatId,
        `<b>${escapeHtml(tx.welcomeTitle)}</b>\n\n${escapeHtml(tx.welcomeBody)}\n\n<i>${escapeHtml(tx.disclaimer)}</i>`,
        appUrl,
        tx.open
      );
    } else if (command === '/help') {
      await send(
        env,
        chatId,
        `<b>${escapeHtml(tx.helpTitle)}</b>\n\n${tx.help.map((l) => `• ${escapeHtml(l)}`).join('\n')}`,
        appUrl,
        tx.open
      );
    }

    return new Response('OK', { status: 200 });
  },
};
