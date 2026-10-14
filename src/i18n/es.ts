/**
 * Diccionario de UI_String en español (Default_Locale).
 *
 * El español es el Default_Locale sin prefijo (Requisitos 6.1, 6.2). Este
 * diccionario es la **fuente de verdad de claves**: `type UIKey = keyof typeof
 * es` en `index.ts` deriva de él, de modo que cualquier clave ausente en el
 * diccionario inglés (`en.ts`) sea un error de compilación.
 *
 * Las entradas enumeran TODAS las UI_String reales embebidas hoy en los
 * componentes `.astro` de la plataforma (Requisito 6.4): navegación
 * (`Nav.astro`), layouts (`BaseLayout.astro`, `ModuleLayout.astro`), plantillas
 * de página (home, 404, listado y ficha de proyecto, página de módulo) y
 * componentes de autenticación (`AuthShell.astro`, `OAuthButtons.astro` y las
 * páginas `login`/`register`/`forgot-password` que les pasan copia). Se añaden
 * además las claves del selector de idioma y del aviso de fallback.
 *
 * Convención de claves: namespaced por área (`nav.*`, `footer.*`, `layout.*`,
 * `module.*`, `home.*`, `notFound.*`, `projects.*`, `project.*`, `difficulty.*`,
 * `auth.*`, `switcher.*`, `content.*`).
 *
 * Cadenas parametrizadas: se almacena una plantilla con marcadores entre llaves
 * (p. ej. `'module.counter': 'Módulo {current} de {total}'`); la interpolación
 * real ocurre en los puntos de llamada (sustituyendo `{current}`/`{total}`).
 *
 * Fichero puro `.ts`: usamos comillas simples y escapamos los apóstrofos; no hay
 * backticks (el workaround `vite.optimizeDeps.noDiscovery` de `astro.config.mjs`
 * solo afecta a comentarios de ficheros `.astro`, no a este módulo).
 *
 * Requisitos: 6.1 (una entrada por locale por clave), 6.2 (completitud), 6.4.
 */
export const es = {
  // ── Navegación principal (Nav.astro) ──────────────────────────────────
  'nav.ariaLabel': 'Navegación principal',
  'nav.brand': 'Kubedu',
  'nav.home': 'Home',
  'nav.projects': 'Proyectos',
  'nav.signin': 'Iniciar sesión',
  'nav.cta': 'Empezar gratis',
  'nav.myProjects': 'Proyectos',
  'nav.signout': 'Cerrar sesión',
  'nav.themeToggle': 'Cambiar entre tema claro y oscuro',
  'nav.themeToggleTitle': 'Cambiar tema',

  // ── Selector de idioma (LanguageSwitcher) ──────────────────────────────
  'switcher.label': 'Seleccionar idioma',
  'switcher.unavailable': 'Este idioma aún no está disponible',

  // ── Aviso de contenido en fallback (Requisito 10.4) ────────────────────
  'content.fallbackNotice':
    'Este contenido aún no está disponible en inglés; se muestra en español.',

  // ── Layout base (BaseLayout.astro) ─────────────────────────────────────
  'layout.skipLink': 'Saltar al contenido',
  'layout.defaultDescription':
    'Entorno de aprendizaje práctico y basado en proyectos para dominar el ecosistema Kubernetes y Docker: contenedores, orquestación, observabilidad, redes y seguridad.',

  // ── Pie de página (BaseLayout.astro) ───────────────────────────────────
  'footer.tagline':
    'Kubedu — aprende Docker y el ecosistema cloud native haciendo.',

  // ── Marco de módulo (ModuleLayout.astro) ───────────────────────────────
  // Plantilla parametrizada: {current} = orden del módulo, {total} = nº módulos.
  'module.counter': 'Módulo {current} de {total}',
  // Plantilla parametrizada: {current} = orden del módulo (sin total conocido).
  'module.counterShort': 'Módulo {current}',
  'module.currentLabel': 'Módulo actual',
  'module.progressLabel': 'Progreso del proyecto',
  'module.progressFallback': 'El progreso del proyecto aparecerá aquí.',

  // ── Página de módulo (projects/[project]/[module].astro) ────────────────
  'module.objectivePrefix': 'Objetivo:',
  'module.theory': 'Teoría',
  'module.lab': 'Lab',
  'module.challenge': 'Challenge',
  'module.commonErrors': 'Errores comunes',
  'module.markComplete': 'Marcar módulo como completado',
  'module.marked': 'Módulo completado',
  'module.reopen': 'Marcar como no completado',
  'module.progressNoPersist': 'El progreso no se guardará en este navegador.',
  'module.nav.ariaLabel': 'Navegación entre módulos',
  'module.nav.prev': 'Módulo anterior',
  'module.nav.next': 'Módulo siguiente',
  'module.nav.backToProject': 'Volver al proyecto',
  'module.nav.overview': 'Vista general',
  'module.nav.completed': '¡Proyecto completado!',

  // ── Home (index.astro) ──────────────────────────────────────────────────
  'home.title': 'Kubedu — aprende Docker y el ecosistema cloud native haciendo',
  'home.description':
    'Kubedu es un entorno de aprendizaje práctico y basado en proyectos para dominar Docker y el ecosistema cloud native: contenedores, Kubernetes, observabilidad, redes y seguridad.',
  'home.hero.eyebrow': 'Docker · Kubernetes · Cloud Native',
  'home.hero.brand': 'Kubedu',
  'home.hero.tagline': 'Domina el ecosistema cloud native, proyecto a proyecto',
  'home.hero.lead':
    'Una plataforma educativa práctica y basada en proyectos. Entiendes un concepto, lo ejecutas en un lab real y observas el resultado con tus propios ojos. Así, con cada herramienta del ecosistema.',
  'home.hero.ctaProjects': 'Ver proyectos',
  'home.hero.ctaExplore': 'Explorar tecnologías ↓',
  'home.ecosystem.title': '¿Qué aprenderás?',
  'home.ecosystem.subtitle':
    'El ecosistema cloud native es amplio. Cada proyecto de Kubedu cubre una pieza de él con profundidad y con labs reales.',
  'home.pillars.title': 'Cómo funciona',
  'home.pillars.learnByDoing.title': 'Aprender haciendo',
  'home.pillars.learnByDoing.text':
    'Cada módulo combina teoría breve con labs ejecutables contra clústeres reales. Lees lo justo y lo pruebas de inmediato.',
  'home.pillars.projectBased.title': 'Basado en proyectos',
  'home.pillars.projectBased.text':
    'Proyectos completos y progresivos de BEGINNER a ADVANCED. Cada uno es una pieza real del ecosistema, no ejercicios aislados.',
  'home.pillars.technicalAccuracy.title': 'Corrección técnica',
  'home.pillars.technicalAccuracy.text':
    'El contenido es verificable contra la documentación oficial. Sin afirmaciones vagas ni pasos "mágicos" que no se entienden.',
  'home.cta.title': '¿Listo para empezar?',
  'home.cta.subtitle':
    'El primer proyecto — Tetragon Runtime Security — ya está disponible.',
  'home.cta.button': 'Explorar proyectos',
  'home.fallback.ariaLabel': '¿No ves el contenido?',
  'home.fallback.text': '¿No se ha cargado el contenido?',
  'home.fallback.link': 'Ir directamente a proyectos →',

  // ── Página 404 (404.astro) ──────────────────────────────────────────────
  'notFound.title': 'Contenido no encontrado — Kubedu',
  'notFound.description':
    'La ruta solicitada no existe. Vuelve a la lista de proyectos para continuar aprendiendo.',
  'notFound.code': '404',
  'notFound.heading': 'Contenido no encontrado',
  'notFound.text':
    'La página o el contenido que buscas no existe o no está disponible. Puede que el enlace sea incorrecto o que el contenido aún no se haya publicado.',
  'notFound.backLink': 'Volver a la lista de proyectos',

  // ── Listado de proyectos (projects/index.astro) ─────────────────────────
  'projects.title': 'Proyectos — Kubedu',
  'projects.description':
    'Lista de proyectos disponibles: elige uno para empezar a aprender haciendo.',
  'projects.heading': 'Proyectos',
  'projects.intro':
    'Los proyectos son las unidades de la ruta de aprendizaje del ecosistema Kubernetes y Docker. Cada uno aborda una pieza del ecosistema con módulos progresivos y labs reales. Elige uno para ver sus objetivos y empezar.',
  'projects.empty.title': 'Todavía no hay proyectos disponibles',
  'projects.empty.text':
    'Aún no se ha publicado contenido. Vuelve pronto: los proyectos aparecerán aquí automáticamente en cuanto estén disponibles.',
  'projects.meta.modules': 'Módulos',
  'projects.meta.difficulty': 'Dificultad',

  // ── Ficha de proyecto (projects/[project]/index.astro) ──────────────────
  // Plantilla parametrizada: {title} = título del proyecto.
  'project.title': '{title} — Kubedu',
  'project.breadcrumb': 'Proyectos',
  'project.meta.modules': 'Módulos',
  'project.meta.difficulty': 'Dificultad',
  'project.objectives': 'Objetivos',
  'project.prerequisites': 'Prerrequisitos',
  'project.prerequisites.empty': 'Este proyecto no declara prerrequisitos.',
  'project.modules': 'Módulos',
  'project.modules.empty': 'Este proyecto todavía no tiene módulos disponibles.',
  'project.openModule': 'Abrir módulo →',
  'project.categories': 'Categorías tecnológicas',
  'project.categories.hint':
    'Este proyecto cubre conceptos de las siguientes categorías:',

  // ── Etiquetas de dificultad (compartidas) ──────────────────────────────
  'difficulty.beginner': 'Principiante',
  'difficulty.intermediate': 'Intermedio',
  'difficulty.advanced': 'Avanzado',

  // ── Autenticación (AuthShell.astro / OAuthButtons.astro + páginas) ──────
  'auth.oauth.continueWith': 'Continuar con',
  'auth.oauth.registerWith': 'Regístrate con',
  'auth.oauth.github': 'GitHub',
  'auth.oauth.google': 'Google',
  'auth.oauth.googleSoon': 'pronto',
  'auth.oauth.last': 'Último',
  'auth.separator': 'o con tu correo',
  'auth.field.email': 'Correo electrónico',
  'auth.field.emailPlaceholder': 'tu@correo.com',
  'auth.field.name': 'Nombre',
  'auth.field.namePlaceholder': 'Tu nombre',
  'auth.field.password': 'Contraseña',
  'auth.field.passwordPlaceholder': '••••••••',
  'auth.field.passwordNewPlaceholder': 'Mínimo 8 caracteres',
  'auth.field.forgotPassword': '¿La olvidaste?',

  // Login (login.astro)
  'auth.login.title': 'Iniciar sesión — Kubedu',
  'auth.login.description':
    'Accede a tu cuenta de Kubedu para continuar aprendiendo.',
  'auth.login.heading': 'Inicia sesión',
  'auth.login.subheading': 'Bienvenido de nuevo a Kubedu',
  'auth.login.submit': 'Iniciar sesión',
  'auth.login.footerText': '¿No tienes cuenta?',
  'auth.login.footerLink': 'Regístrate gratis',

  // Registro (register.astro)
  'auth.register.title': 'Crear cuenta — Kubedu',
  'auth.register.description':
    'Crea tu cuenta gratuita de Kubedu y empieza a aprender el ecosistema cloud native.',
  'auth.register.heading': 'Crea tu cuenta',
  'auth.register.subheading': 'Empieza gratis en Kubedu',
  'auth.register.termsPrefix': 'Acepto los',
  'auth.register.termsLink': 'términos de servicio',
  'auth.register.termsMiddle': 'y la',
  'auth.register.privacyLink': 'política de privacidad',
  'auth.register.submit': 'Crear cuenta',
  'auth.register.footerText': '¿Ya tienes cuenta?',
  'auth.register.footerLink': 'Inicia sesión',

  // Recuperar contraseña (forgot-password.astro)
  'auth.forgot.title': 'Recuperar contraseña — Kubedu',
  'auth.forgot.description':
    'Restablece la contraseña de tu cuenta de Kubedu.',
  'auth.forgot.heading': 'Recupera tu contraseña',
  'auth.forgot.subheading': 'Te enviaremos un enlace para restablecerla',
  'auth.forgot.submit': 'Enviar enlace',
  'auth.forgot.footerLink': '← Volver a iniciar sesión',
} as const;
