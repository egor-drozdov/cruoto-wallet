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

  // Common
  'common.next': 'Далее',
  'common.back': 'Назад',
  'common.skip': 'Пропустить',
  'common.done': 'Готово',
  'common.gotIt': 'Понятно',
  'common.close': 'Закрыть',
  'common.guide': 'Гайд',

  // Intro tour
  'onb.s1.title': 'Ваши ключи, ваши деньги',
  'onb.s1.body':
    'Cruoto это самохранимый кошелёк. Секретная фраза создаётся на вашем устройстве и остаётся только на нём. Мы её не видим и не можем получить доступ к вашим средствам.',
  'onb.s2.title': 'Без серверов и аккаунтов',
  'onb.s2.body':
    'Нет регистрации, почты и базы данных. Приложение работает в браузере или Telegram и обращается напрямую к публичным блокчейнам.',
  'onb.s3.title': 'Одна фраза, много сетей',
  'onb.s3.body':
    'Одна фраза из 12 или 24 слов даёт адреса в TON, Ethereum, Base и Arbitrum. TON и EVM это два разных семейства блокчейнов, Cruoto управляет обоими.',
  'onb.s4.title': 'Обмен, отправка, доход',
  'onb.s4.body':
    'Обменивайте токены, отправляйте крипту на любой адрес или по ссылке-подарку и сравнивайте доходность сторонних протоколов. Всё в четырёх вкладках.',
  'onb.s5.title': 'Награды в $CRU',
  'onb.s5.body':
    'Держите $CRU, чтобы снизить комиссии и открыть бонусы. Токен ещё не запущен, поэтому всё с пометкой Preview это демонстрация.',
  'onb.cta': 'Открыть приложение',
  'onb.replay': 'Показать вступление снова',

  // Explore hero
  'wallet.exploreSub':
    'Смотрите живые цены и пробуйте приложение. Создание кошелька занимает около 10 секунд.',
  'wallet.explore.f1.title': 'Живой рынок',
  'wallet.explore.f1.body': 'Нажмите на монету, чтобы увидеть график и попробовать виртуальную торговлю.',
  'wallet.explore.f2.title': 'Учитесь по ходу',
  'wallet.explore.f2.body': 'В каждой вкладке есть короткий гайд. Кнопка «Гайд» всегда под рукой.',
  'wallet.explore.f3.title': 'Создайте, когда готовы',
  'wallet.explore.f3.body': 'Без почты и телефона. Кошелёк шифруется на вашем устройстве.',

  // Theme lock
  'theme.locked': 'Темы VIP Gold и Cyber Neon открываются от {n} $CRU (уровень {tier}).',

  // Language
  'lang.title': 'Язык',
  'settings.language': 'Язык',
  'settings.showIntro': 'Показать вступление снова',

  // Architecture
  'arch.keys.title': 'Ключи остаются на устройстве',
  'arch.keys.body':
    'Секретная фраза шифруется AES-256-GCM (ключ получается через PBKDF2) и хранится в этом браузере. Она никуда не отправляется.',
  'arch.data.title': 'Нет серверов Cruoto',
  'arch.data.body':
    'У Cruoto нет базы данных, аналитики и логов. Приложение это статические файлы на GitHub Pages.',
  'arch.third.title': 'Публичные сервисы, к которым обращается устройство',
  'arch.third.body':
    'Браузер напрямую вызывает публичные API: узлы TON и EVM, цены CoinGecko, котировки STON.fi и проверки GoPlus. Эти сервисы видят ваш IP-адрес и публичные адреса, которые вы запрашиваете.',
  'arch.bot.title': 'Telegram-бот',
  'arch.bot.body':
    'Бот отвечает только на /start кнопкой, которая открывает приложение. Он ничего не хранит и не ведёт логов.',
  'arch.local.title': 'Хранится без шифрования на устройстве',
  'arch.local.body':
    'Настройки, адресная книга, метки наблюдаемых адресов и кэш транзакций лежат в localStorage без шифрования. Шифруется только секретная фраза.',
  'arch.verify': 'Не верьте на слово, проверяйте: весь исходный код открыт на GitHub.',

  // Settings explainers
  'settings.explain.export':
    'Файл-резервная копия кошелька со своим паролем. Нужен, чтобы восстановить кошелёк на другом устройстве. Храните его так же бережно, как секретную фразу.',
  'settings.explain.revoke':
    'Когда вы пользуетесь dApp в Ethereum, Base или Arbitrum, вы можете выдать ему право тратить ваши токены. Revoke.cash показывает такие разрешения и позволяет их отозвать.',
  'settings.explain.tonviewer':
    'Публичный сайт, где можно посмотреть любой адрес или транзакцию в TON. Удобно, чтобы убедиться, что перевод дошёл.',
  'settings.explain.license':
    'MIT это свободная открытая лицензия. Любой может читать, копировать и использовать код. Программа предоставляется как есть, без гарантий.',
  'settings.explain.rpc':
    'RPC-узлы это публичные серверы, у которых кошелёк запрашивает балансы и через которые отправляет транзакции. Если один недоступен, кошелёк переключается на следующий.',

  // Recovery phrase warning
  'mn.write': 'Запишите эти {n} слов',
  'mn.warnTitle': 'Это единственный способ восстановить кошелёк',
  'mn.warn1':
    'Запишите слова на бумаге в точном порядке. Не делайте скриншот и не сохраняйте их в заметках, чатах или облаке.',
  'mn.warn2': 'Любой, кто знает эти слова, может забрать все ваши средства.',
  'mn.warn3':
    'Cruoto не может их восстановить. Если вы потеряете слова вместе с устройством, средства пропадут навсегда.',
  'mn.confirm': 'Я записал(а) слова и храню их в надёжном месте',

  // Section guides
  'guide.step': 'Шаг {n} из {m}',
  'guide.wallet.1.t': 'Ваш баланс',
  'guide.wallet.1.b':
    'Верхняя карточка показывает общую стоимость всего, что у вас есть, во всех сетях. Цены берутся из CoinGecko и могут отставать на минуту.',
  'guide.wallet.2.t': 'Отправка и получение',
  'guide.wallet.2.b':
    'Раздел «Получить» показывает ваш адрес и QR-код. Перед отправкой выберите правильную сеть: адрес TON работает только в TON, адрес 0x работает в Ethereum, Base и Arbitrum. Неверная сеть может привести к потере средств.',
  'guide.wallet.3.t': 'TON и EVM простыми словами',
  'guide.wallet.3.b':
    'TON это блокчейн вокруг Telegram, его адреса начинаются с UQ или EQ. EVM это семейство сетей (Ethereum, Base, Arbitrum) с одним адресом 0x. Одна секретная фраза управляет обоими.',
  'guide.swap.1.t': 'Выберите два токена',
  'guide.swap.1.b':
    'Укажите, чем платите и что хотите получить. Курс это живая котировка, если она доступна, иначе ориентировочная оценка.',
  'guide.swap.2.t': 'Четыре режима',
  'guide.swap.2.b':
    'Быстрый обмен внутри одной сети. Кросс-чейн переводит стоимость между сетями. Лимит ждёт заданной цены. «Пыль» собирает мелкие остатки в $CRU.',
  'guide.swap.3.t': 'Проверьте перед подтверждением',
  'guide.swap.3.b':
    'Проскальзывание это допустимое изменение цены, пока сделка обрабатывается. Комиссия показана до подтверждения. Пометка Preview означает, что реальные средства не двигаются.',
  'guide.earn.1.t': 'Сравните протоколы',
  'guide.earn.1.b':
    'В «Доходе» собраны сторонние DeFi-протоколы с их исторической доходностью (APY). APY постоянно меняется и никогда не гарантируется.',
  'guide.earn.2.t': 'Цели накоплений',
  'guide.earn.2.b':
    'Создайте цель, чтобы следить за прогрессом к нужной сумме. Cruoto никогда не хранит ваши деньги.',
  'guide.earn.3.t': 'Знайте риски',
  'guide.earn.3.b':
    'Cruoto не управляет этими протоколами и не проводит их аудит. Ошибка в смарт-контракте может привести к потерям. Используйте только ту сумму, которую готовы потерять.',
  'guide.bonuses.1.t': 'Баланс $CRU и уровни',
  'guide.bonuses.1.b':
    'Баланс $CRU определяет ваш уровень. Чем выше уровень, тем ниже комиссии. Пока токен не запущен, баланс это превью.',
  'guide.bonuses.2.t': 'Квесты и рефералы',
  'guide.bonuses.2.b':
    'Выполняйте квесты и приглашайте друзей, чтобы получать $CRU. Награды начисляются после запуска токена.',
  'guide.bonuses.3.t': 'Калькулятор комиссий',
  'guide.bonuses.3.b':
    'Введите месячный объём и увидите ориентировочную комиссию для каждого уровня. Это оценка, а не обещание.',

  // Market list
  'wallet.allCoins': 'Все монеты',
  'wallet.showFewer': 'Свернуть',
  'wallet.searchCoins': 'Поиск монет',
  'wallet.noResults': 'Ничего не найдено',
  'wallet.soon': 'Скоро',
  'wallet.cruSoon': 'Ещё не запущен · нажмите, чтобы узнать больше',
  'wallet.indicativeRate': 'Ориентировочный курс',

  // Wallet status sheet
  'status.title': 'Статус кошелька',
  'status.live': 'В сети',
  'status.stale': 'Цены устарели',
  'status.offline': 'Нет связи',
  'status.connection': 'Подключение к сетям',
  'status.prices': 'Цены',
  'status.source': 'Источник: {src}',
  'status.updated': 'обновлено {ago} назад',
  'status.never': 'ещё нет',
  'status.fees': 'Комиссии сети',
  'status.feesBody': 'Газ Ethereum около {gwei} gwei. Перевод в TON стоит примерно ${ton}. Комиссии идут сети, а не Cruoto.',
  'status.gas.low': 'Низкие',
  'status.gas.normal': 'Средние',
  'status.gas.high': 'Высокие',
  'status.tier': 'Уровень комиссий',
  'status.tierBody': 'Комиссия интерфейса за обмен {pct}%. Чем больше $CRU, тем она ниже.',
  'status.openBonuses': 'Все уровни',
  'status.preview': 'Режим предпросмотра',
  'status.previewBody': '$CRU ещё не запущен. Балансы и награды с пометкой Preview это демонстрация до запуска.',
  'status.refresh': 'Обновить сейчас',

  // Receive
  'recv.title': 'Получить',
  'recv.standard': 'Обычный адрес',
  'recv.network': 'Сеть',
  'recv.copy': 'Копировать',
  'recv.share': 'Поделиться',
  'recv.copied': 'Адрес скопирован',
  'recv.viewExplorer': 'Открыть в обозревателе блоков',
  'recv.noAddress': 'Разблокируйте кошелёк, чтобы увидеть адрес. Адреса новых сетей появятся после следующей разблокировки.',
  'recv.onlyWarn': 'Отправляйте на этот адрес только активы сети {net}',
  'recv.note.ton': 'Подходит для TON, USDT в TON и других токенов TON. Начинается с UQ или EQ.',
  'recv.note.evm': 'Один адрес 0x работает в Ethereum, Base, Arbitrum, BNB Chain и Polygon. Выберите ту сеть, которую использует отправитель, неверная сеть может привести к потере средств.',
  'recv.note.tron': 'Для TRX и USDT в TRON (TRC20). Начинается с T.',
  'recv.note.btc': 'Адрес Bitcoin SegWit, начинается с bc1. Не отправляйте на него другие монеты.',

  // Send
  'send.title': 'Отправить',
  'send.howTitle': 'Как работает отправка',
  'send.how1': 'Выберите монету и сеть, в которой она находится. Одна и та же монета, например USDT, существует в нескольких сетях, и они не взаимозаменяемы.',
  'send.how2': 'Адрес получателя должен быть из той же сети. Адрес TON начинается с UQ или EQ, адрес EVM с 0x, TRON с T, Bitcoin с bc1.',
  'send.how3': 'Комиссия сети идёт сети, а не Cruoto. Оставьте немного монеты сети (TON, ETH, BNB, TRX), чтобы её оплатить.',
  'send.asset': 'Актив',
  'send.network': 'Сеть',
  'send.sameCoinHint': '{coin} существует в нескольких сетях. Выберите ту, которую использует получатель.',
  'send.chooseAsset': 'Выберите актив',
  'send.searchAssets': 'Поиск по названию или сети',
  'send.yourAssets': 'Ваши активы',
  'send.allAssets': 'Все активы',
  'send.to': 'Адрес получателя',
  'send.saveContact': 'Сохранить контакт',
  'send.saved': 'Сохранено в адресной книге',
  'send.detected': 'Определён адрес: {family}',
  'send.mismatchTitle': 'Неверная сеть для этого адреса',
  'send.mismatchBody': 'Похоже на адрес {detected}, но {asset} в сети {net} требует адрес {expected}. При отправке средства будут потеряны.',
  'send.switchTo': 'Переключить на {asset} в сети {net}',
  'send.amount': 'Сумма',
  'send.max': 'Максимум',
  'send.memo': 'Комментарий (необязательно)',
  'send.fee': 'Комиссия сети',
  'send.tonFeeNote': 'В TON комиссия оплачивается в TON (около 0.05 TON за перевод USDT). Оплата комиссии в USDT (gasless) запланирована.',
  'send.modeLive': 'Реальная отправка: транзакция будет подписана и отправлена в сеть',
  'send.modeSim': 'Симуляция: ничего не отправляется',
  'send.modeLiveShort': 'Реальная',
  'send.modeSimShort': 'Симуляция',
  'send.simNoFunds': 'Баланса не хватает на эту сумму, поэтому это будет только демонстрация.',
  'send.simTokenBeta': 'Переводы токенов в Beta и выключены. Включите их в Настройках, чтобы отправлять по-настоящему.',
  'send.simChainBeta': 'Отправка в TRON и Bitcoin в Beta и выключена. Включите её в Настройках, чтобы отправлять по-настоящему.',
  'send.simUnsupported': 'Этот актив пока нельзя отправить.',
  'send.openSettings': 'Открыть Настройки',
  'send.preSign': 'Проверьте перед подписью',
  'send.recipient': 'Получатель',
  'send.mode': 'Режим',
  'send.review': 'Проверить',
  'send.sign': 'Подписать и отправить',
  'send.runSim': 'Запустить симуляцию',
  'send.sending': 'Подписание и отправка...',
  'send.netDown': 'Сеть недоступна, отправка невозможна',
  'send.failed': 'Ошибка отправки',

  // Beta features
  'beta.title': 'Beta-функции',
  'beta.warn': 'Эти функции подписывают реальные транзакции, но ещё не проверены на реальных средствах. Сначала попробуйте на очень маленькой сумме. Если что-то пойдёт не так, вы можете потерять деньги.',
  'beta.tokens': 'Переводы токенов (USDT, USDC и другие)',
  'beta.chains': 'Отправка в TRON и Bitcoin',
  'beta.swaps': 'Реальные обмены (вместо предпросмотра)',
  'beta.on': 'Вкл',
  'beta.off': 'Выкл',
  'beta.confirm': 'Я понимаю, что это экспериментально и могу потерять отправленные средства.',
  'beta.enable': 'Включить',
  'beta.cancel': 'Отмена',
};
