/**
 * Construcción del Learning_Path: lógica pura de ordenación y asociación de
 * dificultad + estado de progreso de los módulos de un proyecto.
 *
 * Este módulo es PURO y determinista: no toca el DOM ni `localStorage`. Toma la
 * lista de módulos declarados (con su `order`, `title` y `difficulty`) más el
 * progreso crudo por módulo, y produce la secuencia ordenada que la isla
 * `LearningPathList` renderiza. El acceso a `localStorage` vive en
 * `lib/storage.ts` y la derivación de estado en `lib/progress.ts`; aquí se
 * reutiliza esa lógica para que el Learning_Path sea testeable de forma aislada.
 *
 * Reglas (Requisitos 5.1, 5.2, 5.3, 5.5):
 * - Ordenar los módulos ascendentemente por `order` (Requisito 5.1).
 * - Excluir los módulos sin `order` (posición indefinida), preservando el orden
 *   relativo del resto y emitiendo un aviso por cada exclusión (Requisito 5.5).
 * - Asociar a cada módulo su `Difficulty_Level` (Requisito 5.2) y su estado de
 *   progreso derivado `NO_INICIADO | EN_PROGRESO | COMPLETADO` (Requisito 5.3),
 *   usando `NO_INICIADO` cuando no hay registro de progreso (Requisito 5.4).
 *
 * Requisitos: 5.1, 5.2, 5.3, 5.5.
 */
import type { Difficulty } from './schema';
import {
  deriveModuleStatus,
  type ModuleProgress,
  type ModuleStatus,
} from './progress';

/**
 * Un módulo tal como lo declara el contenido, antes de construir el
 * Learning_Path. El campo `order` es la posición en la secuencia; cuando falta
 * (`undefined`/`null`), el módulo no tiene posición definida y se excluye de la
 * ruta (Requisito 5.5).
 */
export interface LearningPathInput {
  /** Slug único del módulo (p. ej. `01-introduction`). */
  slug: string;
  /** Posición en la secuencia; si falta, el módulo se excluye (Requisito 5.5). */
  order?: number | null;
  /** Título legible del módulo. */
  title: string;
  /** Nivel de dificultad del módulo (Requisito 5.2). */
  difficulty: Difficulty;
}

/**
 * Una entrada del Learning_Path ya resuelta: posición, metadatos y estado de
 * progreso derivado. `order` aquí es siempre un número (las entradas sin
 * posición se han excluido).
 */
export interface LearningPathEntry {
  /** Slug único del módulo. */
  slug: string;
  /** Posición en la secuencia (ascendente). */
  order: number;
  /** Título legible del módulo. */
  title: string;
  /** Nivel de dificultad del módulo (Requisito 5.2). */
  difficulty: Difficulty;
  /** Estado de progreso derivado del módulo (Requisitos 5.3, 5.4). */
  status: ModuleStatus;
}

/**
 * Aviso emitido por un módulo excluido del Learning_Path por carecer de
 * posición (Requisito 5.5). Permite que la UI muestre "el módulo no está
 * disponible en la ruta" identificando cuál.
 */
export interface ExcludedModule {
  /** Slug del módulo excluido. */
  slug: string;
  /** Título del módulo excluido (para el aviso). */
  title: string;
  /** Motivo de la exclusión. */
  reason: 'missing-order';
}

/**
 * Resultado de construir el Learning_Path.
 *
 * - `entries`: módulos con posición, ordenados ascendentemente por `order`,
 *   cada uno con su dificultad y estado derivado.
 * - `excluded`: módulos descartados por no tener posición, en el orden relativo
 *   en que aparecían en la entrada, con su aviso (Requisito 5.5).
 */
export interface LearningPath {
  entries: LearningPathEntry[];
  excluded: ExcludedModule[];
}

/**
 * Progreso crudo del Progress_Tracker tal como lo necesita este módulo: por
 * `slug` de módulo, los datos para derivar su estado. Se usa la forma de
 * `ModuleProgress` de `lib/progress.ts`, que es la fuente de verdad.
 */
export type ProgressBySlug = Readonly<Record<string, ModuleProgress>>;

/**
 * Construye el Learning_Path de un proyecto a partir de los módulos declarados y
 * el progreso crudo por módulo (Requisitos 5.1, 5.2, 5.3, 5.5).
 *
 * - Separa los módulos sin `order` (posición indefinida) y los devuelve en
 *   `excluded` conservando el orden relativo en que llegaron (Requisito 5.5).
 * - Ordena los módulos restantes ascendentemente por `order`; ante empate de
 *   `order`, desempata por `slug` para que la secuencia sea determinista
 *   (Requisito 5.1).
 * - Asocia a cada módulo su `Difficulty_Level` (Requisito 5.2) y su estado de
 *   progreso derivado; si no hay registro para el módulo, el estado es
 *   `NO_INICIADO` (Requisitos 5.3, 5.4).
 *
 * La entrada no se muta: el orden relativo original solo se usa para preservar
 * el de los módulos excluidos.
 *
 * @param modules Módulos declarados del proyecto (no necesita venir ordenada).
 * @param progress Mapa de `slug` de módulo a su progreso crudo. Por defecto,
 *   vacío (todos los módulos quedan `NO_INICIADO`).
 */
export function buildLearningPath(
  modules: readonly LearningPathInput[],
  progress: ProgressBySlug = {},
): LearningPath {
  const excluded: ExcludedModule[] = [];
  const positioned: LearningPathInput[] = [];

  // Un solo recorrido preserva el orden relativo tanto de incluidos como de
  // excluidos antes de ordenar.
  for (const module of modules) {
    if (hasOrder(module.order)) {
      positioned.push(module);
    } else {
      excluded.push({
        slug: module.slug,
        title: module.title,
        reason: 'missing-order',
      });
    }
  }

  const entries = positioned
    .slice()
    .sort(byOrderThenSlug)
    .map((module) => toEntry(module, progress[module.slug]));

  return { entries, excluded };
}

/**
 * Indica si un `order` define una posición válida en la secuencia. Se consideran
 * sin posición `undefined`, `null` y los valores no finitos (`NaN`, `Infinity`),
 * de modo que un `order` corrupto se excluya en lugar de romper la ordenación.
 */
function hasOrder(order: number | null | undefined): order is number {
  return typeof order === 'number' && Number.isFinite(order);
}

/**
 * Convierte un módulo con posición en una entrada del Learning_Path, derivando
 * su estado de progreso. Sin registro de progreso ⇒ `NO_INICIADO`
 * (Requisito 5.4).
 */
function toEntry(
  module: LearningPathInput,
  progress: ModuleProgress | undefined,
): LearningPathEntry {
  const status: ModuleStatus = progress
    ? deriveModuleStatus(progress)
    : 'NO_INICIADO';

  return {
    slug: module.slug,
    // `hasOrder` ya garantizó que `order` es un número finito.
    order: module.order as number,
    title: module.title,
    difficulty: module.difficulty,
    status,
  };
}

/**
 * Comparador estable por `order` ascendente; ante empate de `order`, ordena por
 * `slug` para que la secuencia resultante sea determinista.
 */
function byOrderThenSlug(a: LearningPathInput, b: LearningPathInput): number {
  const orderA = a.order as number;
  const orderB = b.order as number;
  if (orderA !== orderB) {
    return orderA - orderB;
  }
  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
}
