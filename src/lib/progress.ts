/**
 * Lógica pura del Progress_Tracker.
 *
 * Este módulo contiene ÚNICAMENTE funciones puras y deterministas: cálculo del
 * estado de un módulo, del porcentaje de progreso del proyecto y de la
 * sugerencia de siguiente módulo. No toca el DOM ni `localStorage` (ese acceso
 * vive en `src/lib/storage.ts`), de modo que la lógica de progreso puede
 * testearse de forma aislada y reproducible.
 *
 * Requisitos: 5.3, 5.4, 23.2, 23.3, 23.4, 23.5.
 */

/**
 * Estado de progreso de un módulo (Requisitos 5.3, 5.4).
 * - `NO_INICIADO`: sin lecciones completadas y challenge no completado.
 * - `EN_PROGRESO`: al menos una lección o el challenge completados, pero no todo.
 * - `COMPLETADO`: todas las lecciones completadas y el challenge completado.
 */
export type ModuleStatus = 'NO_INICIADO' | 'EN_PROGRESO' | 'COMPLETADO';

/**
 * Progreso registrado de un módulo tal como se persiste en el Progress_Tracker.
 * El campo `status` del modelo persistido es derivado; estas funciones lo
 * calculan a partir de los datos crudos (`lessonsCompleted`, `lessonsTotal`,
 * `challengeCompleted`), que son la fuente de verdad.
 */
export interface ModuleProgress {
  /** Ids de las lecciones marcadas como completadas. */
  lessonsCompleted: readonly string[];
  /** Número total de lecciones del módulo. */
  lessonsTotal: number;
  /** Si el challenge del módulo se ha completado (Requisito 23.4). */
  challengeCompleted: boolean;
}

/**
 * Un módulo del Learning_Path con su posición en la secuencia. `order` define
 * el orden ascendente por el que se recorre la ruta (Requisitos 5.1, 23.5).
 */
export interface OrderedModule {
  /** Slug único del módulo (p. ej. `01-introduction`). */
  slug: string;
  /** Posición en la secuencia; menor `order` va antes. */
  order: number;
}

/**
 * Deriva el estado de un módulo a partir de su progreso crudo
 * (Requisitos 5.3, 5.4, 23.2).
 *
 * Reglas:
 * - `COMPLETADO`: todas las lecciones completadas **y** el challenge completado.
 * - `NO_INICIADO`: ninguna lección completada **y** el challenge no completado
 *   (equivale también a la ausencia de registro, Requisito 5.4).
 * - `EN_PROGRESO`: cualquier otro caso intermedio.
 *
 * Se considera "todas las lecciones completadas" cuando el número de lecciones
 * completadas es mayor o igual al total declarado. Un módulo con
 * `lessonsTotal = 0` tiene todas sus lecciones (vacuamente) completadas, por lo
 * que su estado depende únicamente del challenge.
 */
export function deriveModuleStatus(progress: ModuleProgress): ModuleStatus {
  const total = Math.max(0, progress.lessonsTotal);
  const completedCount = countCompletedLessons(progress, total);
  const allLessonsDone = completedCount >= total;
  const anyLessonDone = completedCount > 0;

  if (allLessonsDone && progress.challengeCompleted) {
    return 'COMPLETADO';
  }
  if (!anyLessonDone && !progress.challengeCompleted) {
    return 'NO_INICIADO';
  }
  return 'EN_PROGRESO';
}

/**
 * Indica si un módulo está completado: todas sus lecciones y su challenge
 * completos (Requisitos 23.2, 23.4). Es equivalente a
 * `deriveModuleStatus(progress) === 'COMPLETADO'`.
 */
export function isModuleCompleted(progress: ModuleProgress): boolean {
  return deriveModuleStatus(progress) === 'COMPLETADO';
}

/**
 * Cuenta las lecciones completadas de forma robusta: descarta ids duplicados y
 * nunca supera el total declarado, para que el conteo sea coherente aunque el
 * estado persistido contenga entradas repetidas o de más.
 */
function countCompletedLessons(progress: ModuleProgress, total: number): number {
  const unique = new Set(progress.lessonsCompleted);
  return Math.min(unique.size, total);
}

/**
 * Calcula el porcentaje de progreso de un proyecto (Requisito 23.3).
 *
 * Fórmula: `floor(100 * módulosCompletados / totalMódulos)`, un entero en el
 * rango `[0, 100]`. Si el proyecto no tiene módulos (`total = 0`), se devuelve
 * `0` para evitar una división por cero.
 *
 * @param completed Número de módulos con estado `COMPLETADO`.
 * @param total Número total de módulos del proyecto.
 */
export function progressPercentage(completed: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  const clampedCompleted = Math.min(Math.max(0, completed), total);
  return Math.floor((100 * clampedCompleted) / total);
}

/**
 * Calcula el porcentaje de progreso de un proyecto a partir del mapa de
 * progreso por módulo. Cuenta los módulos completados aplicando las reglas de
 * `isModuleCompleted` y delega en `progressPercentage` (Requisitos 23.2, 23.3).
 *
 * @param modules Mapa de `slug` de módulo a su progreso crudo.
 * @param total Total de módulos del proyecto. Por defecto, el número de entradas
 *   del mapa.
 */
export function projectProgressPercentage(
  modules: Readonly<Record<string, ModuleProgress>>,
  total: number = Object.keys(modules).length,
): number {
  const completed = Object.values(modules).filter(isModuleCompleted).length;
  return progressPercentage(completed, total);
}

/**
 * Sugiere el siguiente módulo no completado tras completar `currentSlug`
 * (Requisito 23.5).
 *
 * Regla: se sugiere el módulo no completado de **menor `order` que sea mayor**
 * que el del módulo actual; si no hay ninguno posterior sin completar, se
 * sugiere el módulo no completado de **menor `order`** (envolviendo hacia el
 * inicio). Si todos los módulos están completados, devuelve `null`.
 *
 * @param modules Lista de módulos con su `order` (no necesita venir ordenada).
 * @param completedSlugs Conjunto de slugs de módulos ya completados.
 * @param currentSlug Slug del módulo recién completado que fija el punto de
 *   referencia. Si es desconocido o se omite, se toma el no completado de menor
 *   `order`.
 * @returns El slug sugerido, o `null` si no queda ninguno por completar.
 */
export function suggestNextModule(
  modules: readonly OrderedModule[],
  completedSlugs: ReadonlySet<string> | readonly string[],
  currentSlug?: string,
): string | null {
  const completed =
    completedSlugs instanceof Set
      ? completedSlugs
      : new Set(completedSlugs as readonly string[]);

  const pending = modules
    .filter((m) => !completed.has(m.slug))
    .slice()
    .sort(byOrderThenSlug);

  if (pending.length === 0) {
    return null;
  }

  const current = modules.find((m) => m.slug === currentSlug);
  if (current) {
    const after = pending.find((m) => m.order > current.order);
    if (after) {
      return after.slug;
    }
  }

  // No hay pendiente posterior (o no se conoce el actual): el de menor `order`.
  return pending[0].slug;
}

/**
 * Comparador estable por `order` ascendente; ante empate de `order`, ordena por
 * `slug` para que la elección sea determinista.
 */
function byOrderThenSlug(a: OrderedModule, b: OrderedModule): number {
  if (a.order !== b.order) {
    return a.order - b.order;
  }
  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
}
