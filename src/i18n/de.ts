import type { PartialDict } from './en';

export const de: PartialDict = {
  'nav.wallet': 'Wallet',
  'nav.swap': 'Tausch',
  'nav.earn': 'Verdienen',
  'nav.bonuses': 'Boni',

  'header.brand': 'Cruoto',
  'header.exploreMode': 'Erkundungsmodus',
  'header.accountsControls': 'Konten und Steuerung',
  'header.appearance': 'Darstellung',
  'header.hdAccounts': 'HD-Konten (TON W5 + EVM)',
  'header.createOrImport': 'Wallet erstellen oder importieren',
  'header.lockLocalVault': 'Lokalen Tresor sperren',
  'desktop.bestInTelegram': 'Am besten in Telegram',
  'desktop.openInTelegram': 'In Telegram öffnen',
  'sw.newVersion': 'Neue Version verfügbar',
  'sw.reload': 'Neu laden',

  'wallet.market': 'Markt',
  'wallet.exploreHeadline1': 'Schau dich um.',
  'wallet.exploreHeadline2': 'Kein Konto nötig.',
  'wallet.ctaTitle': 'Wallet in 10 Sekunden erstellen oder importieren',
  'wallet.ctaRewardPreLaunch': '+50 $CRU Quest-Belohnung · wird nach dem Token-Start gutgeschrieben',
  'wallet.ctaRewardLive': '+50 $CRU Quest-Belohnung',
  'wallet.getStarted': 'Loslegen',
  'wallet.totalBalance': 'Gesamtguthaben',
  'wallet.pricesStale': 'Preise veraltet · zuletzt bekannt',
  'wallet.networkUnavailable': 'Netzwerk nicht erreichbar · letzte Daten',
  'wallet.send': 'Senden',
  'wallet.receive': 'Empfangen',
  'wallet.swap': 'Tauschen',
  'wallet.tools': 'Werkzeuge',
  'wallet.less': 'Weniger',
  'wallet.tabTokens': 'Token',
  'wallet.tabNfts': 'NFTs und Geschenke',
  'wallet.tabWhales': 'Wale',
  'wallet.recentActivity': 'Letzte Aktivität',
  'wallet.noActivity': 'Noch keine Aktivität',
  'wallet.noNfts': 'Noch keine NFTs oder Geschenke',
  'wallet.noWhales': 'Keine Wale verfolgt',

  'swap.title': 'Tausch',
  'swap.modeInstant': 'Sofort',
  'swap.modeBridge': 'Netzwerkübergreifend',
  'swap.modeLimit': 'Limit',
  'swap.modeDust': 'Staub',
  'swap.youSend': 'Du sendest',
  'swap.youGet': 'Du erhältst',
  'swap.quoteUnavailable': 'Kurs nicht verfügbar · Richtwert',
  'swap.createWalletPrompt': 'Erstelle eine Wallet zum Tauschen',
  'swap.createWalletBtn': 'Wallet erstellen',
  'swap.slippageGuard': 'Slippage-Schutz (0,5 %)',

  'earn.title': 'Verdienen',
  'earn.disclaimer':
    'APY-Angaben sind historisch und schwankend. Sie sind nicht garantiert. Die Protokolle stammen von Dritten und werden von Cruoto nicht geprüft.',
  'earn.savingsGoals': 'Sparziele',
  'earn.newGoal': 'Neues Ziel',
  'earn.compareAll': 'Alle 11 vergleichen',
  'earn.openProtocol': 'Protokoll öffnen',
  'earn.thirdPartyWarning': 'Protokoll eines Dritten. Cruoto verwaltet oder prüft es nicht.',
  'earn.sourceStatic': 'Quelle: statische Schätzung · Referenzwerte',

  'bonuses.title': 'Boni',
  'bonuses.balanceLabel': '$CRU-Guthaben',
  'bonuses.preLaunch': 'Pre-Launch',
  'bonuses.liveToken': 'Live TEP-74',
  'bonuses.calculatorTitle': 'Gebührenrabatt-Rechner',
  'bonuses.calculatorDisclaimer':
    'Schätzung auf Basis deines eingegebenen Volumens. Die tatsächliche Ersparnis hängt von der Nutzung ab. Keine Rendite und keine Anlage.',
  'bonuses.referralTitle': 'Dein Empfehlungslink',
  'bonuses.linkCopied': 'Link kopiert',
  'bonuses.questsTitle': 'Quests',
  'bonuses.unlockedNotStarted': 'Nicht gestartet',
  'bonuses.topHolders': 'Top-$CRU-Halter',
  'bonuses.verifiedEcosystem': 'Verifiziertes Ökosystem',

  'settings.title': 'Einstellungen',
  'settings.themeDisplay': 'Design und Anzeige',
  'settings.clientSideTitle': 'Client-seitige Architektur',
  'settings.clientSideSub': 'Kein Backend. Schlüssel verlassen dieses Gerät nie.',
  'settings.offlineBruteForceNote':
    'Hinweis: Wer den verschlüsselten Tresor aus localStorage kopiert, kann offline Passwörter durchprobieren. Ein langes Passwort (8+ Zeichen) ist deutlich sicherer als eine kurze PIN.',
  'settings.strengthenTitle': 'PIN / Passwort stärken',
  'settings.publicRpc': 'Öffentlicher RPC-Pool',
  'settings.exportBackup': '.cruoto exportieren',
  'settings.clearAllData': 'Alle Daten löschen',
  'settings.clearWarning':
    'Dadurch wird die verschlüsselte Wallet dauerhaft von diesem Gerät gelöscht. Ohne deine Wiederherstellungsphrase lassen sich die Guthaben nicht wiederherstellen.',
  'settings.typeDelete': 'Zur Bestätigung DELETE eingeben',

  'common.next': 'Weiter',
  'common.back': 'Zurück',
  'common.skip': 'Überspringen',
  'common.done': 'Fertig',
  'common.gotIt': 'Verstanden',
  'common.close': 'Schließen',
  'common.guide': 'Anleitung',

  'onb.s1.title': 'Deine Schlüssel, dein Geld',
  'onb.s1.body':
    'Cruoto ist eine selbstverwahrte Wallet. Deine geheime Wiederherstellungsphrase entsteht auf diesem Gerät und bleibt hier. Wir sehen sie nie und können nicht auf dein Geld zugreifen.',
  'onb.s2.title': 'Keine Server, keine Konten',
  'onb.s2.body':
    'Es gibt keine Registrierung, keine E-Mail und keine Datenbank. Die App läuft im Browser oder in Telegram und spricht direkt mit öffentlichen Blockchains.',
  'onb.s3.title': 'Eine Phrase, viele Netzwerke',
  'onb.s3.body':
    'Eine Phrase aus 12 oder 24 Wörtern liefert dir Adressen in TON, Ethereum, Base und Arbitrum. TON und EVM sind zwei verschiedene Blockchain-Familien, Cruoto verwaltet beide.',
  'onb.s4.title': 'Tauschen, senden, verdienen',
  'onb.s4.body':
    'Tausche Token, sende Krypto an jede Adresse oder per Geschenklink und vergleiche Renditen von Drittprotokollen. Alles in vier Tabs.',
  'onb.s5.title': '$CRU-Belohnungen',
  'onb.s5.body':
    'Mit $CRU sinken deine Gebühren und Boni werden freigeschaltet. Der Token ist noch nicht gestartet, daher ist alles mit Preview eine Demo.',
  'onb.cta': 'App erkunden',
  'onb.replay': 'Einführung erneut zeigen',

  'wallet.exploreSub':
    'Sieh dir Live-Preise an und probiere die App aus. Eine Wallet ist in etwa 10 Sekunden erstellt.',
  'wallet.explore.f1.title': 'Live-Märkte',
  'wallet.explore.f1.body': 'Tippe auf eine Münze für das Chart und teste Paper-Trading mit virtuellem Geld.',
  'wallet.explore.f2.title': 'Lerne nebenbei',
  'wallet.explore.f2.body': 'Jeder Tab hat eine kurze Anleitung. Tippe jederzeit auf Anleitung.',
  'wallet.explore.f3.title': 'Erstellen, wenn du bereit bist',
  'wallet.explore.f3.body': 'Keine E-Mail, keine Telefonnummer. Deine Wallet wird auf diesem Gerät verschlüsselt.',

  'theme.locked': 'Die Designs VIP Gold und Cyber Neon werden ab {n} $CRU freigeschaltet (Stufe {tier}).',

  'lang.title': 'Sprache',
  'settings.language': 'Sprache',
  'settings.showIntro': 'Einführung erneut zeigen',

  'arch.keys.title': 'Schlüssel bleiben auf deinem Gerät',
  'arch.keys.body':
    'Deine Wiederherstellungsphrase wird mit AES-256-GCM verschlüsselt (Schlüssel per PBKDF2 abgeleitet) und in diesem Browser gespeichert. Sie wird nie hochgeladen.',
  'arch.data.title': 'Keine Cruoto-Server',
  'arch.data.body':
    'Cruoto betreibt keine Datenbank, keine Analyse und keine Protokolle. Die App besteht aus statischen Dateien, die GitHub Pages ausliefert.',
  'arch.third.title': 'Öffentliche Dienste, die dein Gerät kontaktiert',
  'arch.third.body':
    'Dein Browser ruft öffentliche APIs direkt auf: TON- und EVM-Knoten, CoinGecko-Preise, STON.fi-Kurse und GoPlus-Sicherheitsprüfungen. Diese Anbieter sehen deine IP-Adresse und die öffentlichen Adressen, die du abfragst.',
  'arch.bot.title': 'Telegram-Bot',
  'arch.bot.body':
    'Der Bot antwortet nur auf /start mit einem Button, der die App öffnet. Er speichert nichts und führt keine Protokolle.',
  'arch.local.title': 'Unverschlüsselt auf diesem Gerät gespeichert',
  'arch.local.body':
    'Einstellungen, Adressbuch, Bezeichnungen beobachteter Adressen und der Transaktions-Cache liegen unverschlüsselt im localStorage. Nur die Wiederherstellungsphrase ist verschlüsselt.',
  'arch.verify': 'Nicht glauben, prüfen: Der gesamte Quellcode ist auf GitHub offen.',

  'settings.explain.export':
    'Eine Sicherungsdatei deiner Wallet, mit eigenem Passwort geschützt. Damit stellst du die Wallet auf einem anderen Gerät wieder her. Bewahre sie so sicher auf wie deine Wiederherstellungsphrase.',
  'settings.explain.revoke':
    'Wenn du eine dApp auf Ethereum, Base oder Arbitrum nutzt, kannst du ihr erlauben, deine Token auszugeben. Revoke.cash zeigt diese Berechtigungen und lässt dich sie widerrufen.',
  'settings.explain.tonviewer':
    'Eine öffentliche Website, auf der du jede TON-Adresse oder Transaktion nachschlagen kannst. Praktisch, um den Eingang einer Überweisung zu prüfen.',
  'settings.explain.license':
    'MIT ist eine freie Open-Source-Lizenz. Jeder darf den Code lesen, kopieren und weiterverwenden. Die Software wird ohne Gewährleistung bereitgestellt.',
  'settings.explain.rpc':
    'RPC-Knoten sind die öffentlichen Server, bei denen deine Wallet Guthaben abfragt und über die sie Transaktionen sendet. Fällt einer aus, wechselt die Wallet zum nächsten.',

  'mn.write': 'Schreibe diese {n} Wörter auf',
  'mn.warnTitle': 'Das ist die einzige Möglichkeit, deine Wallet wiederherzustellen',
  'mn.warn1':
    'Schreibe die Wörter in genau dieser Reihenfolge auf Papier. Mache keinen Screenshot und speichere sie nicht in Notizen, Chats oder der Cloud.',
  'mn.warn2': 'Wer diese Wörter kennt, kann dein gesamtes Guthaben an sich nehmen.',
  'mn.warn3':
    'Cruoto kann sie nicht wiederherstellen. Verlierst du sie zusammen mit deinem Gerät, ist das Guthaben für immer weg.',
  'mn.confirm': 'Ich habe die Wörter aufgeschrieben und sicher aufbewahrt',

  'guide.step': 'Schritt {n} von {m}',
  'guide.wallet.1.t': 'Dein Guthaben',
  'guide.wallet.1.b':
    'Die obere Karte zeigt den Gesamtwert von allem, was du in allen Netzwerken hältst. Die Preise stammen von CoinGecko und können eine Minute verzögert sein.',
  'guide.wallet.2.t': 'Senden und empfangen',
  'guide.wallet.2.b':
    'Empfangen zeigt deine Adresse und einen QR-Code. Wähle vor dem Senden das richtige Netzwerk: Eine TON-Adresse funktioniert nur in TON, eine 0x-Adresse in Ethereum, Base und Arbitrum. Ein falsches Netzwerk kann zum Verlust führen.',
  'guide.wallet.3.t': 'TON und EVM einfach erklärt',
  'guide.wallet.3.b':
    'TON ist die Blockchain rund um Telegram, ihre Adressen beginnen mit UQ oder EQ. EVM ist eine Familie von Netzwerken (Ethereum, Base, Arbitrum) mit einer gemeinsamen 0x-Adresse. Eine Wiederherstellungsphrase steuert beide.',
  'guide.swap.1.t': 'Zwei Token wählen',
  'guide.swap.1.b':
    'Wähle, womit du zahlst und was du erhalten willst. Der Kurs ist ein Live-Kurs, wenn verfügbar, sonst eine Richtschätzung.',
  'guide.swap.2.t': 'Vier Modi',
  'guide.swap.2.b':
    'Sofort tauscht innerhalb eines Netzwerks. Netzwerkübergreifend bewegt Wert zwischen Netzwerken. Limit wartet auf deinen Preis. Staub wandelt Kleinstbeträge in $CRU um.',
  'guide.swap.3.t': 'Vor dem Bestätigen prüfen',
  'guide.swap.3.b':
    'Slippage ist die Preisabweichung, die du während der Verarbeitung akzeptierst. Die Gebühr wird vor der Bestätigung angezeigt. Preview bedeutet, dass kein echtes Geld bewegt wird.',
  'guide.earn.1.t': 'Protokolle vergleichen',
  'guide.earn.1.b':
    'Verdienen listet DeFi-Protokolle von Dritten mit ihrer historischen Rendite (APY). Der APY ändert sich ständig und ist nie garantiert.',
  'guide.earn.2.t': 'Sparziele',
  'guide.earn.2.b':
    'Lege ein Ziel an, um den Fortschritt zu einem Betrag zu verfolgen. Cruoto verwahrt nie dein Geld.',
  'guide.earn.3.t': 'Risiken kennen',
  'guide.earn.3.b':
    'Cruoto verwaltet oder prüft diese Protokolle nicht. Ein Fehler im Smart Contract kann zu Verlusten führen. Setze nur Beträge ein, deren Verlust du verkraften kannst.',
  'guide.bonuses.1.t': '$CRU-Guthaben und Stufen',
  'guide.bonuses.1.b':
    'Dein $CRU-Guthaben bestimmt deine Stufe. Höhere Stufen bedeuten niedrigere Gebühren. Vor dem Token-Start ist das Guthaben eine Vorschau.',
  'guide.bonuses.2.t': 'Quests und Empfehlungen',
  'guide.bonuses.2.b':
    'Erfülle Quests und lade Freunde ein, um $CRU zu verdienen. Belohnungen werden nach dem Token-Start gutgeschrieben.',
  'guide.bonuses.3.t': 'Gebührenrechner',
  'guide.bonuses.3.b':
    'Gib dein Monatsvolumen ein, um die geschätzte Gebühr je Stufe zu sehen. Es ist eine Schätzung, kein Versprechen.',
};
