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
  'nav.brand': 'Lumen',
  'nav.home': 'Home',
  'nav.projects': 'Proyectos',
  'nav.signin': 'Iniciar sesión',
  'nav.cta': 'Empezar gratis',
  'nav.myProjects': 'Proyectos',
  'nav.signout': 'Cerrar sesión',
  'nav.themeToggle': 'Cambiar entre tema claro y oscuro',
  'nav.themeToggleTitle': 'Cambiar tema',
  'nav.account': 'Tu cuenta',
  'nav.preferences': 'Preferencias',
  'nav.language': 'Idioma',
  'nav.theme': 'Tema',
  'nav.theme.dark': 'Oscuro',
  'nav.theme.light': 'Claro',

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
    'Aprende Docker y el ecosistema cloud native haciendo.',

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
  'home.title': 'Lumen — aprende Docker y el ecosistema cloud native haciendo',
  'home.description':
    'Lumen es un entorno de aprendizaje práctico y basado en proyectos para dominar Docker y el ecosistema cloud native: contenedores, Kubernetes, observabilidad, redes y seguridad.',
  'home.hero.tagline': 'Domina el ecosistema cloud native, proyecto a proyecto',
  'home.hero.lead':
    'Una plataforma educativa práctica y basada en proyectos. Entiendes un concepto, lo ejecutas en un lab real y observas el resultado con tus propios ojos. Así, con cada herramienta del ecosistema.',
  'home.hero.ctaProjects': 'Ver proyectos',
  'home.hero.ctaExplore': 'Ver el ecosistema',
  'home.cluster.ariaLabel': 'Diagrama de un clúster de Kubernetes: el plano de control programa en tres nodos pods con herramientas del ecosistema cloud native.',
  'home.cluster.caption': 'Un clúster como los de los labs: el scheduler reparte cada herramienta en un nodo.',
  'home.landscape.orchestration': 'Orquestación y runtime',
  'home.landscape.network': 'Red y service mesh',
  'home.landscape.observability': 'Observabilidad',
  'home.landscape.security': 'Seguridad',
  'home.landscape.delivery': 'Entrega y GitOps',
  'home.landscape.platform': 'Plataforma e infraestructura',
  'home.landscape.legend': 'Se usa en el primer proyecto',
  'home.landscape.note': 'Logos oficiales de cada proyecto (CNCF Artwork y kits de marca). Son marcas de sus respectivos dueños.',
  'home.flow.title': 'Cómo se estudia cada módulo',
  'home.flow.subtitle': 'Los tres pasos se repiten en todos los módulos, en este orden.',
  'home.flow.theory.title': 'Teoría',
  'home.flow.theory.text': 'Lo justo para entender el concepto, con diagramas y enlaces a la documentación oficial.',
  'home.flow.lab.title': 'Lab',
  'home.flow.lab.text': 'Comandos reales contra tu clúster. Cada paso indica el resultado que deberías ver.',
  'home.flow.challenge.title': 'Challenge',
  'home.flow.challenge.text': 'Un problema sin guía para comprobar lo aprendido. La solución está disponible si la necesitas.',
  'home.featured.label': 'Primer proyecto',
  'home.featured.title': 'Tetragon Runtime Security',
  'home.featured.text': 'Observa y bloquea con eBPF lo que hacen los procesos dentro de tu clúster. 15 módulos de principiante a avanzado, en Minikube y con ruta hacia Amazon EKS.',
  'home.featured.button': 'Empezar el proyecto',
  'home.ecosystem.title': '¿Qué aprenderás?',
  'home.ecosystem.subtitle':
    'El ecosistema cloud native es amplio. Cada proyecto de Lumen cubre una pieza de él con profundidad y con labs reales.',

  // ── Página 404 (404.astro) ──────────────────────────────────────────────
  'notFound.title': 'Contenido no encontrado — Lumen',
  'notFound.description':
    'La ruta solicitada no existe. Vuelve a la lista de proyectos para continuar aprendiendo.',
  'notFound.code': '404',
  'notFound.heading': 'Contenido no encontrado',
  'notFound.text':
    'La página o el contenido que buscas no existe o no está disponible. Puede que el enlace sea incorrecto o que el contenido aún no se haya publicado.',
  'notFound.backLink': 'Volver a la lista de proyectos',

  // ── Listado de proyectos (projects/index.astro) ─────────────────────────
  'projects.title': 'Proyectos — Lumen',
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
  'project.title': '{title} — Lumen',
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
  'auth.login.title': 'Iniciar sesión — Lumen',
  'auth.login.description':
    'Accede a tu cuenta de Lumen para continuar aprendiendo.',
  'auth.login.heading': 'Inicia sesión',
  'auth.login.subheading': 'Bienvenido de nuevo a Lumen',
  'auth.login.submit': 'Iniciar sesión',
  'auth.login.footerText': '¿No tienes cuenta?',
  'auth.login.footerLink': 'Regístrate gratis',

  // Registro (register.astro)
  'auth.register.title': 'Crear cuenta — Lumen',
  'auth.register.description':
    'Crea tu cuenta gratuita de Lumen y empieza a aprender el ecosistema cloud native.',
  'auth.register.heading': 'Crea tu cuenta',
  'auth.register.subheading': 'Empieza gratis en Lumen',
  'auth.register.termsPrefix': 'Acepto los',
  'auth.register.termsLink': 'términos de servicio',
  'auth.register.termsMiddle': 'y la',
  'auth.register.privacyLink': 'política de privacidad',
  'auth.register.submit': 'Crear cuenta',
  'auth.register.footerText': '¿Ya tienes cuenta?',
  'auth.register.footerLink': 'Inicia sesión',

  // Recuperar contraseña (forgot-password.astro)
  'auth.forgot.title': 'Recuperar contraseña — Lumen',
  'auth.forgot.description':
    'Restablece la contraseña de tu cuenta de Lumen.',
  'auth.forgot.heading': 'Recupera tu contraseña',
  'auth.forgot.subheading': 'Te enviaremos un enlace para restablecerla',
  'auth.forgot.submit': 'Enviar enlace',
  'auth.forgot.footerLink': '← Volver a iniciar sesión',
  // ── Contribuir (/contribute) ────────────────────────────────────────────
  'nav.contribute': 'Contribuir',
  'contribute.title': 'Contribuir — Lumen',
  'contribute.description': 'Propón un módulo o proyecto para Lumen. Cada aporte pasa por curaduría antes de publicarse.',
  'contribute.heading': 'Enseña lo que sabes de cloud native',
  'contribute.intro': 'Cuéntanos qué quieres enseñar. Un curador revisa la propuesta, un asistente de IA redacta el borrador siguiendo los estándares de Lumen y tú y los curadores lo dejan listo para publicar.',
  'contribute.steps.title': 'Cómo funciona',
  'contribute.steps.1.title': 'Propones',
  'contribute.steps.1.text': 'Rellenas este formulario y lo envías como issue con tu cuenta de GitHub.',
  'contribute.steps.2.title': 'Un curador la acepta',
  'contribute.steps.2.text': 'El equipo de Lumen o un kubestronaut revisa que encaje en la ruta y aprueba la generación del borrador.',
  'contribute.steps.3.title': 'La IA redacta el borrador',
  'contribute.steps.3.text': 'Escribe teoría, lab, challenge y solución según los estándares, y valida el formato con los tests.',
  'contribute.steps.4.title': 'Se prueba y se publica',
  'contribute.steps.4.text': 'Curadores ejecutan el lab, piden ajustes si hace falta y fusionan. Tu autoría queda registrada.',
  'contribute.standards': 'Leer los estándares de contenido',
  'contribute.guide': 'Prefiero escribirlo yo (guía de contribución)',
  'contribute.form.title': 'Tu propuesta',
  'contribute.form.type': 'Tipo de aporte',
  'contribute.form.type.module': 'Módulo nuevo en un proyecto existente',
  'contribute.form.type.project': 'Proyecto nuevo',
  'contribute.form.type.improve': 'Mejora de un módulo existente',
  'contribute.form.topic': 'Tema',
  'contribute.form.topicPlaceholder': 'Network Policies con Cilium',
  'contribute.form.objective': 'Qué podrá hacer el estudiante al terminar',
  'contribute.form.objectivePlaceholder': 'Escribir una CiliumNetworkPolicy que bloquee el tráfico entre dos namespaces y comprobarlo con curl.',
  'contribute.form.difficulty': 'Dificultad',
  'contribute.form.lab': 'Qué ejecuta en el lab',
  'contribute.form.labPlaceholder': 'Herramientas, versiones y pasos principales. Debe correr en Minikube o kind.',
  'contribute.form.challenge': 'Idea de challenge (opcional)',
  'contribute.form.about': 'Sobre ti (opcional)',
  'contribute.form.aboutPlaceholder': 'Experiencia con el tema, certificaciones (CKA, CKS, Kubestronaut…).',
  'contribute.form.submit': 'Continuar en GitHub',
  'contribute.form.note': 'Se abre GitHub con tu propuesta ya escrita. Revísala, acepta los estándares y crea el issue. Necesitas una cuenta de GitHub.',
} as const;
