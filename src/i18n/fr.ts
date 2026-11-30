import type { PartialDict } from './en';

export const fr: PartialDict = {
  'nav.wallet': 'Portefeuille',
  'nav.swap': 'Échange',
  'nav.earn': 'Gagner',
  'nav.bonuses': 'Bonus',

  'header.brand': 'Cruoto',
  'header.exploreMode': 'Mode découverte',
  'header.accountsControls': 'Comptes et contrôles',
  'header.appearance': 'Apparence',
  'header.hdAccounts': 'Comptes HD (TON W5 + EVM)',
  'header.createOrImport': 'Créer ou importer un portefeuille',
  'header.lockLocalVault': 'Verrouiller le coffre local',
  'desktop.bestInTelegram': 'Meilleure expérience dans Telegram',
  'desktop.openInTelegram': 'Ouvrir dans Telegram',
  'sw.newVersion': 'Nouvelle version disponible',
  'sw.reload': 'Recharger',

  'wallet.market': 'Marché',
  'wallet.exploreHeadline1': 'Jetez un œil.',
  'wallet.exploreHeadline2': 'Aucun compte requis.',
  'wallet.ctaTitle': 'Créez ou importez un portefeuille en 10 secondes',
  'wallet.ctaRewardPreLaunch': '+50 $CRU de récompense · crédités après le lancement du jeton',
  'wallet.ctaRewardLive': '+50 $CRU de récompense de quête',
  'wallet.getStarted': 'Commencer',
  'wallet.totalBalance': 'Solde total',
  'wallet.pricesStale': 'Prix périmés · derniers connus',
  'wallet.networkUnavailable': 'Réseau indisponible · dernières données',
  'wallet.send': 'Envoyer',
  'wallet.receive': 'Recevoir',
  'wallet.swap': 'Échanger',
  'wallet.tools': 'Outils',
  'wallet.less': 'Moins',
  'wallet.tabTokens': 'Jetons',
  'wallet.tabNfts': 'NFT et cadeaux',
  'wallet.tabWhales': 'Baleines',
  'wallet.recentActivity': 'Activité récente',
  'wallet.noActivity': 'Aucune activité pour le moment',
  'wallet.noNfts': 'Aucun NFT ni cadeau pour le moment',
  'wallet.noWhales': 'Aucune baleine suivie',

  'swap.title': 'Échange',
  'swap.modeInstant': 'Instantané',
  'swap.modeBridge': 'Inter-réseaux',
  'swap.modeLimit': 'Limite',
  'swap.modeDust': 'Poussière',
  'swap.youSend': 'Vous envoyez',
  'swap.youGet': 'Vous recevez',
  'swap.quoteUnavailable': 'Cotation indisponible · taux indicatif',
  'swap.createWalletPrompt': 'Créez un portefeuille pour échanger',
  'swap.createWalletBtn': 'Créer un portefeuille',
  'swap.slippageGuard': 'Protection contre le glissement (0,5 %)',

  'earn.title': 'Gagner',
  'earn.disclaimer':
    'Les chiffres d’APY sont historiques et variables. Ils ne sont pas garantis. Les protocoles sont tiers et non audités par Cruoto.',
  'earn.savingsGoals': 'Objectifs d’épargne',
  'earn.newGoal': 'Nouvel objectif',
  'earn.compareAll': 'Comparer les 11',
  'earn.openProtocol': 'Ouvrir le protocole',
  'earn.thirdPartyWarning': 'Protocole tiers. Cruoto ne le gère pas et ne l’audite pas.',
  'earn.sourceStatic': 'Source : estimation statique · données de référence',

  'bonuses.title': 'Bonus',
  'bonuses.balanceLabel': 'Solde $CRU',
  'bonuses.preLaunch': 'Pre-Launch',
  'bonuses.liveToken': 'Live TEP-74',
  'bonuses.calculatorTitle': 'Calculateur de remise sur les frais',
  'bonuses.calculatorDisclaimer':
    'Estimation selon le volume saisi. Les économies réelles dépendent de l’usage. Ce n’est ni un rendement ni un investissement.',
  'bonuses.referralTitle': 'Votre lien de parrainage',
  'bonuses.linkCopied': 'Lien copié',
  'bonuses.questsTitle': 'Quêtes',
  'bonuses.unlockedNotStarted': 'Non commencée',
  'bonuses.topHolders': 'Principaux détenteurs de $CRU',
  'bonuses.verifiedEcosystem': 'Écosystème vérifié',

  'settings.title': 'Paramètres',
  'settings.themeDisplay': 'Thème et affichage',
  'settings.clientSideTitle': 'Architecture côté client',
  'settings.clientSideSub': 'Aucun backend. Les clés ne quittent jamais cet appareil.',
  'settings.offlineBruteForceNote':
    'Important : quiconque extrait le coffre chiffré de localStorage peut tenter des mots de passe hors ligne. Un mot de passe long (8+ caractères) est bien plus sûr qu’un PIN court.',
  'settings.strengthenTitle': 'Renforcer le PIN / mot de passe',
  'settings.publicRpc': 'Pool RPC public',
  'settings.exportBackup': 'Exporter .cruoto',
  'settings.clearAllData': 'Effacer toutes les données',
  'settings.clearWarning':
    'Cela supprime définitivement le portefeuille chiffré de cet appareil. Sans votre phrase de récupération, les fonds ne peuvent pas être restaurés.',
  'settings.typeDelete': 'Saisissez DELETE pour confirmer',

  'common.next': 'Suivant',
  'common.back': 'Retour',
  'common.skip': 'Passer',
  'common.done': 'Terminé',
  'common.gotIt': 'Compris',
  'common.close': 'Fermer',
  'common.guide': 'Guide',

  'onb.s1.title': 'Vos clés, votre argent',
  'onb.s1.body':
    'Cruoto est un portefeuille en auto-garde. Votre phrase de récupération secrète est créée sur cet appareil et y reste. Nous ne la voyons jamais et ne pouvons pas accéder à vos fonds.',
  'onb.s2.title': 'Pas de serveurs, pas de comptes',
  'onb.s2.body':
    'Aucune inscription, aucun e-mail, aucune base de données. L’application fonctionne dans votre navigateur ou Telegram et parle directement aux blockchains publiques.',
  'onb.s3.title': 'Une phrase, plusieurs réseaux',
  'onb.s3.body':
    'Une phrase de 12 ou 24 mots vous donne des adresses sur TON, Ethereum, Base et Arbitrum. TON et EVM sont deux familles de blockchains différentes, et Cruoto gère les deux.',
  'onb.s4.title': 'Échanger, envoyer, gagner',
  'onb.s4.body':
    'Échangez des jetons, envoyez des cryptos à n’importe quelle adresse ou par lien cadeau, et comparez les rendements de protocoles tiers. Le tout en quatre onglets.',
  'onb.s5.title': 'Récompenses en $CRU',
  'onb.s5.body':
    'Détenir du $CRU réduit vos frais et débloque des bonus. Le jeton n’est pas encore lancé : tout ce qui est marqué Preview est une démonstration.',
  'onb.cta': 'Découvrir l’application',
  'onb.replay': 'Revoir l’introduction',

  'wallet.exploreSub':
    'Consultez les prix en direct et essayez l’application. Créer un portefeuille prend environ 10 secondes.',
  'wallet.explore.f1.title': 'Marchés en direct',
  'wallet.explore.f1.body': 'Touchez une pièce pour voir son graphique et essayer le trading fictif avec de l’argent virtuel.',
  'wallet.explore.f2.title': 'Apprenez en chemin',
  'wallet.explore.f2.body': 'Chaque onglet a un court guide. Touchez le bouton Guide à tout moment.',
  'wallet.explore.f3.title': 'Créez quand vous êtes prêt',
  'wallet.explore.f3.body': 'Pas d’e-mail ni de téléphone. Votre portefeuille est chiffré sur cet appareil.',

  'theme.locked': 'Les thèmes VIP Gold et Cyber Neon se débloquent à partir de {n} $CRU (niveau {tier}).',

  'lang.title': 'Langue',
  'settings.language': 'Langue',
  'settings.showIntro': 'Revoir l’introduction',

  'arch.keys.title': 'Les clés restent sur votre appareil',
  'arch.keys.body':
    'Votre phrase de récupération est chiffrée en AES-256-GCM (clé dérivée par PBKDF2) et enregistrée dans ce navigateur. Elle n’est jamais envoyée ailleurs.',
  'arch.data.title': 'Aucun serveur Cruoto',
  'arch.data.body':
    'Cruoto n’exploite ni base de données, ni analyse, ni journaux. L’application est un ensemble de fichiers statiques servis par GitHub Pages.',
  'arch.third.title': 'Services publics contactés par votre appareil',
  'arch.third.body':
    'Votre navigateur appelle directement des API publiques : nœuds TON et EVM, prix CoinGecko, cotations STON.fi et contrôles GoPlus. Ces fournisseurs voient votre adresse IP et les adresses publiques que vous consultez.',
  'arch.bot.title': 'Bot Telegram',
  'arch.bot.body':
    'Le bot répond uniquement à /start avec un bouton qui ouvre l’application. Il ne stocke rien et ne tient aucun journal.',
  'arch.local.title': 'Stocké sans chiffrement sur cet appareil',
  'arch.local.body':
    'Les paramètres, le carnet d’adresses, les libellés d’adresses suivies et le cache des transactions sont dans localStorage sans chiffrement. Seule la phrase de récupération est chiffrée.',
  'arch.verify': 'Ne faites pas confiance, vérifiez : tout le code source est ouvert sur GitHub.',

  'settings.explain.export':
    'Un fichier de sauvegarde de votre portefeuille, protégé par son propre mot de passe. Il permet de restaurer le portefeuille sur un autre appareil. Gardez-le aussi précieusement que votre phrase de récupération.',
  'settings.explain.revoke':
    'Quand vous utilisez une dApp sur Ethereum, Base ou Arbitrum, vous pouvez lui autoriser à dépenser vos jetons. Revoke.cash affiche ces autorisations et permet de les révoquer.',
  'settings.explain.tonviewer':
    'Un site public où consulter n’importe quelle adresse ou transaction TON. Pratique pour vérifier qu’un transfert est arrivé.',
  'settings.explain.license':
    'MIT est une licence libre open source. Chacun peut lire, copier et réutiliser le code. Le logiciel est fourni tel quel, sans garantie.',
  'settings.explain.rpc':
    'Les nœuds RPC sont les serveurs publics auxquels votre portefeuille demande les soldes et par lesquels il envoie les transactions. Si l’un tombe, le portefeuille passe au suivant.',

  'mn.write': 'Notez ces {n} mots',
  'mn.warnTitle': 'C’est le seul moyen de restaurer votre portefeuille',
  'mn.warn1':
    'Écrivez les mots sur papier, dans l’ordre exact. Ne faites pas de capture d’écran et ne les enregistrez pas dans des notes, des messageries ou le cloud.',
  'mn.warn2': 'Toute personne qui possède ces mots peut prendre tous vos fonds.',
  'mn.warn3':
    'Cruoto ne peut pas les récupérer. Si vous les perdez avec votre appareil, les fonds sont perdus à jamais.',
  'mn.confirm': 'J’ai noté les mots et je les garde en lieu sûr',

  'guide.step': 'Étape {n} sur {m}',
  'guide.wallet.1.t': 'Votre solde',
  'guide.wallet.1.b':
    'La carte du haut affiche la valeur totale de tout ce que vous détenez sur tous les réseaux. Les prix viennent de CoinGecko et peuvent avoir une minute de retard.',
  'guide.wallet.2.t': 'Envoyer et recevoir',
  'guide.wallet.2.b':
    'Recevoir affiche votre adresse et un QR code. Avant d’envoyer, choisissez le bon réseau : une adresse TON ne fonctionne que sur TON, une adresse 0x fonctionne sur Ethereum, Base et Arbitrum. Un mauvais réseau peut entraîner une perte de fonds.',
  'guide.wallet.3.t': 'TON et EVM en mots simples',
  'guide.wallet.3.b':
    'TON est la blockchain construite autour de Telegram, ses adresses commencent par UQ ou EQ. EVM est une famille de réseaux (Ethereum, Base, Arbitrum) qui partagent une même adresse 0x. Une seule phrase de récupération contrôle les deux.',
  'guide.swap.1.t': 'Choisissez deux jetons',
  'guide.swap.1.b':
    'Choisissez avec quoi vous payez et ce que vous voulez recevoir. Le taux est une cotation en direct si disponible, sinon une estimation indicative.',
  'guide.swap.2.t': 'Quatre modes',
  'guide.swap.2.b':
    'Instantané échange au sein d’un réseau. Inter-réseaux déplace de la valeur d’un réseau à l’autre. Limite attend le prix que vous fixez. Poussière convertit les petits restes en $CRU.',
  'guide.swap.3.t': 'Vérifiez avant de confirmer',
  'guide.swap.3.b':
    'Le glissement est la variation de prix acceptée pendant le traitement. Les frais sont affichés avant la confirmation. La mention Preview signifie qu’aucun fonds réel n’est déplacé.',
  'guide.earn.1.t': 'Comparez les protocoles',
  'guide.earn.1.b':
    'Gagner liste des protocoles DeFi tiers avec leur rendement historique (APY). L’APY varie en permanence et n’est jamais garanti.',
  'guide.earn.2.t': 'Objectifs d’épargne',
  'guide.earn.2.b':
    'Créez un objectif pour suivre votre progression vers un montant cible. Cruoto ne détient jamais votre argent.',
  'guide.earn.3.t': 'Connaissez les risques',
  'guide.earn.3.b':
    'Cruoto ne gère ni n’audite ces protocoles. Une faille dans un contrat intelligent peut causer des pertes. N’utilisez que des montants que vous pouvez vous permettre de perdre.',
  'guide.bonuses.1.t': 'Solde $CRU et niveaux',
  'guide.bonuses.1.b':
    'Votre solde $CRU détermine votre niveau. Un niveau plus élevé donne des frais plus bas. Avant le lancement du jeton, le solde est un aperçu.',
  'guide.bonuses.2.t': 'Quêtes et parrainage',
  'guide.bonuses.2.b':
    'Accomplissez des quêtes et invitez des amis pour gagner des $CRU. Les récompenses sont créditées après le lancement du jeton.',
  'guide.bonuses.3.t': 'Calculateur de frais',
  'guide.bonuses.3.b':
    'Saisissez votre volume mensuel pour voir les frais estimés par niveau. C’est une estimation, pas une promesse.',
};
