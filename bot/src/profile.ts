/**
 * Bot profile texts in every bot language:
 * - description: shown on the empty chat before the user presses Start (max 512 chars);
 * - short: the "About" line in the bot profile and in shared links (max 120 chars);
 * - features: the list sent after /start.
 * Rules: TON first, no investment promises, no links to non-TON apps.
 */
import type { Lang } from './texts';

export interface Profile {
  description: string;
  short: string;
  featuresTitle: string;
  features: string[];
  howTo: string;
}

export const PROFILE: Record<Lang, Profile> = {
  en: {
    description:
      'Cruoto is a self-custodial wallet right inside Telegram.\n\n' +
      '• TON, USDT and other networks from one recovery phrase\n' +
      '• Keys are created and encrypted on your device. We never see them\n' +
      '• Encrypted backup arrives in this chat as a file\n' +
      '• Swaps on TON, watch-only wallets, Telegram gifts\n\n' +
      'Press Start to open the wallet.',
    short: 'Self-custodial wallet in Telegram: TON and more. Your keys stay on your device only.',
    featuresTitle: 'What you can do',
    features: [
      'Create a wallet (12 or 24 words) or import an existing one',
      'Send and receive TON, USDT and coins of other networks',
      'Swap tokens on TON with a live quote',
      'Watch any address without its keys',
      'Get an encrypted backup here in the chat',
      'Rewards and quests (optional)',
    ],
    howTo: 'Tap the button below or the wallet button next to the message field.',
  },
  ru: {
    description:
      'Cruoto — самохранимый кошелёк прямо в Telegram.\n\n' +
      '• TON, USDT и другие сети из одной секретной фразы\n' +
      '• Ключи создаются и шифруются на вашем устройстве, мы их не видим\n' +
      '• Зашифрованная резервная копия приходит в этот чат файлом\n' +
      '• Обмен в сети TON, наблюдение за адресами, подарки Telegram\n\n' +
      'Нажмите «Старт», чтобы открыть кошелёк.',
    short: 'Самохранимый кошелёк в Telegram: TON и другие сети. Ключи остаются только на вашем устройстве.',
    featuresTitle: 'Что можно делать',
    features: [
      'Создать кошелёк (12 или 24 слова) или импортировать свой',
      'Отправлять и получать TON, USDT и монеты других сетей',
      'Обменивать токены в сети TON по живой котировке',
      'Наблюдать за любым адресом без его ключей',
      'Получить зашифрованную резервную копию здесь, в чате',
      'Награды и задания (по желанию)',
    ],
    howTo: 'Нажмите кнопку ниже или кнопку «Кошелёк» рядом с полем ввода.',
  },
  uk: {
    description:
      'Cruoto — самохранний гаманець просто в Telegram.\n\n' +
      '• TON, USDT та інші мережі з однієї секретної фрази\n' +
      '• Ключі створюються й шифруються на вашому пристрої, ми їх не бачимо\n' +
      '• Зашифрована резервна копія приходить у цей чат файлом\n' +
      '• Обмін у мережі TON, спостереження за адресами, подарунки Telegram\n\n' +
      'Натисніть «Старт», щоб відкрити гаманець.',
    short: 'Самохранний гаманець у Telegram: TON та інші мережі. Ключі лишаються тільки на вашому пристрої.',
    featuresTitle: 'Що можна робити',
    features: [
      'Створити гаманець (12 або 24 слова) або імпортувати свій',
      'Надсилати й отримувати TON, USDT і монети інших мереж',
      'Обмінювати токени в мережі TON за живим курсом',
      'Спостерігати за будь-якою адресою без її ключів',
      'Отримати зашифровану резервну копію тут, у чаті',
      'Нагороди й завдання (за бажанням)',
    ],
    howTo: 'Натисніть кнопку нижче або кнопку гаманця біля поля введення.',
  },
  es: {
    description:
      'Cruoto es una cartera de autocustodia dentro de Telegram.\n\n' +
      '• TON, USDT y otras redes con una sola frase de recuperación\n' +
      '• Las claves se crean y cifran en tu dispositivo; nunca las vemos\n' +
      '• La copia cifrada llega a este chat como archivo\n' +
      '• Intercambios en TON, direcciones en observación, regalos de Telegram\n\n' +
      'Pulsa Iniciar para abrir la cartera.',
    short: 'Cartera de autocustodia en Telegram: TON y más. Tus claves solo están en tu dispositivo.',
    featuresTitle: 'Qué puedes hacer',
    features: [
      'Crear una cartera (12 o 24 palabras) o importar la tuya',
      'Enviar y recibir TON, USDT y monedas de otras redes',
      'Intercambiar tokens en TON con cotización en vivo',
      'Observar cualquier dirección sin sus claves',
      'Recibir una copia de seguridad cifrada aquí en el chat',
      'Recompensas y misiones (opcional)',
    ],
    howTo: 'Pulsa el botón de abajo o el botón de la cartera junto al campo de mensaje.',
  },
  de: {
    description:
      'Cruoto ist eine selbstverwahrte Wallet direkt in Telegram.\n\n' +
      '• TON, USDT und weitere Netzwerke mit einer Wiederherstellungsphrase\n' +
      '• Schlüssel entstehen und werden verschlüsselt auf deinem Gerät, wir sehen sie nie\n' +
      '• Das verschlüsselte Backup kommt als Datei in diesen Chat\n' +
      '• Tausch auf TON, beobachtete Adressen, Telegram-Geschenke\n\n' +
      'Tippe auf Starten, um die Wallet zu öffnen.',
    short: 'Selbstverwahrte Wallet in Telegram: TON und mehr. Deine Schlüssel bleiben nur auf deinem Gerät.',
    featuresTitle: 'Was du tun kannst',
    features: [
      'Wallet erstellen (12 oder 24 Wörter) oder deine eigene importieren',
      'TON, USDT und Coins anderer Netzwerke senden und empfangen',
      'Token auf TON mit Live-Kurs tauschen',
      'Jede Adresse ohne ihre Schlüssel beobachten',
      'Ein verschlüsseltes Backup hier im Chat erhalten',
      'Prämien und Aufgaben (optional)',
    ],
    howTo: 'Tippe auf die Schaltfläche unten oder auf die Wallet-Schaltfläche neben dem Eingabefeld.',
  },
  fr: {
    description:
      'Cruoto est un portefeuille en auto-garde directement dans Telegram.\n\n' +
      '• TON, USDT et d’autres réseaux avec une seule phrase de récupération\n' +
      '• Les clés sont créées et chiffrées sur votre appareil, nous ne les voyons jamais\n' +
      '• La sauvegarde chiffrée arrive dans ce chat sous forme de fichier\n' +
      '• Échanges sur TON, adresses suivies, cadeaux Telegram\n\n' +
      'Appuyez sur Démarrer pour ouvrir le portefeuille.',
    short: 'Portefeuille en auto-garde dans Telegram : TON et plus. Vos clés restent sur votre appareil.',
    featuresTitle: 'Ce que vous pouvez faire',
    features: [
      'Créer un portefeuille (12 ou 24 mots) ou importer le vôtre',
      'Envoyer et recevoir des TON, USDT et cryptos d’autres réseaux',
      'Échanger des jetons sur TON avec un cours en direct',
      'Suivre n’importe quelle adresse sans ses clés',
      'Recevoir une sauvegarde chiffrée ici, dans le chat',
      'Récompenses et quêtes (facultatif)',
    ],
    howTo: 'Appuyez sur le bouton ci-dessous ou sur le bouton du portefeuille à côté du champ de message.',
  },
  th: {
    description:
      'Cruoto คือกระเป๋าแบบดูแลเองใน Telegram\n\n' +
      '• TON, USDT และเครือข่ายอื่นจากวลีกู้คืนเดียว\n' +
      '• คีย์ถูกสร้างและเข้ารหัสบนอุปกรณ์ของคุณ เราไม่เห็นคีย์\n' +
      '• ไฟล์สำรองที่เข้ารหัสจะส่งมาในแชตนี้\n' +
      '• แลกเปลี่ยนบน TON ติดตามที่อยู่ ของขวัญ Telegram\n\n' +
      'กดเริ่มเพื่อเปิดกระเป๋า',
    short: 'กระเป๋าแบบดูแลเองใน Telegram: TON และอื่นๆ คีย์อยู่บนอุปกรณ์ของคุณเท่านั้น',
    featuresTitle: 'ทำอะไรได้บ้าง',
    features: [
      'สร้างกระเป๋า (12 หรือ 24 คำ) หรือนำเข้ากระเป๋าเดิม',
      'ส่งและรับ TON, USDT และเหรียญของเครือข่ายอื่น',
      'แลกโทเคนบน TON ด้วยราคาสด',
      'ติดตามที่อยู่ใดก็ได้โดยไม่ต้องมีคีย์',
      'รับไฟล์สำรองที่เข้ารหัสได้ที่แชตนี้',
      'รางวัลและภารกิจ (ไม่บังคับ)',
    ],
    howTo: 'กดปุ่มด้านล่าง หรือปุ่มกระเป๋าข้างช่องพิมพ์ข้อความ',
  },
};
