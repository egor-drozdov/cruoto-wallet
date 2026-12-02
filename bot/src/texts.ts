/** Bot texts in 7 languages (reused from the original stateless launcher). */
export type Lang = 'en' | 'ru' | 'uk' | 'es' | 'de' | 'fr' | 'th';

export interface Texts {
  welcomeTitle: string;
  welcomeBody: string;
  disclaimer: string;
  open: string;
  helpTitle: string;
  help: string[];
}

export const TEXTS: Record<Lang, Texts> = {
  en: {
    welcomeTitle: '🔐 Welcome to Cruoto Wallet ($CRU)',
    welcomeBody: 'A self-custodial multi-chain wallet: TON, Ethereum, Base, Arbitrum, BNB Chain, Polygon, TRON and Bitcoin from one recovery phrase.',
    disclaimer: 'Open-source MIT software ("as is"). Your keys never leave your device. The wallet itself has no database: only the optional rewards program stores your Telegram ID, points and a phone hash.',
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
    disclaimer: 'Открытое ПО по лицензии MIT («как есть»). Ваши ключи не покидают устройство. У самого кошелька нет базы данных: только необязательная программа наград хранит ваш Telegram ID, баллы и хэш телефона.',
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
    disclaimer: 'Відкрите ПЗ за ліцензією MIT («як є»). Ваші ключі не залишають пристрій. Сам гаманець не має бази даних: лише необов’язкова програма нагород зберігає ваш Telegram ID, бали та хеш телефону.',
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
    disclaimer: 'Software de código abierto MIT («tal cual»). Tus claves nunca salen de tu dispositivo. La cartera no tiene base de datos: solo el programa opcional de recompensas guarda tu ID de Telegram, puntos y un hash del teléfono.',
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
    disclaimer: 'Open-Source-Software unter MIT-Lizenz („wie besehen“). Deine Schlüssel verlassen nie dein Gerät. Die Wallet selbst hat keine Datenbank: nur das optionale Prämienprogramm speichert deine Telegram-ID, Punkte und einen Telefon-Hash.',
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
    disclaimer: 'Logiciel open source MIT (« en l’état »). Vos clés ne quittent jamais votre appareil. Le portefeuille lui-même n’a pas de base de données : seul le programme de récompenses facultatif stocke votre ID Telegram, vos points et un hash du téléphone.',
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
    disclaimer: 'ซอฟต์แวร์โอเพนซอร์ส MIT ("ตามสภาพ") คีย์ของคุณไม่ออกจากอุปกรณ์ ตัวกระเป๋าไม่มีฐานข้อมูล มีเพียงโปรแกรมรางวัล (ไม่บังคับ) ที่เก็บ Telegram ID คะแนน และแฮชเบอร์โทร',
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


export interface BotStrings {
  verifyPrompt: string;
  verifyButton: string;
  verified: string;
  alreadyVerified: string;
  notYourContact: string;
  phoneTaken: string;
  phoneBlocked: string;
  referralNoted: string;
  verifyHint: string;
}

export const BOT_STRINGS: Record<Lang, BotStrings> = {
  en: {
    verifyPrompt: 'To join the rewards program, confirm that you are a real person. Tap the button to share your own phone number. Only a salted hash is stored, never the number itself.',
    verifyButton: '📱 Confirm phone',
    verified: '✅ Confirmed. Rewards are now available in the app.',
    alreadyVerified: 'You are already confirmed.',
    notYourContact: 'Please send your own contact using the button, not someone else’s.',
    phoneTaken: 'This phone number is already linked to another rewards account.',
    phoneBlocked: 'This phone number cannot be used for the rewards program.',
    referralNoted: '🤝 Invitation noted. It counts for your friend once you confirm your phone.',
    verifyHint: 'Rewards are optional. Send /verify to confirm your phone.',
  },
  ru: {
    verifyPrompt: 'Чтобы участвовать в программе наград, подтвердите, что вы человек. Нажмите кнопку и поделитесь своим номером. Хранится только хэш с солью, сам номер не сохраняется.',
    verifyButton: '📱 Подтвердить телефон',
    verified: '✅ Подтверждено. Награды теперь доступны в приложении.',
    alreadyVerified: 'Вы уже подтверждены.',
    notYourContact: 'Отправьте свой собственный контакт кнопкой, а не чужой.',
    phoneTaken: 'Этот номер уже привязан к другому аккаунту наград.',
    phoneBlocked: 'Этот номер нельзя использовать в программе наград.',
    referralNoted: '🤝 Приглашение учтено. Другу оно засчитается, когда вы подтвердите телефон.',
    verifyHint: 'Награды необязательны. Отправьте /verify, чтобы подтвердить телефон.',
  },
  uk: {
    verifyPrompt: 'Щоб брати участь у програмі нагород, підтвердьте, що ви людина. Натисніть кнопку й поділіться своїм номером. Зберігається лише хеш із сіллю, сам номер не зберігається.',
    verifyButton: '📱 Підтвердити телефон',
    verified: '✅ Підтверджено. Нагороди тепер доступні в застосунку.',
    alreadyVerified: 'Ви вже підтверджені.',
    notYourContact: 'Надішліть власний контакт кнопкою, а не чужий.',
    phoneTaken: 'Цей номер уже прив’язано до іншого акаунта нагород.',
    phoneBlocked: 'Цей номер не можна використовувати в програмі нагород.',
    referralNoted: '🤝 Запрошення враховано. Другу воно зарахується, коли ви підтвердите телефон.',
    verifyHint: 'Нагороди необов’язкові. Надішліть /verify, щоб підтвердити телефон.',
  },
  es: {
    verifyPrompt: 'Para unirte al programa de recompensas, confirma que eres una persona real. Pulsa el botón para compartir tu propio número. Solo se guarda un hash con sal, nunca el número.',
    verifyButton: '📱 Confirmar teléfono',
    verified: '✅ Confirmado. Las recompensas ya están disponibles en la app.',
    alreadyVerified: 'Ya estás confirmado.',
    notYourContact: 'Envía tu propio contacto con el botón, no el de otra persona.',
    phoneTaken: 'Este número ya está vinculado a otra cuenta de recompensas.',
    phoneBlocked: 'Este número no se puede usar en el programa de recompensas.',
    referralNoted: '🤝 Invitación registrada. Contará para tu amigo cuando confirmes tu teléfono.',
    verifyHint: 'Las recompensas son opcionales. Envía /verify para confirmar tu teléfono.',
  },
  de: {
    verifyPrompt: 'Um am Prämienprogramm teilzunehmen, bestätige, dass du ein echter Mensch bist. Tippe auf die Schaltfläche und teile deine eigene Nummer. Gespeichert wird nur ein gesalzener Hash, nie die Nummer.',
    verifyButton: '📱 Telefon bestätigen',
    verified: '✅ Bestätigt. Prämien sind jetzt in der App verfügbar.',
    alreadyVerified: 'Du bist bereits bestätigt.',
    notYourContact: 'Bitte sende deinen eigenen Kontakt über die Schaltfläche, keinen fremden.',
    phoneTaken: 'Diese Nummer ist bereits mit einem anderen Prämienkonto verknüpft.',
    phoneBlocked: 'Diese Nummer kann im Prämienprogramm nicht verwendet werden.',
    referralNoted: '🤝 Einladung vermerkt. Sie zählt für deinen Freund, sobald du dein Telefon bestätigst.',
    verifyHint: 'Prämien sind freiwillig. Sende /verify, um dein Telefon zu bestätigen.',
  },
  fr: {
    verifyPrompt: 'Pour rejoindre le programme de récompenses, confirmez que vous êtes une vraie personne. Appuyez sur le bouton pour partager votre propre numéro. Seul un hash salé est conservé, jamais le numéro.',
    verifyButton: '📱 Confirmer le téléphone',
    verified: '✅ Confirmé. Les récompenses sont maintenant disponibles dans l’app.',
    alreadyVerified: 'Vous êtes déjà confirmé.',
    notYourContact: 'Envoyez votre propre contact avec le bouton, pas celui de quelqu’un d’autre.',
    phoneTaken: 'Ce numéro est déjà lié à un autre compte de récompenses.',
    phoneBlocked: 'Ce numéro ne peut pas être utilisé dans le programme de récompenses.',
    referralNoted: '🤝 Invitation enregistrée. Elle comptera pour votre ami quand vous aurez confirmé votre téléphone.',
    verifyHint: 'Les récompenses sont facultatives. Envoyez /verify pour confirmer votre téléphone.',
  },
  th: {
    verifyPrompt: 'หากต้องการเข้าร่วมโปรแกรมรางวัล โปรดยืนยันว่าคุณเป็นบุคคลจริง กดปุ่มเพื่อแชร์เบอร์โทรของคุณเอง ระบบเก็บเฉพาะแฮชที่ใส่ salt ไม่เก็บเบอร์จริง',
    verifyButton: '📱 ยืนยันเบอร์โทร',
    verified: '✅ ยืนยันแล้ว ตอนนี้ใช้รางวัลในแอปได้',
    alreadyVerified: 'คุณยืนยันแล้ว',
    notYourContact: 'โปรดส่งผู้ติดต่อของคุณเองด้วยปุ่ม ไม่ใช่ของคนอื่น',
    phoneTaken: 'เบอร์นี้ผูกกับบัญชีรางวัลอื่นแล้ว',
    phoneBlocked: 'ไม่สามารถใช้เบอร์นี้ในโปรแกรมรางวัลได้',
    referralNoted: '🤝 บันทึกคำเชิญแล้ว จะนับให้เพื่อนของคุณเมื่อคุณยืนยันเบอร์โทร',
    verifyHint: 'รางวัลเป็นทางเลือก ส่ง /verify เพื่อยืนยันเบอร์โทร',
  },
};

export function pickLang(code: string | undefined): Lang {
  const short = (code ?? 'en').toLowerCase().split('-')[0];
  return (short in TEXTS ? short : 'en') as Lang;
}

/** Command menu in every bot language (set once by POST /setup). */
const cmd = (start: string, verify: string, help: string) => [
  { command: 'start', description: start },
  { command: 'verify', description: verify },
  { command: 'help', description: help },
];
export const BOT_COMMANDS: Record<Lang, { command: string; description: string }[]> = {
  en: cmd('Open the wallet', 'Confirm phone for rewards', 'How it works and safety tips'),
  ru: cmd('Открыть кошелёк', 'Подтвердить телефон для наград', 'Как это работает и советы по безопасности'),
  uk: cmd('Відкрити гаманець', 'Підтвердити телефон для нагород', 'Як це працює та поради з безпеки'),
  es: cmd('Abrir la cartera', 'Confirmar teléfono para recompensas', 'Cómo funciona y consejos de seguridad'),
  de: cmd('Wallet öffnen', 'Telefon für Prämien bestätigen', 'So funktioniert es, Sicherheitstipps'),
  fr: cmd('Ouvrir le portefeuille', 'Confirmer le téléphone pour les récompenses', 'Fonctionnement et conseils de sécurité'),
  th: cmd('เปิดกระเป๋าเงิน', 'ยืนยันเบอร์โทรเพื่อรับรางวัล', 'วิธีใช้งานและเคล็ดลับความปลอดภัย'),
};
