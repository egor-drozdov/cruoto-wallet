import type { PartialDict } from './en';

export const es: PartialDict = {
  'nav.wallet': 'Cartera',
  'nav.swap': 'Intercambio',
  'nav.earn': 'Ganar',
  'nav.bonuses': 'Bonos',

  'header.brand': 'Cruoto',
  'header.exploreMode': 'Modo exploración',
  'header.accountsControls': 'Cuentas y controles',
  'header.appearance': 'Apariencia',
  'header.hdAccounts': 'Cuentas HD (TON W5 + EVM)',
  'header.createOrImport': 'Crear o importar cartera',
  'header.lockLocalVault': 'Bloquear bóveda local',
  'desktop.bestInTelegram': 'Mejor experiencia en Telegram',
  'desktop.openInTelegram': 'Abrir en Telegram',
  'sw.newVersion': 'Nueva versión disponible',
  'sw.reload': 'Actualizar',

  'wallet.market': 'Mercado',
  'wallet.exploreHeadline1': 'Echa un vistazo.',
  'wallet.exploreHeadline2': 'Sin necesidad de cuenta.',
  'wallet.ctaTitle': 'Crea o importa una cartera en 10 segundos',
  'wallet.ctaRewardPreLaunch': '+50 $CRU por misión · se acreditan tras el lanzamiento del token',
  'wallet.ctaRewardLive': '+50 $CRU de recompensa por misión',
  'wallet.getStarted': 'Empezar',
  'wallet.totalBalance': 'Saldo total',
  'wallet.pricesStale': 'Precios desactualizados · últimos conocidos',
  'wallet.networkUnavailable': 'Red no disponible · últimos datos',
  'wallet.send': 'Enviar',
  'wallet.receive': 'Recibir',
  'wallet.swap': 'Intercambiar',
  'wallet.tools': 'Herramientas',
  'wallet.less': 'Menos',
  'wallet.tabTokens': 'Tokens',
  'wallet.tabNfts': 'NFT y regalos',
  'wallet.tabWhales': 'Ballenas',
  'wallet.recentActivity': 'Actividad reciente',
  'wallet.noActivity': 'Aún no hay actividad',
  'wallet.noNfts': 'Aún no hay NFT ni regalos',
  'wallet.noWhales': 'No hay ballenas seguidas',

  'swap.title': 'Intercambio',
  'swap.modeInstant': 'Instantáneo',
  'swap.modeBridge': 'Entre redes',
  'swap.modeLimit': 'Límite',
  'swap.modeDust': 'Polvo',
  'swap.youSend': 'Envías',
  'swap.youGet': 'Recibes',
  'swap.quoteUnavailable': 'Cotización no disponible · tasa orientativa',
  'swap.createWalletPrompt': 'Crea una cartera para intercambiar',
  'swap.createWalletBtn': 'Crear cartera',
  'swap.slippageGuard': 'Protección de deslizamiento (0.5%)',

  'earn.title': 'Ganar',
  'earn.disclaimer':
    'Las cifras de APY son históricas y variables. No están garantizadas. Los protocolos son de terceros y Cruoto no los audita.',
  'earn.savingsGoals': 'Metas de ahorro',
  'earn.newGoal': 'Nueva meta',
  'earn.compareAll': 'Comparar los 11',
  'earn.openProtocol': 'Abrir protocolo',
  'earn.thirdPartyWarning': 'Protocolo de terceros. Cruoto no lo gestiona ni lo audita.',
  'earn.sourceStatic': 'Fuente: estimación estática · datos de referencia',

  'bonuses.title': 'Bonos',
  'bonuses.balanceLabel': 'Saldo de $CRU',
  'bonuses.preLaunch': 'Pre-Launch',
  'bonuses.liveToken': 'Live TEP-74',
  'bonuses.calculatorTitle': 'Calculadora de descuento en comisiones',
  'bonuses.calculatorDisclaimer':
    'Estimación según el volumen introducido. El ahorro real depende del uso. No es rentabilidad ni inversión.',
  'bonuses.referralTitle': 'Tu enlace de referido',
  'bonuses.linkCopied': 'Enlace copiado',
  'bonuses.questsTitle': 'Misiones',
  'bonuses.unlockedNotStarted': 'Sin empezar',
  'bonuses.topHolders': 'Mayores poseedores de $CRU',
  'bonuses.verifiedEcosystem': 'Ecosistema verificado',

  'settings.title': 'Ajustes',
  'settings.themeDisplay': 'Tema y pantalla',
  'settings.clientSideTitle': 'Arquitectura del lado del cliente',
  'settings.clientSideSub': 'Sin backend. Las claves no salen de este dispositivo.',
  'settings.offlineBruteForceNote':
    'Importante: quien extraiga la bóveda cifrada de localStorage puede probar contraseñas sin conexión. Una contraseña larga (8+ caracteres) es mucho más segura que un PIN corto.',
  'settings.strengthenTitle': 'Reforzar PIN / contraseña',
  'settings.publicRpc': 'Grupo RPC público',
  'settings.exportBackup': 'Exportar .cruoto',
  'settings.clearAllData': 'Borrar todos los datos',
  'settings.clearWarning':
    'Esto elimina de forma permanente la cartera cifrada de este dispositivo. Sin tu frase de recuperación no se pueden recuperar los fondos.',
  'settings.typeDelete': 'Escribe DELETE para confirmar',

  'common.next': 'Siguiente',
  'common.back': 'Atrás',
  'common.skip': 'Omitir',
  'common.done': 'Listo',
  'common.gotIt': 'Entendido',
  'common.close': 'Cerrar',
  'common.guide': 'Guía',

  'onb.s1.title': 'Tus claves, tu dinero',
  'onb.s1.body':
    'Cruoto es una cartera de autocustodia. Tu frase de recuperación se crea en este dispositivo y se queda aquí. Nunca la vemos y no podemos acceder a tus fondos.',
  'onb.s2.title': 'Sin servidores ni cuentas',
  'onb.s2.body':
    'No hay registro, correo ni base de datos. La app funciona en tu navegador o en Telegram y habla directamente con blockchains públicas.',
  'onb.s3.title': 'Una frase, muchas redes',
  'onb.s3.body':
    'Una frase de 12 o 24 palabras te da direcciones en TON, Ethereum, Base y Arbitrum. TON y EVM son dos familias distintas de blockchains y Cruoto gestiona ambas.',
  'onb.s4.title': 'Intercambia, envía, gana',
  'onb.s4.body':
    'Intercambia tokens, envía cripto a cualquier dirección o con un enlace regalo y compara rendimientos de protocolos de terceros. Todo en cuatro pestañas.',
  'onb.s5.title': 'Recompensas en $CRU',
  'onb.s5.body':
    'Tener $CRU reduce tus comisiones y desbloquea bonos. El token aún no se ha lanzado, así que todo lo marcado como Preview es una demostración.',
  'onb.cta': 'Explorar la app',
  'onb.replay': 'Ver la introducción de nuevo',

  'wallet.exploreSub':
    'Mira precios en vivo y prueba la app primero. Crear una cartera lleva unos 10 segundos.',
  'wallet.explore.f1.title': 'Mercados en vivo',
  'wallet.explore.f1.body': 'Toca una moneda para ver su gráfico y practicar con dinero virtual.',
  'wallet.explore.f2.title': 'Aprende sobre la marcha',
  'wallet.explore.f2.body': 'Cada pestaña tiene una guía breve. Toca el botón Guía cuando quieras.',
  'wallet.explore.f3.title': 'Crea cuando estés listo',
  'wallet.explore.f3.body': 'Sin correo ni teléfono. Tu cartera se cifra en este dispositivo.',

  'theme.locked': 'Los temas VIP Gold y Cyber Neon se desbloquean con {n} $CRU (nivel {tier}).',

  'lang.title': 'Idioma',
  'settings.language': 'Idioma',
  'settings.showIntro': 'Ver la introducción de nuevo',

  'arch.keys.title': 'Las claves se quedan en tu dispositivo',
  'arch.keys.body':
    'Tu frase de recuperación se cifra con AES-256-GCM (clave derivada con PBKDF2) y se guarda en este navegador. Nunca se sube a ningún sitio.',
  'arch.data.title': 'Sin servidores de Cruoto',
  'arch.data.body':
    'Cruoto no tiene base de datos, analítica ni registros. La app son archivos estáticos servidos por GitHub Pages.',
  'arch.third.title': 'Servicios públicos con los que se conecta tu dispositivo',
  'arch.third.body':
    'Tu navegador llama directamente a APIs públicas: nodos TON y EVM, precios de CoinGecko, cotizaciones de STON.fi y comprobaciones de GoPlus. Esos proveedores pueden ver tu IP y las direcciones públicas que consultas.',
  'arch.bot.title': 'Bot de Telegram',
  'arch.bot.body':
    'El bot solo responde a /start con un botón que abre la app. No guarda nada ni registra actividad.',
  'arch.local.title': 'Guardado sin cifrar en este dispositivo',
  'arch.local.body':
    'Los ajustes, la agenda, las etiquetas de direcciones observadas y la caché de transacciones se guardan en localStorage sin cifrar. Solo la frase de recuperación está cifrada.',
  'arch.verify': 'No confíes, verifica: todo el código fuente es abierto en GitHub.',

  'settings.explain.export':
    'Un archivo de copia de seguridad de tu cartera, protegido con su propia contraseña. Sirve para restaurar la cartera en otro dispositivo. Guárdalo con el mismo cuidado que tu frase de recuperación.',
  'settings.explain.revoke':
    'Al usar una dApp en Ethereum, Base o Arbitrum puedes darle permiso para gastar tus tokens. Revoke.cash muestra esos permisos y te deja cancelarlos.',
  'settings.explain.tonviewer':
    'Un sitio público donde puedes consultar cualquier dirección o transacción de TON. Útil para comprobar que llegó una transferencia.',
  'settings.explain.license':
    'MIT es una licencia libre de código abierto. Cualquiera puede leer, copiar y reutilizar el código. El software se ofrece tal cual, sin garantía.',
  'settings.explain.rpc':
    'Los nodos RPC son los servidores públicos a los que tu cartera pide saldos y por los que envía transacciones. Si uno falla, la cartera pasa al siguiente.',

  'mn.write': 'Anota estas {n} palabras',
  'mn.warnTitle': 'Es la única forma de restaurar tu cartera',
  'mn.warn1':
    'Escribe las palabras en papel, en el orden exacto. No hagas captura de pantalla ni las guardes en notas, chats o la nube.',
  'mn.warn2': 'Quien tenga estas palabras puede llevarse todos tus fondos.',
  'mn.warn3':
    'Cruoto no puede recuperarlas. Si las pierdes junto con tu dispositivo, los fondos se pierden para siempre.',
  'mn.confirm': 'He anotado las palabras y las guardo en un lugar seguro',

  'guide.step': 'Paso {n} de {m}',
  'guide.wallet.1.t': 'Tu saldo',
  'guide.wallet.1.b':
    'La tarjeta superior muestra el valor total de todo lo que tienes en todas las redes. Los precios vienen de CoinGecko y pueden tardar un minuto.',
  'guide.wallet.2.t': 'Enviar y recibir',
  'guide.wallet.2.b':
    'Recibir muestra tu dirección y un código QR. Antes de enviar elige la red correcta: una dirección TON solo funciona en TON y una dirección 0x funciona en Ethereum, Base y Arbitrum. Una red equivocada puede hacerte perder fondos.',
  'guide.wallet.3.t': 'TON y EVM en palabras sencillas',
  'guide.wallet.3.b':
    'TON es la blockchain creada en torno a Telegram y sus direcciones empiezan por UQ o EQ. EVM es una familia de redes (Ethereum, Base, Arbitrum) que comparten una dirección 0x. Una sola frase de recuperación controla ambas.',
  'guide.swap.1.t': 'Elige dos tokens',
  'guide.swap.1.b':
    'Elige con qué pagas y qué quieres recibir. La tasa es una cotización en vivo cuando está disponible y una estimación orientativa si no.',
  'guide.swap.2.t': 'Cuatro modos',
  'guide.swap.2.b':
    'Instantáneo intercambia dentro de una red. Entre redes mueve valor de una red a otra. Límite espera al precio que fijes. Polvo convierte restos mínimos en $CRU.',
  'guide.swap.3.t': 'Revisa antes de confirmar',
  'guide.swap.3.b':
    'El deslizamiento es la variación de precio que aceptas mientras se procesa la operación. La comisión se muestra antes de confirmar. La etiqueta Preview indica que no se mueven fondos reales.',
  'guide.earn.1.t': 'Compara protocolos',
  'guide.earn.1.b':
    'Ganar muestra protocolos DeFi de terceros con su rendimiento histórico (APY). El APY cambia constantemente y nunca está garantizado.',
  'guide.earn.2.t': 'Metas de ahorro',
  'guide.earn.2.b':
    'Crea una meta para seguir tu avance hacia una cantidad objetivo. Cruoto nunca guarda tu dinero.',
  'guide.earn.3.t': 'Conoce los riesgos',
  'guide.earn.3.b':
    'Cruoto no gestiona ni audita estos protocolos. Un error en un contrato inteligente puede causar pérdidas. Usa solo cantidades que puedas permitirte perder.',
  'guide.bonuses.1.t': 'Saldo de $CRU y niveles',
  'guide.bonuses.1.b':
    'Tu saldo de $CRU determina tu nivel. Un nivel más alto da comisiones más bajas. Hasta el lanzamiento del token, el saldo es una vista previa.',
  'guide.bonuses.2.t': 'Misiones y referidos',
  'guide.bonuses.2.b':
    'Completa misiones e invita a amigos para ganar $CRU. Las recompensas se acreditan tras el lanzamiento del token.',
  'guide.bonuses.3.t': 'Calculadora de comisiones',
  'guide.bonuses.3.b':
    'Introduce tu volumen mensual para ver la comisión estimada de cada nivel. Es una estimación, no una promesa.',
};
