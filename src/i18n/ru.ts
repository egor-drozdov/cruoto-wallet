import type { TranslationDict } from './en';

export const ru: TranslationDict = {
  // Navigation
  'nav.wallet': 'Кошелёк',
  'nav.swap': 'Обмен',
  'nav.earn': 'Доход',
  'nav.bonuses': 'Бонусы',

  // Header & Shell
  'header.brand': 'Cruoto',
  'header.exploreMode': 'Обзор',
  'header.accountsControls': 'Аккаунты и настройки',
  'header.appearance': 'Оформление',
  'header.hdAccounts': 'HD-аккаунты (TON W5 + EVM)',
  'header.createOrImport': 'Создать или импортировать',
  'header.lockLocalVault': 'Заблокировать хранилище',
  'desktop.bestInTelegram': 'Удобнее всего в Telegram',
  'desktop.openInTelegram': 'Открыть в Telegram',
  'sw.newVersion': 'Доступна новая версия',
  'sw.reload': 'Обновить',

  // Wallet Tab
  'wallet.market': 'Рынок',
  'wallet.exploreHeadline1': 'Осмотритесь.',
  'wallet.exploreHeadline2': 'Аккаунт не нужен.',
  'wallet.ctaTitle': 'Создайте или импортируйте кошелёк за 10 секунд',
  'wallet.ctaRewardPreLaunch': '+50 $CRU за квест · начислится после запуска токена',
  'wallet.ctaRewardLive': '+50 $CRU награда за квест',
  'wallet.getStarted': 'Начать',
  'wallet.totalBalance': 'Общий баланс',
  'wallet.pricesStale': 'Цены устарели · последние известные',
  'wallet.networkUnavailable': 'Сеть недоступна · последние данные',
  'wallet.send': 'Отправить',
  'wallet.receive': 'Получить',
  'wallet.swap': 'Обмен',
  'wallet.tools': 'Сервисы',
  'wallet.less': 'Скрыть',
  'wallet.tabTokens': 'Токены',
  'wallet.tabNfts': 'NFT и подарки',
  'wallet.tabWhales': 'Киты',
  'wallet.recentActivity': 'Последняя активность',
  'wallet.noActivity': 'Транзакций пока нет',
  'wallet.noNfts': 'NFT и подарков пока нет',
  'wallet.noWhales': 'Отслеживаемых адресов нет',

  // Swap Tab
  'swap.title': 'Обмен',
  'swap.modeInstant': 'Быстро',
  'swap.modeBridge': 'Кросс-чейн',
  'swap.modeLimit': 'Лимит',
  'swap.modeDust': 'Пыль',
  'swap.youSend': 'Отдаёте',
  'swap.youGet': 'Получаете',
  'swap.quoteUnavailable': 'Котировка недоступна · ориентир',
  'swap.createWalletPrompt': 'Создайте кошелёк для обмена',
  'swap.createWalletBtn': 'Создать кошелёк',
  'swap.slippageGuard': 'Защита проскальзывания (0.5%)',

  // Earn Tab
  'earn.title': 'Доход',
  'earn.disclaimer':
    'Показатели APY являются историческими и переменными. Они не гарантированы. Протоколы сторонние и не аудируются Cruoto.',
  'earn.savingsGoals': 'Цели накоплений',
  'earn.newGoal': 'Новая цель',
  'earn.compareAll': 'Сравнить все 11',
  'earn.openProtocol': 'Открыть протокол',
  'earn.thirdPartyWarning': 'Сторонний протокол. Cruoto не управляет им и не проводит его аудит.',
  'earn.sourceStatic': 'Источник: статичная оценка · справочные данные',

  // Bonuses Tab
  'bonuses.title': 'Бонусы',
  'bonuses.balanceLabel': 'Баланс $CRU',
  'bonuses.preLaunch': 'Pre-Launch',
  'bonuses.liveToken': 'Live TEP-74',
  'bonuses.calculatorTitle': 'Калькулятор скидки на комиссию',
  'bonuses.calculatorDisclaimer':
    'Оценка на основе введённого объёма. Фактическая экономия зависит от использования. Не является доходностью или инвестицией.',
  'bonuses.referralTitle': 'Ваша реферальная ссылка',
  'bonuses.linkCopied': 'Ссылка скопирована',
  'bonuses.questsTitle': 'Квесты',
  'bonuses.unlockedNotStarted': 'Не начато',
  'bonuses.topHolders': 'Топ держателей $CRU',
  'bonuses.verifiedEcosystem': 'Проверенная экосистема',

  // Settings Modal
  'settings.title': 'Настройки',
  'settings.themeDisplay': 'Тема и отображение',
  'settings.clientSideTitle': 'Клиентская архитектура',
  'settings.clientSideSub': 'Без бэкенда. Ключи не покидают устройство.',
  'settings.offlineBruteForceNote':
    'Важно: тот, кто скопирует зашифрованное хранилище из localStorage, сможет перебирать пароль офлайн. Длинный пароль (от 8 символов) значительно надёжнее короткого PIN.',
  'settings.strengthenTitle': 'Усилить PIN / пароль',
  'settings.publicRpc': 'Публичный пул RPC',
  'settings.exportBackup': 'Экспорт .cruoto',
  'settings.clearAllData': 'Очистить все данные',
  'settings.clearWarning':
    'Это навсегда удалит зашифрованный кошелёк с этого устройства. Без секретной фразы восстановить средства невозможно.',
  'settings.typeDelete': 'Введите DELETE для подтверждения',
};
