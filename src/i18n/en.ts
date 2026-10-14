/**
 * Diccionario de UI_String en inglés.
 *
 * Se declara como `Record<UIKey, string>` para garantizar la completitud: toda
 * clave ausente produce un error de compilación (Requisitos 6.1, 6.2). Las
 * claves son idénticas a las de `es.ts`; los valores están en inglés técnico
 * apropiado para una plataforma educativa cloud-native / Kubernetes / Docker.
 *
 * Plantillas parametrizadas: se conservan los marcadores `{placeholder}` igual
 * que en `es.ts`; la interpolación ocurre en los puntos de llamada.
 *
 * Requisitos: 6.1, 6.2.
 */
import type { UIKey } from './index';

export const en: Record<UIKey, string> = {
  // ── Navigation (Nav.astro) ────────────────────────────────────────────
  'nav.ariaLabel': 'Main navigation',
  'nav.brand': 'Kubedu',
  'nav.home': 'Home',
  'nav.projects': 'Projects',
  'nav.signin': 'Sign in',
  'nav.cta': 'Start free',
  'nav.myProjects': 'Projects',
  'nav.signout': 'Sign out',
  'nav.themeToggle': 'Switch between light and dark theme',
  'nav.themeToggleTitle': 'Switch theme',

  // ── Language switcher ─────────────────────────────────────────────────
  'switcher.label': 'Select language',
  'switcher.unavailable': 'This language is not available yet',

  // ── Fallback notice (Req 10.4) ────────────────────────────────────────
  'content.fallbackNotice':
    'This content is not yet available in English; showing the Spanish version.',

  // ── Base layout (BaseLayout.astro) ────────────────────────────────────
  'layout.skipLink': 'Skip to content',
  'layout.defaultDescription':
    'A hands-on, project-based learning environment for mastering the Kubernetes and Docker ecosystem: containers, orchestration, observability, networking, and security.',

  // ── Footer ────────────────────────────────────────────────────────────
  'footer.tagline':
    'Kubedu — learn Docker and the cloud native ecosystem by doing.',

  // ── Module layout (ModuleLayout.astro) ───────────────────────────────
  'module.counter': 'Module {current} of {total}',
  'module.counterShort': 'Module {current}',
  'module.currentLabel': 'Current module',
  'module.progressLabel': 'Project progress',
  'module.progressFallback': 'Project progress will appear here.',

  // ── Module page (projects/[project]/[module].astro) ───────────────────
  'module.objectivePrefix': 'Objective:',
  'module.theory': 'Theory',
  'module.lab': 'Lab',
  'module.challenge': 'Challenge',
  'module.commonErrors': 'Common mistakes',
  'module.markComplete': 'Mark module as complete',
  'module.marked': 'Module completed',
  'module.reopen': 'Mark as not completed',
  'module.progressNoPersist': 'Progress will not be saved in this browser.',
  'module.nav.ariaLabel': 'Module navigation',
  'module.nav.prev': 'Previous module',
  'module.nav.next': 'Next module',
  'module.nav.backToProject': 'Back to project',
  'module.nav.overview': 'Overview',
  'module.nav.completed': 'Project completed!',

  // ── Home (index.astro) ───────────────────────────────────────────────
  'home.title': 'Kubedu — learn Docker and the cloud native ecosystem by doing',
  'home.description':
    'Kubedu is a hands-on, project-based learning environment for mastering Docker and the cloud native ecosystem: containers, Kubernetes, observability, networking, and security.',
  'home.hero.eyebrow': 'Docker · Kubernetes · Cloud Native',
  'home.hero.brand': 'Kubedu',
  'home.hero.tagline': 'Master the cloud native ecosystem, project by project',
  'home.hero.lead':
    'A practical, project-based educational platform. You understand a concept, run it in a real lab, and see the result with your own eyes. That is how you learn every tool in the ecosystem.',
  'home.hero.ctaProjects': 'View projects',
  'home.hero.ctaExplore': 'Explore technologies ↓',
  'home.ecosystem.title': 'What will you learn?',
  'home.ecosystem.subtitle':
    'The cloud native ecosystem is broad. Each Kubedu project covers one piece of it in depth with real labs.',
  'home.pillars.title': 'How it works',
  'home.pillars.learnByDoing.title': 'Learn by doing',
  'home.pillars.learnByDoing.text':
    'Every module combines concise theory with executable labs against real clusters. Read just enough, then try it immediately.',
  'home.pillars.projectBased.title': 'Project-based',
  'home.pillars.projectBased.text':
    'Complete, progressive projects from BEGINNER to ADVANCED. Each one is a real piece of the ecosystem, not isolated exercises.',
  'home.pillars.technicalAccuracy.title': 'Technical accuracy',
  'home.pillars.technicalAccuracy.text':
    'Content is verifiable against official documentation. No vague claims or magic steps that you cannot reason about.',
  'home.cta.title': 'Ready to get started?',
  'home.cta.subtitle':
    'The first project — Tetragon Runtime Security — is already available.',
  'home.cta.button': 'Explore projects',
  'home.fallback.ariaLabel': 'Cannot see the content?',
  'home.fallback.text': 'Content did not load?',
  'home.fallback.link': 'Go directly to projects →',

  // ── 404 page ─────────────────────────────────────────────────────────
  'notFound.title': 'Content not found — Kubedu',
  'notFound.description':
    'The requested path does not exist. Return to the project list to continue learning.',
  'notFound.code': '404',
  'notFound.heading': 'Content not found',
  'notFound.text':
    'The page or content you are looking for does not exist or is not available. The link may be incorrect or the content may not have been published yet.',
  'notFound.backLink': 'Back to project list',

  // ── Projects list (projects/index.astro) ──────────────────────────────
  'projects.title': 'Projects — Kubedu',
  'projects.description':
    'Available projects: choose one to start learning by doing.',
  'projects.heading': 'Projects',
  'projects.intro':
    'Projects are the units of the Kubernetes and Docker learning path. Each one tackles a piece of the ecosystem with progressive modules and real labs. Choose one to view its objectives and get started.',
  'projects.empty.title': 'No projects available yet',
  'projects.empty.text':
    'No content has been published yet. Check back soon: projects will appear here automatically once available.',
  'projects.meta.modules': 'Modules',
  'projects.meta.difficulty': 'Difficulty',

  // ── Project page (projects/[project]/index.astro) ─────────────────────
  'project.title': '{title} — Kubedu',
  'project.breadcrumb': 'Projects',
  'project.meta.modules': 'Modules',
  'project.meta.difficulty': 'Difficulty',
  'project.objectives': 'Objectives',
  'project.prerequisites': 'Prerequisites',
  'project.prerequisites.empty': 'This project has no declared prerequisites.',
  'project.modules': 'Modules',
  'project.modules.empty': 'This project has no modules available yet.',
  'project.openModule': 'Open module →',
  'project.categories': 'Technology categories',
  'project.categories.hint':
    'This project covers concepts from the following categories:',

  // ── Difficulty labels (shared) ────────────────────────────────────────
  'difficulty.beginner': 'Beginner',
  'difficulty.intermediate': 'Intermediate',
  'difficulty.advanced': 'Advanced',

  // ── Auth (AuthShell.astro / OAuthButtons.astro + pages) ──────────────
  'auth.oauth.continueWith': 'Continue with',
  'auth.oauth.registerWith': 'Sign up with',
  'auth.oauth.github': 'GitHub',
  'auth.oauth.google': 'Google',
  'auth.oauth.googleSoon': 'coming soon',
  'auth.oauth.last': 'Last used',
  'auth.separator': 'or with your email',
  'auth.field.email': 'Email address',
  'auth.field.emailPlaceholder': 'you@example.com',
  'auth.field.name': 'Name',
  'auth.field.namePlaceholder': 'Your name',
  'auth.field.password': 'Password',
  'auth.field.passwordPlaceholder': '••••••••',
  'auth.field.passwordNewPlaceholder': 'At least 8 characters',
  'auth.field.forgotPassword': 'Forgot it?',

  // Sign in (login.astro)
  'auth.login.title': 'Sign in — Kubedu',
  'auth.login.description': 'Sign in to your Kubedu account to continue learning.',
  'auth.login.heading': 'Sign in',
  'auth.login.subheading': 'Welcome back to Kubedu',
  'auth.login.submit': 'Sign in',
  'auth.login.footerText': "Don't have an account?",
  'auth.login.footerLink': 'Sign up free',

  // Register (register.astro)
  'auth.register.title': 'Create account — Kubedu',
  'auth.register.description':
    'Create your free Kubedu account and start mastering the cloud native ecosystem.',
  'auth.register.heading': 'Create your account',
  'auth.register.subheading': 'Start free on Kubedu',
  'auth.register.termsPrefix': 'I agree to the',
  'auth.register.termsLink': 'terms of service',
  'auth.register.termsMiddle': 'and the',
  'auth.register.privacyLink': 'privacy policy',
  'auth.register.submit': 'Create account',
  'auth.register.footerText': 'Already have an account?',
  'auth.register.footerLink': 'Sign in',

  // Forgot password (forgot-password.astro)
  'auth.forgot.title': 'Reset password — Kubedu',
  'auth.forgot.description': 'Reset the password for your Kubedu account.',
  'auth.forgot.heading': 'Reset your password',
  'auth.forgot.subheading': 'We will send you a link to reset it',
  'auth.forgot.submit': 'Send reset link',
  'auth.forgot.footerLink': '← Back to sign in',
};
