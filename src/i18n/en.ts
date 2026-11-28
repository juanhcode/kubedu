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
  'nav.brand': 'Lumen',
  'nav.home': 'Home',
  'nav.projects': 'Projects',
  'nav.signin': 'Sign in',
  'nav.cta': 'Start free',
  'nav.myProjects': 'Projects',
  'nav.signout': 'Sign out',
  'nav.themeToggle': 'Switch between light and dark theme',
  'nav.themeToggleTitle': 'Switch theme',
  'nav.account': 'Your account',
  'nav.preferences': 'Preferences',
  'nav.language': 'Language',
  'nav.theme': 'Theme',
  'nav.theme.dark': 'Dark',
  'nav.theme.light': 'Light',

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
    'Learn Docker and the cloud native ecosystem by doing.',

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
  'home.title': 'Lumen — learn Docker and the cloud native ecosystem by doing',
  'home.description':
    'Lumen is a hands-on, project-based learning environment for mastering Docker and the cloud native ecosystem: containers, Kubernetes, observability, networking, and security.',
  'home.hero.tagline': 'Master the cloud native ecosystem, project by project',
  'home.hero.lead':
    'A practical, project-based educational platform. You understand a concept, run it in a real lab, and see the result with your own eyes. That is how you learn every tool in the ecosystem.',
  'home.hero.ctaProjects': 'View projects',
  'home.hero.ctaExplore': 'See the ecosystem',
  'home.cluster.ariaLabel': 'Diagram of a Kubernetes cluster: the control plane schedules pods running cloud native tools across three nodes.',
  'home.cluster.caption': 'A cluster like the ones in the labs: the scheduler places each tool on a node.',
  'home.landscape.orchestration': 'Orchestration & runtime',
  'home.landscape.network': 'Networking & service mesh',
  'home.landscape.observability': 'Observability',
  'home.landscape.security': 'Security',
  'home.landscape.delivery': 'Delivery & GitOps',
  'home.landscape.platform': 'Platform & infrastructure',
  'home.landscape.legend': 'Used in the first project',
  'home.landscape.note': 'Official project logos (CNCF Artwork and brand kits). They are trademarks of their respective owners.',
  'home.flow.title': 'How each module works',
  'home.flow.subtitle': 'Every module repeats the same three steps, in this order.',
  'home.flow.theory.title': 'Theory',
  'home.flow.theory.text': 'Just enough to understand the concept, with diagrams and links to the official docs.',
  'home.flow.lab.title': 'Lab',
  'home.flow.lab.text': 'Real commands against your cluster. Each step tells you the output you should see.',
  'home.flow.challenge.title': 'Challenge',
  'home.flow.challenge.text': 'An unguided problem to check what you learned. The solution is there if you need it.',
  'home.featured.label': 'First project',
  'home.featured.title': 'Tetragon Runtime Security',
  'home.featured.text': 'Observe and block what processes do inside your cluster with eBPF. 15 modules from beginner to advanced, on Minikube with a path to Amazon EKS.',
  'home.featured.button': 'Start the project',
  'home.ecosystem.title': 'What will you learn?',
  'home.ecosystem.subtitle':
    'The cloud native ecosystem is broad. Each Lumen project covers one piece of it in depth with real labs.',

  // ── 404 page ─────────────────────────────────────────────────────────
  'notFound.title': 'Content not found — Lumen',
  'notFound.description':
    'The requested path does not exist. Return to the project list to continue learning.',
  'notFound.code': '404',
  'notFound.heading': 'Content not found',
  'notFound.text':
    'The page or content you are looking for does not exist or is not available. The link may be incorrect or the content may not have been published yet.',
  'notFound.backLink': 'Back to project list',

  // ── Projects list (projects/index.astro) ──────────────────────────────
  'projects.title': 'Projects — Lumen',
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
  'project.title': '{title} — Lumen',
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
  'auth.login.title': 'Sign in — Lumen',
  'auth.login.description': 'Sign in to your Lumen account to continue learning.',
  'auth.login.heading': 'Sign in',
  'auth.login.subheading': 'Welcome back to Lumen',
  'auth.login.submit': 'Sign in',
  'auth.login.footerText': "Don't have an account?",
  'auth.login.footerLink': 'Sign up free',

  // Register (register.astro)
  'auth.register.title': 'Create account — Lumen',
  'auth.register.description':
    'Create your free Lumen account and start mastering the cloud native ecosystem.',
  'auth.register.heading': 'Create your account',
  'auth.register.subheading': 'Start free on Lumen',
  'auth.register.termsPrefix': 'I agree to the',
  'auth.register.termsLink': 'terms of service',
  'auth.register.termsMiddle': 'and the',
  'auth.register.privacyLink': 'privacy policy',
  'auth.register.submit': 'Create account',
  'auth.register.footerText': 'Already have an account?',
  'auth.register.footerLink': 'Sign in',

  // Forgot password (forgot-password.astro)
  'auth.forgot.title': 'Reset password — Lumen',
  'auth.forgot.description': 'Reset the password for your Lumen account.',
  'auth.forgot.heading': 'Reset your password',
  'auth.forgot.subheading': 'We will send you a link to reset it',
  'auth.forgot.submit': 'Send reset link',
  'auth.forgot.footerLink': '← Back to sign in',
  'nav.contribute': 'Contribute',
  'contribute.title': 'Contribute — Lumen',
  'contribute.description': 'Propose a module or project for Lumen. Every contribution is curated before it is published.',
  'contribute.heading': 'Teach what you know about cloud native',
  'contribute.intro': 'Tell us what you want to teach. A curator reviews the proposal, an AI assistant drafts it following the Lumen standards, and you and the curators get it ready to publish.',
  'contribute.steps.title': 'How it works',
  'contribute.steps.1.title': 'You propose',
  'contribute.steps.1.text': 'Fill in this form and submit it as an issue with your GitHub account.',
  'contribute.steps.2.title': 'A curator accepts it',
  'contribute.steps.2.text': 'The Lumen team or a kubestronaut checks that it fits the path and approves drafting.',
  'contribute.steps.3.title': 'AI writes the draft',
  'contribute.steps.3.text': 'It writes theory, lab, challenge and solution following the standards, and validates the format with the tests.',
  'contribute.steps.4.title': 'It is tested and published',
  'contribute.steps.4.text': 'Curators run the lab, ask for changes if needed and merge. Your authorship is recorded.',
  'contribute.standards': 'Read the content standards',
  'contribute.guide': 'I would rather write it myself (contributing guide)',
  'contribute.form.title': 'Your proposal',
  'contribute.form.type': 'Contribution type',
  'contribute.form.type.module': 'New module in an existing project',
  'contribute.form.type.project': 'New project',
  'contribute.form.type.improve': 'Improvement to an existing module',
  'contribute.form.topic': 'Topic',
  'contribute.form.topicPlaceholder': 'Network Policies with Cilium',
  'contribute.form.objective': 'What learners will be able to do at the end',
  'contribute.form.objectivePlaceholder': 'Write a CiliumNetworkPolicy that blocks traffic between two namespaces and verify it with curl.',
  'contribute.form.difficulty': 'Difficulty',
  'contribute.form.lab': 'What the lab runs',
  'contribute.form.labPlaceholder': 'Tools, versions and main steps. It must run on Minikube or kind.',
  'contribute.form.challenge': 'Challenge idea (optional)',
  'contribute.form.about': 'About you (optional)',
  'contribute.form.aboutPlaceholder': 'Experience with the topic, certifications (CKA, CKS, Kubestronaut…).',
  'contribute.form.submit': 'Continue on GitHub',
  'contribute.form.note': 'GitHub opens with your proposal already written. Review it, accept the standards and create the issue. You need a GitHub account.',
};
