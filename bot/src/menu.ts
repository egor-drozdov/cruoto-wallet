/**
 * Button menu of the bot (reply keyboard under the message field), in every bot language.
 * Buttons send their label as plain text; findMenuAction() maps any language's label back to an action.
 * Rules: no investment promises, honest texts, TON first.
 */
import type { Lang } from './texts';

export type MenuAction = 'wallet' | 'invite' | 'address' | 'rewards' | 'support' | 'help' | 'back' | 'cancel';

export interface MenuTexts {
  buttons: Record<MenuAction, string>;
  hint: string;
  inviteTitle: string;
  /** {invited} {verified} */
  inviteStats: string;
  inviteHow: string;
  shareButton: string;
  shareText: string;
  addressTitle: string;
  addressNote: string;
  addressNone: string;
  rewardsTitle: string;
  /** {points} */
  rewardsPoints: string;
  rewardsVerified: string;
  rewardsNotVerified: string;
  rewardsQuests: string;
  supportPrompt: string;
  supportPlaceholder: string;
  supportSent: string;
  supportOff: string;
  supportReply: string;
  cancelled: string;
  guideButton: string;
  /** what $CRU is, shown under the points */
  cruNote: string;
}

export const MENU: Record<Lang, MenuTexts> = {
  en: {
    buttons: { wallet: '👛 Wallet', invite: '🤝 Invite friends', address: '📥 My address', rewards: '🏆 Rewards', support: '💬 Contact manager', help: '❓ Help', back: '⬅️ Back', cancel: '✖️ Cancel' },
    hint: 'Choose an action with the buttons below.',
    inviteTitle: '🤝 Invite friends',
    inviteStats: 'Invited: {invited}. Confirmed their phone: {verified}.',
    inviteHow: 'Send your personal link to a friend. The invitation counts once your friend opens the bot and confirms their phone.',
    shareButton: '📤 Share the link',
    shareText: 'Cruoto: a self-custodial wallet right inside Telegram',
    addressTitle: '📥 Your TON address',
    addressNote: 'Tap the address to copy it. Addresses for other networks are in the wallet, on the Receive screen.',
    addressNone: 'Your address appears here after you open the wallet in Telegram once. Until then, use the Receive screen in the wallet.',
    rewardsTitle: '🏆 Rewards in $CRU',
    rewardsPoints: 'CRU points: {points}',
    rewardsVerified: 'Phone: confirmed ✅',
    rewardsNotVerified: 'Phone: not confirmed. Tap the button below to confirm it (only a salted hash is stored).',
    rewardsQuests: 'These are server points: for the phone, invitations and the daily check-in in the wallet. Quests inside the wallet are counted on your device for now.',
    supportPrompt: '💬 Write your question in one message. A manager will answer in this chat.',
    supportPlaceholder: 'Your question',
    supportSent: '✅ Sent to the manager. The answer will come here.',
    supportOff: 'Support chat is not connected yet. Please try again later.',
    supportReply: '💬 Manager:',
    cancelled: 'Cancelled.',
    guideButton: '📄 Guide and policies (PDF, English)',
    cruNote: '$CRU is the Cruoto utility token on TON: lower fees and VIP themes. The token is not launched yet. You collect CRU points for quests and invitations. Points are not money and not an investment.',
  },
  ru: {
    buttons: { wallet: '👛 Кошелёк', invite: '🤝 Пригласить друзей', address: '📥 Мой адрес', rewards: '🏆 Награды', support: '💬 Связаться с менеджером', help: '❓ Помощь', back: '⬅️ Назад', cancel: '✖️ Отменить' },
    hint: 'Выберите действие кнопками внизу.',
    inviteTitle: '🤝 Пригласить друзей',
    inviteStats: 'Приглашено: {invited}. Подтвердили телефон: {verified}.',
    inviteHow: 'Отправьте другу свою личную ссылку. Приглашение засчитается, когда друг откроет бота и подтвердит телефон.',
    shareButton: '📤 Поделиться ссылкой',
    shareText: 'Cruoto — самохранимый кошелёк прямо в Telegram',
    addressTitle: '📥 Ваш адрес TON',
    addressNote: 'Нажмите на адрес, чтобы скопировать. Адреса других сетей — в кошельке, на экране «Получить».',
    addressNone: 'Адрес появится здесь, когда вы один раз откроете кошелёк в Telegram. А пока возьмите его в кошельке на экране «Получить».',
    rewardsTitle: '🏆 Награды в $CRU',
    rewardsPoints: 'Баллы CRU: {points}',
    rewardsVerified: 'Телефон: подтверждён ✅',
    rewardsNotVerified: 'Телефон: не подтверждён. Нажмите кнопку ниже, чтобы подтвердить (хранится только хэш с солью).',
    rewardsQuests: 'Это баллы на сервере: за телефон, приглашения и ежедневную отметку в кошельке. Задания внутри кошелька пока считаются на вашем устройстве.',
    supportPrompt: '💬 Напишите вопрос одним сообщением. Менеджер ответит в этом чате.',
    supportPlaceholder: 'Ваш вопрос',
    supportSent: '✅ Отправлено менеджеру. Ответ придёт сюда.',
    supportOff: 'Чат поддержки ещё не подключён. Попробуйте позже.',
    supportReply: '💬 Менеджер:',
    cancelled: 'Отменено.',
    guideButton: '📄 Руководство и правила (PDF, англ.)',
    cruNote: '$CRU — служебный токен Cruoto в сети TON: скидки на комиссии и VIP-темы. Токен ещё не запущен. Баллы CRU начисляются за задания и приглашения. Баллы не деньги и не инвестиция.',
  },
  uk: {
    buttons: { wallet: '👛 Гаманець', invite: '🤝 Запросити друзів', address: '📥 Моя адреса', rewards: '🏆 Нагороди', support: '💬 Зв’язатися з менеджером', help: '❓ Допомога', back: '⬅️ Назад', cancel: '✖️ Скасувати' },
    hint: 'Оберіть дію кнопками внизу.',
    inviteTitle: '🤝 Запросити друзів',
    inviteStats: 'Запрошено: {invited}. Підтвердили телефон: {verified}.',
    inviteHow: 'Надішліть другу своє особисте посилання. Запрошення зарахується, коли друг відкриє бота й підтвердить телефон.',
    shareButton: '📤 Поділитися посиланням',
    shareText: 'Cruoto — самохранний гаманець просто в Telegram',
    addressTitle: '📥 Ваша адреса TON',
    addressNote: 'Натисніть на адресу, щоб скопіювати. Адреси інших мереж — у гаманці, на екрані «Отримати».',
    addressNone: 'Адреса з’явиться тут, коли ви один раз відкриєте гаманець у Telegram. А поки візьміть її в гаманці на екрані «Отримати».',
    rewardsTitle: '🏆 Нагороди в $CRU',
    rewardsPoints: 'Бали CRU: {points}',
    rewardsVerified: 'Телефон: підтверджено ✅',
    rewardsNotVerified: 'Телефон: не підтверджено. Натисніть кнопку нижче, щоб підтвердити (зберігається лише хеш із сіллю).',
    rewardsQuests: 'Це бали на сервері: за телефон, запрошення й щоденну відмітку в гаманці. Завдання всередині гаманця поки рахуються на вашому пристрої.',
    supportPrompt: '💬 Напишіть запитання одним повідомленням. Менеджер відповість у цьому чаті.',
    supportPlaceholder: 'Ваше запитання',
    supportSent: '✅ Надіслано менеджеру. Відповідь прийде сюди.',
    supportOff: 'Чат підтримки ще не підключено. Спробуйте пізніше.',
    supportReply: '💬 Менеджер:',
    cancelled: 'Скасовано.',
    guideButton: '📄 Посібник і правила (PDF, англ.)',
    cruNote: '$CRU — службовий токен Cruoto в мережі TON: знижки на комісії та VIP-теми. Токен ще не запущено. Бали CRU нараховуються за завдання й запрошення. Бали не гроші й не інвестиція.',
  },
  es: {
    buttons: { wallet: '👛 Cartera', invite: '🤝 Invitar amigos', address: '📥 Mi dirección', rewards: '🏆 Recompensas', support: '💬 Contactar a un gestor', help: '❓ Ayuda', back: '⬅️ Atrás', cancel: '✖️ Cancelar' },
    hint: 'Elige una acción con los botones de abajo.',
    inviteTitle: '🤝 Invitar amigos',
    inviteStats: 'Invitados: {invited}. Confirmaron su teléfono: {verified}.',
    inviteHow: 'Envía tu enlace personal a un amigo. La invitación cuenta cuando tu amigo abre el bot y confirma su teléfono.',
    shareButton: '📤 Compartir enlace',
    shareText: 'Cruoto: una cartera de autocustodia dentro de Telegram',
    addressTitle: '📥 Tu dirección TON',
    addressNote: 'Toca la dirección para copiarla. Las direcciones de otras redes están en la cartera, en la pantalla Recibir.',
    addressNone: 'Tu dirección aparecerá aquí cuando abras la cartera en Telegram una vez. Mientras tanto, usa la pantalla Recibir de la cartera.',
    rewardsTitle: '🏆 Recompensas en $CRU',
    rewardsPoints: 'Puntos CRU: {points}',
    rewardsVerified: 'Teléfono: confirmado ✅',
    rewardsNotVerified: 'Teléfono: sin confirmar. Pulsa el botón de abajo para confirmarlo (solo se guarda un hash con sal).',
    rewardsQuests: 'Son los puntos del servidor: por el teléfono, las invitaciones y el registro diario en la cartera. Las misiones dentro de la cartera se cuentan por ahora en tu dispositivo.',
    supportPrompt: '💬 Escribe tu pregunta en un solo mensaje. Un gestor te responderá en este chat.',
    supportPlaceholder: 'Tu pregunta',
    supportSent: '✅ Enviado al gestor. La respuesta llegará aquí.',
    supportOff: 'El chat de soporte aún no está conectado. Inténtalo más tarde.',
    supportReply: '💬 Gestor:',
    cancelled: 'Cancelado.',
    guideButton: '📄 Guía y políticas (PDF, inglés)',
    cruNote: '$CRU es el token de utilidad de Cruoto en TON: comisiones más bajas y temas VIP. El token aún no se ha lanzado. Los puntos CRU se obtienen con misiones e invitaciones. Los puntos no son dinero ni una inversión.',
  },
  de: {
    buttons: { wallet: '👛 Wallet', invite: '🤝 Freunde einladen', address: '📥 Meine Adresse', rewards: '🏆 Prämien', support: '💬 Manager kontaktieren', help: '❓ Hilfe', back: '⬅️ Zurück', cancel: '✖️ Abbrechen' },
    hint: 'Wähle eine Aktion mit den Schaltflächen unten.',
    inviteTitle: '🤝 Freunde einladen',
    inviteStats: 'Eingeladen: {invited}. Telefon bestätigt: {verified}.',
    inviteHow: 'Schicke deinen persönlichen Link an einen Freund. Die Einladung zählt, sobald er den Bot öffnet und sein Telefon bestätigt.',
    shareButton: '📤 Link teilen',
    shareText: 'Cruoto: eine selbstverwahrte Wallet direkt in Telegram',
    addressTitle: '📥 Deine TON-Adresse',
    addressNote: 'Tippe auf die Adresse, um sie zu kopieren. Adressen anderer Netzwerke findest du in der Wallet unter Empfangen.',
    addressNone: 'Deine Adresse erscheint hier, sobald du die Wallet einmal in Telegram öffnest. Bis dahin nutze den Bildschirm Empfangen in der Wallet.',
    rewardsTitle: '🏆 Prämien in $CRU',
    rewardsPoints: 'CRU-Punkte: {points}',
    rewardsVerified: 'Telefon: bestätigt ✅',
    rewardsNotVerified: 'Telefon: nicht bestätigt. Tippe unten auf die Schaltfläche, um es zu bestätigen (gespeichert wird nur ein gesalzener Hash).',
    rewardsQuests: 'Das sind Serverpunkte: für das Telefon, Einladungen und den täglichen Check-in in der Wallet. Aufgaben in der Wallet werden vorerst auf deinem Gerät gezählt.',
    supportPrompt: '💬 Schreibe deine Frage in einer Nachricht. Ein Manager antwortet in diesem Chat.',
    supportPlaceholder: 'Deine Frage',
    supportSent: '✅ An den Manager gesendet. Die Antwort kommt hier an.',
    supportOff: 'Der Support-Chat ist noch nicht verbunden. Bitte versuche es später.',
    supportReply: '💬 Manager:',
    cancelled: 'Abgebrochen.',
    guideButton: '📄 Anleitung und Richtlinien (PDF, Englisch)',
    cruNote: '$CRU ist der Utility-Token von Cruoto auf TON: niedrigere Gebühren und VIP-Themes. Der Token ist noch nicht gestartet. CRU-Punkte gibt es für Aufgaben und Einladungen. Punkte sind kein Geld und keine Investition.',
  },
  fr: {
    buttons: { wallet: '👛 Portefeuille', invite: '🤝 Inviter des amis', address: '📥 Mon adresse', rewards: '🏆 Récompenses', support: '💬 Contacter un conseiller', help: '❓ Aide', back: '⬅️ Retour', cancel: '✖️ Annuler' },
    hint: 'Choisissez une action avec les boutons ci-dessous.',
    inviteTitle: '🤝 Inviter des amis',
    inviteStats: 'Invités : {invited}. Téléphone confirmé : {verified}.',
    inviteHow: 'Envoyez votre lien personnel à un ami. L’invitation compte quand votre ami ouvre le bot et confirme son téléphone.',
    shareButton: '📤 Partager le lien',
    shareText: 'Cruoto : un portefeuille en auto-garde dans Telegram',
    addressTitle: '📥 Votre adresse TON',
    addressNote: 'Touchez l’adresse pour la copier. Les adresses des autres réseaux sont dans le portefeuille, écran Recevoir.',
    addressNone: 'Votre adresse apparaîtra ici après la première ouverture du portefeuille dans Telegram. En attendant, utilisez l’écran Recevoir du portefeuille.',
    rewardsTitle: '🏆 Récompenses en $CRU',
    rewardsPoints: 'Points CRU : {points}',
    rewardsVerified: 'Téléphone : confirmé ✅',
    rewardsNotVerified: 'Téléphone : non confirmé. Touchez le bouton ci-dessous pour le confirmer (seul un hachage salé est conservé).',
    rewardsQuests: 'Ce sont les points du serveur : pour le téléphone, les invitations et le pointage quotidien dans le portefeuille. Les quêtes du portefeuille sont pour l’instant comptées sur votre appareil.',
    supportPrompt: '💬 Écrivez votre question en un seul message. Un conseiller répondra dans ce chat.',
    supportPlaceholder: 'Votre question',
    supportSent: '✅ Envoyé au conseiller. La réponse arrivera ici.',
    supportOff: 'Le chat d’assistance n’est pas encore connecté. Réessayez plus tard.',
    supportReply: '💬 Conseiller :',
    cancelled: 'Annulé.',
    guideButton: '📄 Guide et politiques (PDF, anglais)',
    cruNote: '$CRU est le jeton utilitaire de Cruoto sur TON : frais réduits et thèmes VIP. Le jeton n’est pas encore lancé. Les points CRU s’obtiennent avec les quêtes et les invitations. Les points ne sont ni de l’argent ni un investissement.',
  },
  th: {
    buttons: { wallet: '👛 กระเป๋า', invite: '🤝 ชวนเพื่อน', address: '📥 ที่อยู่ของฉัน', rewards: '🏆 รางวัล', support: '💬 ติดต่อผู้จัดการ', help: '❓ ช่วยเหลือ', back: '⬅️ กลับ', cancel: '✖️ ยกเลิก' },
    hint: 'เลือกคำสั่งจากปุ่มด้านล่าง',
    inviteTitle: '🤝 ชวนเพื่อน',
    inviteStats: 'ชวนแล้ว: {invited} ยืนยันเบอร์โทรแล้ว: {verified}',
    inviteHow: 'ส่งลิงก์ส่วนตัวของคุณให้เพื่อน คำเชิญจะนับเมื่อเพื่อนเปิดบอทและยืนยันเบอร์โทร',
    shareButton: '📤 แชร์ลิงก์',
    shareText: 'Cruoto กระเป๋าแบบดูแลเองใน Telegram',
    addressTitle: '📥 ที่อยู่ TON ของคุณ',
    addressNote: 'แตะที่อยู่เพื่อคัดลอก ที่อยู่ของเครือข่ายอื่นอยู่ในกระเป๋า หน้ารับ',
    addressNone: 'ที่อยู่จะแสดงที่นี่หลังจากคุณเปิดกระเป๋าใน Telegram หนึ่งครั้ง ระหว่างนี้ใช้หน้ารับในกระเป๋า',
    rewardsTitle: '🏆 รางวัลเป็น $CRU',
    rewardsPoints: 'คะแนน CRU: {points}',
    rewardsVerified: 'เบอร์โทร: ยืนยันแล้ว ✅',
    rewardsNotVerified: 'เบอร์โทร: ยังไม่ยืนยัน กดปุ่มด้านล่างเพื่อยืนยัน (เก็บเฉพาะค่าแฮชแบบใส่เกลือ)',
    rewardsQuests: 'นี่คือคะแนนบนเซิร์ฟเวอร์: จากเบอร์โทร การชวนเพื่อน และการเช็กอินรายวันในกระเป๋า ภารกิจในกระเป๋าตอนนี้นับในอุปกรณ์ของคุณ',
    supportPrompt: '💬 พิมพ์คำถามในข้อความเดียว ผู้จัดการจะตอบในแชทนี้',
    supportPlaceholder: 'คำถามของคุณ',
    supportSent: '✅ ส่งถึงผู้จัดการแล้ว คำตอบจะมาที่นี่',
    supportOff: 'ยังไม่ได้เชื่อมต่อแชทช่วยเหลือ โปรดลองใหม่ภายหลัง',
    supportReply: '💬 ผู้จัดการ:',
    cancelled: 'ยกเลิกแล้ว',
    guideButton: '📄 คู่มือและนโยบาย (PDF ภาษาอังกฤษ)',
    cruNote: '$CRU คือโทเคนอรรถประโยชน์ของ Cruoto บน TON: ค่าธรรมเนียมต่ำลงและธีม VIP โทเคนยังไม่เปิดตัว คะแนน CRU ได้จากภารกิจและการชวนเพื่อน คะแนนไม่ใช่เงินและไม่ใช่การลงทุน',
  },
};

const ACTIONS: MenuAction[] = ['wallet', 'invite', 'address', 'rewards', 'support', 'help', 'back', 'cancel'];

/** Maps a button label of any language back to its action. */
export function findMenuAction(text: string): MenuAction | null {
  const t = text.trim();
  for (const m of Object.values(MENU)) for (const a of ACTIONS) if (m.buttons[a] === t) return a;
  return null;
}

/** True when a message is a reply to the bot's support prompt (in any language). */
export function isSupportPrompt(text: string | undefined): boolean {
  return !!text && Object.values(MENU).some((m) => text === m.supportPrompt);
}

export function mainKeyboard(lang: Lang) {
  const b = MENU[lang].buttons;
  return {
    reply_markup: {
      keyboard: [
        [{ text: b.wallet }, { text: b.invite }],
        [{ text: b.address }, { text: b.rewards }],
        [{ text: b.support }, { text: b.help }],
      ],
      resize_keyboard: true,
      is_persistent: true,
    },
  };
}

/** Relayed support messages carry the sender's ID as a tag so the manager's reply can be routed back. */
export const supportTag = (userId: number) => `#u${userId}`;
export function parseSupportTag(text: string | undefined): number | null {
  const m = /#u(\d{1,15})\b/.exec(text ?? '');
  return m ? Number(m[1]) : null;
}
