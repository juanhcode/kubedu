/**
 * Resolución de datos de las páginas de contenido SSR, localizada por locale.
 *
 * Este módulo concentra la lógica de carga y resolución de datos que antes vivía
 * en el frontmatter de las páginas `projects/index.astro`,
 * `projects/[project]/index.astro` y `projects/[project]/[module].astro`. Se
 * extrae aquí para que tanto los wrappers de ruta en español (sin prefijo) como
 * los wrappers en inglés (`/en/...`, tarea 15.2) compartan exactamente la misma
 * lógica, pasando solo el `locale` activo.
 *
 * Reparto de responsabilidades (split resolve-en-wrapper / render-en-shared):
 *  - Estas funciones hacen el `getCollection` + resolución localizada
 *    (`publishableVariants`, `resolveLocalizedContent`, `resolveLocalizedLinks`)
 *    y devuelven, o bien los datos listos para pintar, o bien `null` cuando la
 *    pieza no existe en ningún locale.
 *  - El wrapper de ruta (página `.astro`, routable) decide el 404 con
 *    `new Response(null, { status: 404 })` cuando recibe `null` —algo que un
 *    componente no puede hacer— y, si hay datos, se los pasa al componente
 *    compartido de `src/components/pages/`, que es presentación pura y los
 *    renderiza con `t()`.
 *
 * Fallback (Req 8.1, 8.7, 10.3, 10.4, 4.6): cuando la variante del locale activo
 * no existe pero sí la española, `resolveLocalizedContent` devuelve
 * `isFallback: true`; ese flag viaja hasta el componente compartido, que muestra
 * el aviso visible de contenido en fallback.
 *
 * Requisitos: 8.1, 8.4, 10.4, 4.6.
 */
import { getCollection, render, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n';
import {
  publishableVariants,
  resolveLocalizedContent,
} from './content-i18n';
import {
  challengesForModule,
  hasSolution,
  modulesForProject,
  resolveSolution,
  type ChallengeLike,
  type SolutionLike,
} from './content';
import type { Difficulty, TechnologyCategory } from './schema';

// ───────────────────────────────────────────────────────────────────────────
// Lista de proyectos (projects/index.astro)
// ───────────────────────────────────────────────────────────────────────────

/** Datos de una tarjeta de proyecto en el listado. */
export interface ProjectListItem {
  slug: string;
  title: string;
  description: string;
  moduleCount: number;
  difficultyRange: { from: Difficulty; to: Difficulty };
  primaryTechnology: TechnologyCategory;
}

/**
 * Resuelve el listado de proyectos publicables para el locale activo
 * (Req 8.1, 8.4). Filtra las variantes del locale con `publishableVariants`
 * (en `en` solo las `published`); si una variante inglesa no existe/está en
 * `draft`, el proyecto no aparece como variante inglesa (el fallback por pieza
 * se aplica en la ficha de proyecto, no en el listado). Devuelve las tarjetas
 * ordenadas por `order` con desempate por título, igual que antes.
 */
export async function resolveProjectList(locale: Locale): Promise<ProjectListItem[]> {
  const projectEntries = await getCollection('projects');
  const projects = publishableVariants(projectEntries, locale);

  return projects
    .map((data) => ({
      slug: data.slug,
      title: data.title,
      description: data.description,
      moduleCount: data.moduleCount,
      difficultyRange: data.difficultyRange,
      primaryTechnology: data.primaryTechnology,
    }))
    .sort((a, b) => {
      const byOrder =
        projectOrder(projects, a.slug) - projectOrder(projects, b.slug);
      return byOrder !== 0 ? byOrder : a.title.localeCompare(b.title);
    });
}

/** Orden declarado de un proyecto por slug (helper interno del sort). */
function projectOrder(
  projects: readonly { slug: string; order: number }[],
  slug: string,
): number {
  return projects.find((p) => p.slug === slug)?.order ?? 0;
}

// ───────────────────────────────────────────────────────────────────────────
// Ficha de proyecto (projects/[project]/index.astro)
// ───────────────────────────────────────────────────────────────────────────

/** Datos de una tarjeta de módulo dentro de la ficha de proyecto. */
export interface ModuleCard {
  slug: string;
  order?: number;
  title: string;
  difficulty: Difficulty;
  objective: string;
  technologyCategory: TechnologyCategory[];
}

/** Datos resueltos para la ficha de proyecto. */
export interface ProjectPageData {
  project: {
    slug: string;
    title: string;
    description: string;
    objectives: string[];
    prerequisites: string[];
    moduleCount: number;
    difficultyRange: { from: Difficulty; to: Difficulty };
    primaryTechnology: TechnologyCategory;
  };
  moduleCards: ModuleCard[];
  /** `true` si el proyecto se sirve en `es` por ausencia de variante del locale. */
  isFallback: boolean;
}

/**
 * Resuelve la ficha de un proyecto por su `projectSlug` para el locale activo,
 * con fallback a `es` (Req 8.1, 8.7, 10.3). Devuelve `null` cuando el slug no
 * existe en ningún locale, para que el wrapper responda 404 (Req 8.8).
 *
 * Los módulos del proyecto se resuelven a la variante publicable del locale
 * activo (fallback a `es` por módulo), de modo que las tarjetas y sus enlaces
 * reflejan el locale sin deshabilitar ninguno (Req 8.5, 10.5).
 */
export async function resolveProjectPage(
  projectSlug: string,
  locale: Locale,
): Promise<ProjectPageData | null> {
  const [projectEntries, moduleEntries] = await Promise.all([
    getCollection('projects'),
    getCollection('modules'),
  ]);

  const resolved = resolveLocalizedContent(projectSlug, projectEntries, locale);
  if (resolved === null) return null;

  const project = resolved.data;
  const variantLocale = resolved.locale;

  // Módulos del proyecto publicables en el locale de la variante resuelta.
  const publishableModules = publishableVariants(moduleEntries, variantLocale);
  const orderedModules = modulesForProject(
    { slug: project.slug, moduleCount: project.moduleCount },
    publishableModules.map((module) => ({
      slug: module.slug,
      order: module.order,
      projectSlug: module.projectSlug,
      challengeSlugs: module.challengeSlugs,
      sections: module.sections,
      technologyCategory: module.technologyCategory,
      difficulty: module.difficulty,
    })),
  );

  const bySlug = new Map(publishableModules.map((m) => [m.slug, m]));

  const moduleCards: ModuleCard[] = orderedModules.map((module) => {
    const data = bySlug.get(module.slug);
    return {
      slug: module.slug,
      order: module.order,
      title: data?.title ?? module.slug,
      difficulty: (data?.difficulty ?? 'BEGINNER') as Difficulty,
      objective: data?.objective ?? '',
      technologyCategory: (data?.technologyCategory ?? []) as TechnologyCategory[],
    };
  });

  return {
    project: {
      slug: project.slug,
      title: project.title,
      description: project.description,
      objectives: project.objectives,
      prerequisites: project.prerequisites,
      moduleCount: project.moduleCount,
      difficultyRange: project.difficultyRange,
      primaryTechnology: project.primaryTechnology,
    },
    moduleCards,
    isFallback: resolved.isFallback,
  };
}

// ───────────────────────────────────────────────────────────────────────────
// Página de módulo (projects/[project]/[module].astro)
// ───────────────────────────────────────────────────────────────────────────

/** Challenge resuelto de un módulo, con su solución disponible (si la hay). */
export interface ResolvedChallenge {
  slug: string;
  title: string;
  statement: string;
  hasSolution: boolean;
  solution: SolutionLike | null;
}

/** Enlace a módulo (anterior/siguiente) en la navegación al pie. */
export interface ModuleNavLink {
  slug: string;
  title: string;
}

/** Datos resueltos para la página de módulo (menos el `Content` renderizado). */
export interface ModulePageData {
  data: CollectionEntry<'modules'>['data'];
  /** Entrada del módulo resuelta, para que el wrapper llame a `render()`. */
  entry: CollectionEntry<'modules'>;
  projectSlug: string;
  projectTitle?: string;
  totalModules: number;
  moduleLabs: Array<{ title: string; commands: string; expectedResult: string }>;
  moduleChallenges: ResolvedChallenge[];
  prevModule: ModuleNavLink | null;
  nextModule: ModuleNavLink | null;
  /** `true` si el módulo se sirve en `es` por ausencia de variante del locale. */
  isFallback: boolean;
}

/**
 * Resuelve la página de un módulo por su `moduleSlug` para el locale activo, con
 * fallback a `es` (Req 8.1, 8.7, 10.3). Devuelve `null` cuando el slug no existe
 * en ningún locale, para que el wrapper responda 404 (Req 8.8).
 *
 * Toda la resolución (proyecto, total de módulos, labs, challenges+soluciones y
 * navegación anterior/siguiente) se hace sobre las variantes publicables del
 * locale de la variante resuelta, de modo que labs, challenges, soluciones y los
 * enlaces de navegación reflejan el locale o caen a `es` sin deshabilitarse
 * (Req 8.5, 10.5).
 */
export async function resolveModulePage(
  moduleSlug: string,
  locale: Locale,
): Promise<ModulePageData | null> {
  const [modules, projects, labs, challenges, solutions] = await Promise.all([
    getCollection('modules'),
    getCollection('projects'),
    getCollection('labs'),
    getCollection('challenges'),
    getCollection('solutions'),
  ]);

  const resolved = resolveLocalizedContent(moduleSlug, modules, locale);
  if (resolved === null) return null;

  const variantLocale = resolved.locale;
  const data = resolved.data;

  // Entrada concreta de la variante resuelta, necesaria para `render()`.
  const entry = modules.find(
    (m) => m.data.slug === data.slug && m.data.lang === variantLocale,
  )!;

  // Variantes publicables del locale de la variante resuelta.
  const pubModules = publishableVariants(modules, variantLocale);
  const pubProjects = publishableVariants(projects, variantLocale);
  const pubLabs = publishableVariants(labs, variantLocale);
  const pubChallenges = publishableVariants(challenges, variantLocale);
  const pubSolutions = publishableVariants(solutions, variantLocale);

  // Proyecto al que pertenece el módulo.
  const project = pubProjects.find((pr) => pr.slug === data.projectSlug) ?? null;

  // Total de módulos del proyecto.
  const projectModules = project
    ? modulesForProject(project, pubModules)
    : pubModules.filter((m) => m.projectSlug === data.projectSlug);
  const totalModules = project?.moduleCount ?? projectModules.length;
  const projectTitle = project?.title;

  // Labs de este módulo.
  const moduleLabs = pubLabs
    .filter((lab) => lab.moduleSlug === data.slug)
    .map((lab) => ({
      title: lab.title,
      commands: lab.commands,
      expectedResult: lab.expectedResult,
    }));

  // Challenges de este módulo con disponibilidad de solución.
  const challengeData = pubChallenges as unknown as ChallengeLike[];
  const solutionData = pubSolutions as unknown as SolutionLike[];
  const moduleChallenges: ResolvedChallenge[] = challengesForModule(
    {
      slug: data.slug,
      projectSlug: data.projectSlug,
      challengeSlugs: data.challengeSlugs,
      sections: data.sections,
      technologyCategory: data.technologyCategory,
    },
    challengeData,
  ).map((challenge) => {
    const solution = resolveSolution(challenge, solutionData);
    const solutionEntry = solution
      ? pubSolutions.find((sl) => sl.slug === solution.slug) ?? null
      : null;
    return {
      slug: challenge.slug,
      title:
        pubChallenges.find((c) => c.slug === challenge.slug)?.title ??
        challenge.slug,
      statement:
        pubChallenges.find((c) => c.slug === challenge.slug)?.statement ?? '',
      hasSolution: hasSolution(challenge, solutionData),
      solution: solutionEntry as SolutionLike | null,
    };
  });

  // Módulos anterior y siguiente para la navegación al pie.
  const sortedModules = [...projectModules].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0),
  );
  const currentIdx = sortedModules.findIndex((m) => m.slug === data.slug);
  const prevRaw = currentIdx > 0 ? sortedModules[currentIdx - 1] : null;
  const nextRaw =
    currentIdx < sortedModules.length - 1 ? sortedModules[currentIdx + 1] : null;
  const prevModule = prevRaw
    ? { slug: prevRaw.slug, title: prevRaw.title ?? prevRaw.slug }
    : null;
  const nextModule = nextRaw
    ? { slug: nextRaw.slug, title: nextRaw.title ?? nextRaw.slug }
    : null;

  return {
    data,
    entry,
    projectSlug: data.projectSlug,
    projectTitle,
    totalModules,
    moduleLabs,
    moduleChallenges,
    prevModule,
    nextModule,
    isFallback: resolved.isFallback,
  };
}

/**
 * Reexporta `render` para que los wrappers obtengan el `Content` del módulo a
 * partir de la entrada devuelta por `resolveModulePage`, sin volver a importar
 * `astro:content` ni duplicar la decisión de qué variante renderizar.
 */
export { render };
