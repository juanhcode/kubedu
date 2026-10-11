/**
 * Helpers de contenido: relaciones entre colecciones y validaciones de
 * estructura/orden del Tetragon_Project.
 *
 * Este módulo contiene ÚNICAMENTE lógica pura y determinista sobre los datos
 * del Content_Model (slugs, order, secciones, categorías). No importa
 * `astro:content` ni toca el sistema de ficheros: recibe estructuras ya
 * cargadas (p. ej. mediante `getCollection`) y las valida. Esto permite
 * testearlo de forma aislada y reutilizarlo tanto en build como en tests.
 *
 * Reutiliza los enums/tipos base de `src/lib/schema.ts`
 * (`Difficulty`, `TechnologyCategory`, `PedagogicalSection`,
 * `PEDAGOGICAL_SECTIONS`).
 *
 * Multi-idioma: cada entrada puede declarar su `lang` (`'es'` | `'en'`,
 * Requisito 7.4). La capa aditiva al final del fichero
 * (`groupByLocale`, `validateStructureByLocale`, `validateChallengeSolutionsByLocale`)
 * ejecuta las validaciones cruzadas de forma independiente por locale sin
 * modificar las funciones base, de modo que una variante inválida en un locale
 * no afecta a la validación de los demás.
 *
 * Requisitos: 3.1, 4.3, 6.1, 6.5, 7.1, 7.2, 7.4, 7.5, 11.2, 11.5, 14.1, 16.2,
 * 16.3, 18.2, 18.3, 22.1, 22.2.
 */
import {
  PEDAGOGICAL_SECTIONS,
  type Difficulty,
  type PedagogicalSection,
  type TechnologyCategory,
} from './schema';

// ---------------------------------------------------------------------------
// Tipos de dominio (vistas mínimas de las entradas de colección)
// ---------------------------------------------------------------------------

/**
 * Vista mínima de un Project para los helpers de relación/estructura
 * (Requisitos 3.1, 4.3). Solo requiere los campos que el dominio necesita; una
 * entrada real de la colección `projects` es asignable a este tipo.
 */
export interface ProjectLike {
  slug: string;
  moduleCount: number;
  /**
   * Locale de la variante (`'es'` | `'en'`, Requisito 7.4). Opcional y
   * retrocompatible: su ausencia se interpreta como `'es'` (Default_Locale) en
   * los helpers por locale, de modo que los llamantes/tests previos siguen
   * compilando sin cambios.
   */
  lang?: string;
}

/**
 * Vista mínima de un Module (Lesson). Un `undefined`/ausencia de `order`
 * representa un módulo sin posición en el Learning_Path (Requisito 5.5).
 */
export interface ModuleLike {
  slug: string;
  order?: number;
  difficulty?: Difficulty;
  projectSlug: string;
  challengeSlugs: readonly string[];
  sections: readonly PedagogicalSection[];
  /** Categorías de los conceptos que introduce el módulo (≥1). */
  technologyCategory: readonly TechnologyCategory[];
  /**
   * Locale de la variante (`'es'` | `'en'`, Requisito 7.4). Opcional; su
   * ausencia se trata como `'es'` en los helpers por locale.
   */
  lang?: string;
}

/** Vista mínima de un Challenge (Requisitos 11.2, 11.5). */
export interface ChallengeLike {
  slug: string;
  moduleSlug: string;
  /** Referencia a lo sumo una solución; opcional (Requisitos 11.2, 11.5). */
  solutionSlug?: string;
  /**
   * Locale de la variante (`'es'` | `'en'`, Requisito 7.4). Opcional; su
   * ausencia se trata como `'es'` en los helpers por locale.
   */
  lang?: string;
}

/** Vista mínima de una Solution. */
export interface SolutionLike {
  slug: string;
  challengeSlug: string;
  /**
   * Locale de la variante (`'es'` | `'en'`, Requisito 7.4). Opcional; su
   * ausencia se trata como `'es'` en los helpers por locale.
   */
  lang?: string;
}

/**
 * Un concepto técnico con su categoría (Requisitos 18.2, 18.3). `category` es
 * `undefined` cuando el concepto no declara categoría; el array `categories`
 * modela el caso en que una fuente proporcione más de una (lo cual es inválido).
 */
export interface ConceptLike {
  id: string;
  /** Categoría única esperada; `undefined` si falta. */
  category?: TechnologyCategory;
  /** Alternativa: lista de categorías declaradas (debe tener longitud 1). */
  categories?: readonly TechnologyCategory[];
}

// ---------------------------------------------------------------------------
// Constantes de estructura del Tetragon_Project
// ---------------------------------------------------------------------------

/**
 * Los 15 slugs esperados del Tetragon_Project, en orden ascendente de `order`
 * (Requisitos 6.1, 6.5). Es la fuente de verdad de la estructura.
 */
export const TETRAGON_EXPECTED_SLUGS = [
  '01-introduction',
  '02-environment-setup',
  '03-ebpf-intro',
  '04-tetragon-install',
  '05-first-events',
  '06-process-execution',
  '07-kubernetes-identity',
  '08-tracingpolicy',
  '09-file-access',
  '10-network-monitoring',
  '11-runtime-scenarios',
  '12-enforcement',
  '13-observability',
  '14-eks-lab',
  '15-final-challenge',
] as const;

/** Tipos de evento de Tetragon en el orden de introducción (Requisito 14.1). */
export const EVENT_TYPE_ORDER = [
  'process_exec',
  'process_exit',
  'file',
  'network',
] as const;
export type EventType = (typeof EVENT_TYPE_ORDER)[number];

/**
 * Selectores de TracingPolicy en el orden de introducción (Requisito 16.2).
 * El último valor `combinados` representa cualquier policy que combine dos o
 * más tipos de selector (Requisito 16.3).
 */
export const SELECTOR_ORDER = [
  'podSelector',
  'matchLabels',
  'matchBinaries',
  'matchArgs',
  'combinados',
] as const;
export type Selector = (typeof SELECTOR_ORDER)[number];

/** Los cuatro selectores "simples" (de un único tipo), sin `combinados`. */
export const SIMPLE_SELECTORS = [
  'podSelector',
  'matchLabels',
  'matchBinaries',
  'matchArgs',
] as const;
export type SimpleSelector = (typeof SIMPLE_SELECTORS)[number];

// ---------------------------------------------------------------------------
// Relaciones entre colecciones
// ---------------------------------------------------------------------------

/**
 * Resuelve la solución asociada a un challenge (Requisitos 11.2, 11.5).
 *
 * Un challenge referencia a lo sumo una solución mediante `solutionSlug`
 * (opcional). Esta función devuelve la `SolutionLike` referenciada, o `null`
 * cuando el challenge no declara `solutionSlug` o la solución referenciada no
 * existe en el conjunto proporcionado (caso "solución no disponible").
 */
export function resolveSolution(
  challenge: ChallengeLike,
  solutions: readonly SolutionLike[],
): SolutionLike | null {
  if (challenge.solutionSlug === undefined) {
    return null;
  }
  return (
    solutions.find((s) => s.slug === challenge.solutionSlug) ?? null
  );
}

/**
 * Indica si un challenge tiene una solución resoluble en el conjunto dado
 * (Requisito 11.5). Útil para decidir en build si `SolutionReveal` debe mostrar
 * la solución o el mensaje "la solución no está disponible".
 */
export function hasSolution(
  challenge: ChallengeLike,
  solutions: readonly SolutionLike[],
): boolean {
  return resolveSolution(challenge, solutions) !== null;
}

/**
 * Resultado de validar la relación challenge↔solución a lo sumo 1:1
 * (Requisitos 11.2, 11.5).
 */
export interface ChallengeSolutionValidation {
  valid: boolean;
  /** Slugs de solución referenciados por más de un challenge. */
  duplicateSolutionSlugs: string[];
  /** Slugs de solución referenciados por un challenge pero inexistentes. */
  missingSolutionSlugs: string[];
}

/**
 * Valida que cada challenge referencia a lo sumo una solución y que ninguna
 * solución es compartida por varios challenges (Requisitos 11.2, 11.5). La
 * cardinalidad "a lo sumo una" por challenge la garantiza el esquema
 * (`solutionSlug` es un único string opcional); aquí se comprueba además que no
 * haya referencias colgantes ni soluciones reutilizadas.
 */
export function validateChallengeSolutions(
  challenges: readonly ChallengeLike[],
  solutions: readonly SolutionLike[],
): ChallengeSolutionValidation {
  const solutionSlugs = new Set(solutions.map((s) => s.slug));
  const referenceCount = new Map<string, number>();
  const missing: string[] = [];

  for (const challenge of challenges) {
    const ref = challenge.solutionSlug;
    if (ref === undefined) {
      continue;
    }
    referenceCount.set(ref, (referenceCount.get(ref) ?? 0) + 1);
    if (!solutionSlugs.has(ref)) {
      missing.push(ref);
    }
  }

  const duplicates = [...referenceCount.entries()]
    .filter(([, count]) => count > 1)
    .map(([slug]) => slug);

  return {
    valid: duplicates.length === 0 && missing.length === 0,
    duplicateSolutionSlugs: unique(duplicates),
    missingSolutionSlugs: unique(missing),
  };
}

/**
 * Devuelve los challenges de un módulo según su `moduleSlug` (relación
 * módulo→challenges del Content_Model).
 */
export function challengesForModule(
  module: ModuleLike,
  challenges: readonly ChallengeLike[],
): ChallengeLike[] {
  const declared = new Set(module.challengeSlugs);
  return challenges.filter(
    (c) => c.moduleSlug === module.slug || declared.has(c.slug),
  );
}

/**
 * Devuelve los módulos de un proyecto (relación módulo→proyecto vía
 * `projectSlug`), ordenados ascendentemente por `order`. Los módulos sin
 * `order` se colocan al final preservando su orden relativo de entrada.
 */
export function modulesForProject(
  project: ProjectLike,
  modules: readonly ModuleLike[],
): ModuleLike[] {
  return modules
    .filter((m) => m.projectSlug === project.slug)
    .map((m, index) => ({ m, index }))
    .sort((a, b) => {
      const ao = a.m.order;
      const bo = b.m.order;
      if (ao === undefined && bo === undefined) return a.index - b.index;
      if (ao === undefined) return 1;
      if (bo === undefined) return -1;
      if (ao !== bo) return ao - bo;
      return a.index - b.index;
    })
    .map(({ m }) => m);
}

/**
 * Resultado de comprobar que `moduleCount` coincide con el número real de
 * módulos del proyecto (Requisitos 3.1, 4.3).
 */
export interface ModuleCountCheck {
  valid: boolean;
  declared: number;
  actual: number;
  modules: ModuleLike[];
}

/**
 * Comprueba que el `moduleCount` declarado por un proyecto es igual al número
 * real de módulos que apuntan a él (Requisitos 3.1, 4.3). Devuelve también la
 * lista de módulos resuelta para que el llamante no tenga que recalcularla.
 */
export function checkModuleCount(
  project: ProjectLike,
  modules: readonly ModuleLike[],
): ModuleCountCheck {
  const projectModules = modulesForProject(project, modules);
  return {
    valid: project.moduleCount === projectModules.length,
    declared: project.moduleCount,
    actual: projectModules.length,
    modules: projectModules,
  };
}

// ---------------------------------------------------------------------------
// Validador de estructura del Tetragon_Project (15 slugs)
// ---------------------------------------------------------------------------

/**
 * Resultado del validador de estructura (Requisitos 6.1, 6.5). Cuando `valid`
 * es `false`, `missing` y `extra` identifican la discrepancia exacta.
 */
export interface StructureValidation {
  valid: boolean;
  /** Slugs esperados que faltan. */
  missing: string[];
  /** Slugs presentes que no se esperaban. */
  extra: string[];
  /** Slugs esperados que aparecen más de una vez. */
  duplicates: string[];
}

/**
 * Valida la estructura del Tetragon_Project contra los 15 slugs esperados
 * (Requisitos 6.1, 6.5).
 *
 * Acepta el conjunto si y solo si contiene exactamente los 15 slugs
 * `01-introduction`…`15-final-challenge`, sin faltantes, sin sobrantes y sin
 * duplicados. En caso contrario, el resultado identifica la discrepancia
 * concreta (`missing`, `extra`, `duplicates`).
 *
 * @param moduleSlugs Slugs de los módulos propuestos (o módulos con `slug`).
 * @param expected Lista de slugs esperados; por defecto el Tetragon_Project.
 */
export function validateTetragonStructure(
  moduleSlugs: readonly string[] | readonly { slug: string }[],
  expected: readonly string[] = TETRAGON_EXPECTED_SLUGS,
): StructureValidation {
  const slugs = normalizeSlugs(moduleSlugs);
  const expectedSet = new Set(expected);

  const seen = new Map<string, number>();
  for (const slug of slugs) {
    seen.set(slug, (seen.get(slug) ?? 0) + 1);
  }

  const missing = expected.filter((slug) => !seen.has(slug));
  const extra = [...seen.keys()].filter((slug) => !expectedSet.has(slug));
  const duplicates = [...seen.entries()]
    .filter(([slug, count]) => count > 1 && expectedSet.has(slug))
    .map(([slug]) => slug);

  return {
    valid:
      missing.length === 0 && extra.length === 0 && duplicates.length === 0,
    missing,
    extra,
    duplicates,
  };
}

// ---------------------------------------------------------------------------
// Validación de las 8 secciones pedagógicas en orden
// ---------------------------------------------------------------------------

/**
 * Resultado de validar las 8 secciones pedagógicas de un módulo
 * (Requisitos 7.1, 7.2, 7.5). Cuando `complete` es `false`, se identifican las
 * secciones afectadas: faltantes, inesperadas y fuera de orden.
 */
export interface SectionsValidation {
  /** `true` si están las 8 secciones, exactamente, en el orden canónico. */
  complete: boolean;
  /** Secciones del orden canónico que faltan. */
  missing: PedagogicalSection[];
  /** Secciones declaradas que no pertenecen al orden canónico. */
  unexpected: string[];
  /** `true` si las secciones presentes no respetan el orden canónico. */
  outOfOrder: boolean;
  /**
   * Secciones afectadas por un problema (faltantes, inesperadas o la primera
   * posición donde se rompe el orden), para señalar al autor del contenido.
   */
  affectedSections: string[];
}

/**
 * Valida que un módulo declare exactamente las ocho secciones de la
 * Pedagogical_Structure en orden (Requisitos 7.1, 7.2): Contexto → Concepto →
 * Hands-on → Observación → Ejercicio → Challenge → Solución → Reflexión.
 *
 * Un módulo con secciones faltantes, sobrantes o fuera de orden se marca
 * incompleto (`complete: false`) identificando las secciones afectadas
 * (Requisito 7.5).
 */
export function validateSections(
  sections: readonly string[],
): SectionsValidation {
  const canonical = PEDAGOGICAL_SECTIONS;
  const canonicalSet = new Set<string>(canonical);
  const present = new Set(sections);

  const missing = canonical.filter((s) => !present.has(s));
  const unexpected = unique(sections.filter((s) => !canonicalSet.has(s)));

  // El orden se evalúa sobre las secciones canónicas presentes, en el orden en
  // que aparecen declaradas. Debe ser una subsecuencia creciente del orden
  // canónico y, para estar completo, coincidir exactamente con él.
  const presentCanonicalInDeclaredOrder = sections.filter((s) =>
    canonicalSet.has(s),
  ) as PedagogicalSection[];

  const outOfOrder = !isCanonicalOrder(
    presentCanonicalInDeclaredOrder,
    canonical,
  );

  const complete =
    missing.length === 0 && unexpected.length === 0 && !outOfOrder;

  const affected = new Set<string>();
  for (const m of missing) affected.add(m);
  for (const u of unexpected) affected.add(u);
  if (outOfOrder) {
    for (const s of firstOutOfOrderSections(presentCanonicalInDeclaredOrder)) {
      affected.add(s);
    }
  }

  return {
    complete,
    missing,
    unexpected,
    outOfOrder,
    affectedSections: [...affected],
  };
}

/**
 * Comprueba que `sequence` (secciones canónicas presentes, en orden declarado)
 * respete el orden canónico: cada sección debe aparecer en una posición igual o
 * mayor que la anterior según el índice canónico, y sin repeticiones.
 */
function isCanonicalOrder(
  sequence: readonly PedagogicalSection[],
  canonical: readonly PedagogicalSection[],
): boolean {
  const indexOf = (s: PedagogicalSection) => canonical.indexOf(s);
  let last = -1;
  for (const s of sequence) {
    const idx = indexOf(s);
    if (idx <= last) {
      return false;
    }
    last = idx;
  }
  return true;
}

/**
 * Devuelve las secciones involucradas en la primera ruptura del orden canónico,
 * para poder señalarlas como afectadas (Requisito 7.5).
 */
function firstOutOfOrderSections(
  sequence: readonly PedagogicalSection[],
): PedagogicalSection[] {
  const canonical = PEDAGOGICAL_SECTIONS;
  const indexOf = (s: PedagogicalSection) => canonical.indexOf(s);
  let last = -1;
  let prev: PedagogicalSection | null = null;
  for (const s of sequence) {
    const idx = indexOf(s);
    if (idx <= last && prev !== null) {
      return [prev, s];
    }
    last = idx;
    prev = s;
  }
  return [];
}

// ---------------------------------------------------------------------------
// Categoría única por concepto (Requisitos 18.2, 18.3)
// ---------------------------------------------------------------------------

/** Resultado de validar la categoría única por concepto (Req 18.2, 18.3). */
export interface ConceptCategoryValidation {
  valid: boolean;
  /** Ids de conceptos sin ninguna categoría. */
  withoutCategory: string[];
  /** Ids de conceptos con más de una categoría. */
  withMultipleCategories: string[];
}

/**
 * Devuelve el número de categorías declaradas por un concepto, combinando los
 * dos modos de declaración (`category` singular y `categories` lista).
 */
function conceptCategoryCount(concept: ConceptLike): number {
  if (concept.categories !== undefined) {
    return new Set(concept.categories).size;
  }
  return concept.category === undefined ? 0 : 1;
}

/**
 * Comprueba que cada concepto técnico tiene **exactamente una** categoría del
 * conjunto `{Kubernetes, Tetragon, eBPF, AWS-EKS}` (Requisitos 18.2, 18.3): ni
 * conceptos sin categoría ni con más de una.
 */
export function validateConceptCategories(
  concepts: readonly ConceptLike[],
): ConceptCategoryValidation {
  const withoutCategory: string[] = [];
  const withMultiple: string[] = [];

  for (const concept of concepts) {
    const count = conceptCategoryCount(concept);
    if (count === 0) {
      withoutCategory.push(concept.id);
    } else if (count > 1) {
      withMultiple.push(concept.id);
    }
  }

  return {
    valid: withoutCategory.length === 0 && withMultiple.length === 0,
    withoutCategory: unique(withoutCategory),
    withMultipleCategories: unique(withMultiple),
  };
}

// ---------------------------------------------------------------------------
// Orden de introducción de tipos de evento y selectores
// ---------------------------------------------------------------------------

/**
 * Un módulo con los tipos de evento que introduce, para validar su orden de
 * aparición a lo largo del recorrido (Requisito 14.1).
 */
export interface ModuleEvents {
  slug: string;
  order?: number;
  /** Tipos de evento introducidos en este módulo. */
  events: readonly EventType[];
}

/**
 * Un módulo con los selectores de TracingPolicy que introduce (Req 16.2, 16.3).
 * Cada entrada de `policies` es el conjunto de selectores de una policy: una
 * policy con dos o más selectores cuenta como "combinada".
 */
export interface ModulePolicies {
  slug: string;
  order?: number;
  /** Lista de policies; cada policy es su conjunto de selectores simples. */
  policies: readonly (readonly SimpleSelector[])[];
}

/** Resultado de una validación de orden con la discrepancia identificable. */
export interface OrderValidation {
  valid: boolean;
  /** Descripción de la primera violación de orden detectada, si la hay. */
  violations: string[];
}

/**
 * Valida que la primera aparición de cada tipo de evento respete la secuencia
 * `process_exec → process_exit → file → network`, cubriendo los cuatro antes de
 * combinarlos en un mismo módulo (Requisito 14.1).
 *
 * @param modules Módulos con los eventos que introducen (se ordenan por `order`).
 */
export function validateEventOrder(
  modules: readonly ModuleEvents[],
): OrderValidation {
  const ordered = sortByOrder(modules);
  const violations: string[] = [];

  const firstSeen = new Map<EventType, number>();
  let position = 0;
  for (const module of ordered) {
    // Combinar varios tipos nuevos en un mismo módulo solo es válido una vez
    // que los tipos previos ya se han introducido individualmente. Se detecta
    // comprobando el orden de primera aparición global.
    for (const event of module.events) {
      if (!firstSeen.has(event)) {
        firstSeen.set(event, position);
      }
    }
    position += 1;
  }

  // La secuencia de primeras apariciones debe respetar EVENT_TYPE_ORDER.
  let lastPos = -1;
  for (const event of EVENT_TYPE_ORDER) {
    const pos = firstSeen.get(event);
    if (pos === undefined) {
      // Un evento no introducido no viola el orden por sí mismo; se omite.
      continue;
    }
    if (pos < lastPos) {
      violations.push(
        `El evento "${event}" aparece antes que un evento anterior en el orden requerido (${EVENT_TYPE_ORDER.join(' → ')}).`,
      );
    }
    lastPos = Math.max(lastPos, pos);
  }

  return { valid: violations.length === 0, violations };
}

/**
 * Valida el orden de introducción de selectores de TracingPolicy
 * (Requisitos 16.2, 16.3):
 * - la primera aparición de cada selector respeta
 *   `podSelector → matchLabels → matchBinaries → matchArgs`;
 * - toda policy de un único selector aparece antes que cualquier policy que
 *   combine dos o más selectores (`combinados`).
 *
 * @param modules Módulos con las policies que introducen (se ordenan por `order`).
 */
export function validateSelectorOrder(
  modules: readonly ModulePolicies[],
): OrderValidation {
  const ordered = sortByOrder(modules);
  const violations: string[] = [];

  const firstSelectorPos = new Map<SimpleSelector, number>();
  let firstSinglePos = Number.POSITIVE_INFINITY;
  let firstCombinedPos = Number.POSITIVE_INFINITY;

  let position = 0;
  for (const module of ordered) {
    for (const policy of module.policies) {
      const selectors = unique([...policy]);
      const isCombined = selectors.length >= 2;

      if (isCombined) {
        firstCombinedPos = Math.min(firstCombinedPos, position);
      } else if (selectors.length === 1) {
        firstSinglePos = Math.min(firstSinglePos, position);
      }

      for (const selector of selectors) {
        if (!firstSelectorPos.has(selector)) {
          firstSelectorPos.set(selector, position);
        }
      }
    }
    position += 1;
  }

  // Orden de primera aparición de cada selector simple.
  let lastPos = -1;
  for (const selector of SIMPLE_SELECTORS) {
    const pos = firstSelectorPos.get(selector);
    if (pos === undefined) {
      continue;
    }
    if (pos < lastPos) {
      violations.push(
        `El selector "${selector}" aparece antes que un selector anterior en el orden requerido (${SIMPLE_SELECTORS.join(' → ')}).`,
      );
    }
    lastPos = Math.max(lastPos, pos);
  }

  // Toda policy de un único selector precede a cualquier policy combinada.
  if (firstCombinedPos < firstSinglePos) {
    violations.push(
      'Una policy que combina selectores aparece antes que alguna policy de un único selector.',
    );
  }

  return { valid: violations.length === 0, violations };
}

// ---------------------------------------------------------------------------
// Posicionamiento de la observabilidad (Requisitos 22.1, 22.2)
// ---------------------------------------------------------------------------

/**
 * Marcadores de posición (por `order`) de los módulos relevantes para la
 * observabilidad. `undefined` indica que el módulo correspondiente no se ha
 * localizado en el recorrido.
 */
export interface ObservabilityMarkers {
  /** `order` del módulo que presenta Tetragon (Requisito 22.1). */
  tetragonIntroOrder?: number;
  /** `order` del módulo que introduce la observabilidad (Requisito 22.1). */
  observabilityOrder?: number;
  /** `order` del módulo con `tetra getevents` (Requisito 22.2). */
  tetraGeteventsOrder?: number;
  /** `order` del módulo con el pipeline Tetragon → Loki/Grafana (Req 22.2). */
  lokiGrafanaOrder?: number;
}

/** Resultado de validar el posicionamiento de la observabilidad. */
export interface ObservabilityValidation {
  valid: boolean;
  violations: string[];
}

/**
 * Valida el posicionamiento de la observabilidad (Requisitos 22.1, 22.2):
 * - la observabilidad se introduce **después** del módulo que presenta Tetragon;
 * - el módulo con `tetra getevents` aparece **antes** que el del pipeline
 *   Tetragon → Loki → Grafana.
 *
 * Si falta algún marcador, esa comprobación concreta no puede evaluarse y se
 * reporta como violación identificable.
 */
export function validateObservabilityPlacement(
  markers: ObservabilityMarkers,
): ObservabilityValidation {
  const violations: string[] = [];
  const {
    tetragonIntroOrder,
    observabilityOrder,
    tetraGeteventsOrder,
    lokiGrafanaOrder,
  } = markers;

  // Requisito 22.1: observabilidad después de Tetragon.
  if (observabilityOrder === undefined || tetragonIntroOrder === undefined) {
    violations.push(
      'No se puede verificar que la observabilidad vaya después de Tetragon: falta el módulo de observabilidad o el que presenta Tetragon.',
    );
  } else if (observabilityOrder <= tetragonIntroOrder) {
    violations.push(
      `La observabilidad (order ${observabilityOrder}) no se introduce después del módulo que presenta Tetragon (order ${tetragonIntroOrder}).`,
    );
  }

  // Requisito 22.2: tetra getevents antes del pipeline Loki/Grafana.
  if (tetraGeteventsOrder === undefined || lokiGrafanaOrder === undefined) {
    violations.push(
      'No se puede verificar que `tetra getevents` vaya antes del pipeline Loki/Grafana: falta alguno de los dos módulos.',
    );
  } else if (tetraGeteventsOrder >= lokiGrafanaOrder) {
    violations.push(
      `El módulo con \`tetra getevents\` (order ${tetraGeteventsOrder}) no aparece antes que el del pipeline Loki/Grafana (order ${lokiGrafanaOrder}).`,
    );
  }

  return { valid: violations.length === 0, violations };
}

// ---------------------------------------------------------------------------
// Utilidades internas
// ---------------------------------------------------------------------------

/** Normaliza una lista de slugs o de objetos `{ slug }` a `string[]`. */
function normalizeSlugs(
  items: readonly string[] | readonly { slug: string }[],
): string[] {
  return items.map((item) => (typeof item === 'string' ? item : item.slug));
}

/**
 * Ordena módulos ascendentemente por `order`. Los módulos sin `order` se
 * colocan al final preservando su orden relativo de entrada (estable).
 */
function sortByOrder<T extends { order?: number }>(modules: readonly T[]): T[] {
  return modules
    .map((m, index) => ({ m, index }))
    .sort((a, b) => {
      const ao = a.m.order;
      const bo = b.m.order;
      if (ao === undefined && bo === undefined) return a.index - b.index;
      if (ao === undefined) return 1;
      if (bo === undefined) return -1;
      if (ao !== bo) return ao - bo;
      return a.index - b.index;
    })
    .map(({ m }) => m);
}

/** Devuelve los elementos únicos preservando el orden de primera aparición. */
function unique<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

// ---------------------------------------------------------------------------
// Validación cruzada por locale (capa aditiva, Requisitos 7.4, 11.2, 11.5)
// ---------------------------------------------------------------------------

/**
 * Locale por defecto cuando una entrada no declara `lang`. Coincide con el
 * Default_Locale del I18n_Router (`es`): el contenido histórico es español.
 */
export const DEFAULT_CONTENT_LOCALE = 'es';

/**
 * Devuelve el locale efectivo de una entrada: su `lang` declarado o
 * `DEFAULT_CONTENT_LOCALE` (`'es'`) cuando está ausente (Requisito 7.4).
 */
function localeOf(entry: { lang?: string }): string {
  return entry.lang ?? DEFAULT_CONTENT_LOCALE;
}

/**
 * Agrupa un conjunto de entradas por su locale (`lang`), tratando la ausencia
 * de `lang` como `DEFAULT_CONTENT_LOCALE` (`'es'`). Preserva el orden relativo
 * de entrada dentro de cada grupo (estable). Es la base para ejecutar las
 * validaciones cruzadas de forma independiente por locale: una variante
 * inválida de `en` no debe afectar a la validación de `es` ni viceversa
 * (Requisito 7.4).
 *
 * @returns Un objeto cuyas claves son los locales presentes y cuyos valores son
 *   las entradas de cada locale, en orden de aparición.
 */
export function groupByLocale<T extends { lang?: string }>(
  entries: readonly T[],
): Record<string, T[]> {
  const grouped: Record<string, T[]> = {};
  for (const entry of entries) {
    const locale = localeOf(entry);
    (grouped[locale] ??= []).push(entry);
  }
  return grouped;
}

/**
 * Resultado de validar la estructura del Tetragon_Project por locale
 * (Requisitos 6.1, 6.5, 7.4). Mapea cada locale presente a su
 * `StructureValidation` independiente; `valid` es el conjunto global (todos los
 * locales válidos) para una comprobación rápida.
 */
export interface StructureValidationByLocale {
  /** `true` sii la estructura es válida en TODOS los locales presentes. */
  valid: boolean;
  /** Resultado de `validateTetragonStructure` por locale. */
  byLocale: Record<string, StructureValidation>;
}

/**
 * Ejecuta `validateTetragonStructure` de forma independiente para cada locale
 * (Requisito 7.4): el conjunto de los 15 slugs esperados se valida por separado
 * en `es` y en `en`, de modo que una variante faltante o inválida en un locale
 * no rompe la validación del otro. Reutiliza la función base sin duplicar su
 * lógica.
 *
 * @param modules Módulos (con `slug` y, opcionalmente, `lang`) de todos los
 *   locales mezclados; se agrupan internamente por locale.
 * @param expected Lista de slugs esperados; por defecto el Tetragon_Project.
 */
export function validateStructureByLocale(
  modules: readonly { slug: string; lang?: string }[],
  expected: readonly string[] = TETRAGON_EXPECTED_SLUGS,
): StructureValidationByLocale {
  const grouped = groupByLocale(modules);
  const byLocale: Record<string, StructureValidation> = {};
  for (const [locale, entries] of Object.entries(grouped)) {
    byLocale[locale] = validateTetragonStructure(entries, expected);
  }
  return {
    valid: Object.values(byLocale).every((r) => r.valid),
    byLocale,
  };
}

/**
 * Resultado de validar las 8 secciones pedagógicas por locale (Requisitos 7.1,
 * 7.2, 7.4). Para cada locale, mapea el slug del módulo a su
 * `SectionsValidation`; `complete` es el conjunto global.
 */
export interface SectionsValidationByLocale {
  /** `true` sii todos los módulos de todos los locales están completos. */
  complete: boolean;
  /** Por locale, resultado de `validateSections` indexado por slug de módulo. */
  byLocale: Record<string, Record<string, SectionsValidation>>;
}

/**
 * Ejecuta `validateSections` de forma independiente por locale (Requisito 7.4),
 * validando las secciones de cada módulo dentro de su propio locale. Reutiliza
 * la función base sin duplicar su lógica.
 *
 * @param modules Módulos (con `slug`, `sections` y, opcionalmente, `lang`) de
 *   todos los locales mezclados.
 */
export function validateSectionsByLocale(
  modules: readonly ModuleLike[],
): SectionsValidationByLocale {
  const grouped = groupByLocale(modules);
  const byLocale: Record<string, Record<string, SectionsValidation>> = {};
  let complete = true;
  for (const [locale, entries] of Object.entries(grouped)) {
    const perModule: Record<string, SectionsValidation> = {};
    for (const module of entries) {
      const result = validateSections(module.sections);
      perModule[module.slug] = result;
      if (!result.complete) complete = false;
    }
    byLocale[locale] = perModule;
  }
  return { complete, byLocale };
}

/**
 * Resultado de validar la relación challenge↔solución por locale (Requisitos
 * 11.2, 11.5, 7.4). Mapea cada locale a su `ChallengeSolutionValidation`;
 * `valid` es el conjunto global.
 */
export interface ChallengeSolutionValidationByLocale {
  /** `true` sii la relación es válida en TODOS los locales presentes. */
  valid: boolean;
  /** Resultado de `validateChallengeSolutions` por locale. */
  byLocale: Record<string, ChallengeSolutionValidation>;
}

/**
 * Ejecuta `validateChallengeSolutions` de forma independiente por locale
 * (Requisitos 11.2, 11.5, 7.4): cada challenge solo se empareja con las
 * soluciones de su mismo locale, de modo que una referencia resuelta en `es` no
 * depende de la presencia de la variante `en` ni viceversa. Reutiliza la
 * función base sin duplicar su lógica.
 *
 * @param challenges Challenges de todos los locales mezclados.
 * @param solutions Soluciones de todos los locales mezcladas.
 */
export function validateChallengeSolutionsByLocale(
  challenges: readonly ChallengeLike[],
  solutions: readonly SolutionLike[],
): ChallengeSolutionValidationByLocale {
  const challengesByLocale = groupByLocale(challenges);
  const solutionsByLocale = groupByLocale(solutions);
  const locales = unique([
    ...Object.keys(challengesByLocale),
    ...Object.keys(solutionsByLocale),
  ]);

  const byLocale: Record<string, ChallengeSolutionValidation> = {};
  for (const locale of locales) {
    byLocale[locale] = validateChallengeSolutions(
      challengesByLocale[locale] ?? [],
      solutionsByLocale[locale] ?? [],
    );
  }
  return {
    valid: Object.values(byLocale).every((r) => r.valid),
    byLocale,
  };
}
