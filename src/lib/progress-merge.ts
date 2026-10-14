/**
 * progress-merge.ts — fusión pura de dos estados de progreso (estrategia unión).
 *
 * Cuando un usuario inicia sesión, su progreso LOCAL (localStorage, de cuando
 * era invitado o de este dispositivo) debe combinarse con el de su CUENTA
 * (DynamoDB, posiblemente de otro dispositivo) sin perder avance. La estrategia
 * es la **unión (OR) no destructiva**: un módulo cuenta como COMPLETADO si lo
 * está en cualquiera de los dos lados; las lecciones completadas se unen; el
 * challenge se considera hecho si lo estaba en alguno. Nunca se degrada un
 * módulo de COMPLETADO a un estado inferior.
 *
 * Es una función PURA y determinista (sin acceso a red ni almacenamiento),
 * objetivo natural del property-based testing.
 */
import type { ModuleProgress, ProgressState, ModuleStatus } from './storage';

/** Rango de "fuerza" de un estado, para quedarnos con el más avanzado. */
const STATUS_RANK: Record<ModuleStatus, number> = {
  NO_INICIADO: 0,
  EN_PROGRESO: 1,
  COMPLETADO: 2,
};

/** Devuelve el estado más avanzado de los dos (por `STATUS_RANK`). */
function strongerStatus(a: ModuleStatus, b: ModuleStatus): ModuleStatus {
  return STATUS_RANK[a] >= STATUS_RANK[b] ? a : b;
}

/** Une dos progresos de un MISMO módulo (OR no destructivo). */
function mergeModule(a: ModuleProgress, b: ModuleProgress): ModuleProgress {
  // Unión de lecciones completadas (sin duplicados, orden estable a→b).
  const lessons = Array.from(new Set([...a.lessonsCompleted, ...b.lessonsCompleted]));
  const challengeCompleted = a.challengeCompleted || b.challengeCompleted;
  // El total declarado: el mayor de los dos (0 si ninguno lo informa).
  const lessonsTotal = Math.max(a.lessonsTotal ?? 0, b.lessonsTotal ?? 0);
  // El estado resultante es el más avanzado de ambos (nunca se degrada).
  const status = strongerStatus(a.status, b.status);
  return { lessonsCompleted: lessons, lessonsTotal, challengeCompleted, status };
}

/**
 * Fusiona dos `ProgressState` del mismo proyecto con estrategia unión (OR).
 *
 * - Un módulo presente en un solo lado se conserva tal cual.
 * - Un módulo presente en ambos se fusiona con `mergeModule` (OR).
 * - `updatedAt` resultante es el más reciente de los dos.
 * - `projectSlug` se toma de `a` (ambos deben ser del mismo proyecto; el
 *   llamante lo garantiza).
 *
 * Es conmutativa en el sentido observable (el conjunto de módulos y su estado
 * resultante no depende del orden de los argumentos) e idempotente
 * (`merge(x, x) === x` en contenido).
 *
 * @param a Un estado (p. ej. el local).
 * @param b El otro estado (p. ej. el de la cuenta). Puede ser `null`.
 */
export function mergeProgress(
  a: ProgressState | null,
  b: ProgressState | null,
): ProgressState | null {
  if (!a) return b;
  if (!b) return a;

  const modules: Record<string, ModuleProgress> = {};
  const slugs = new Set([...Object.keys(a.modules), ...Object.keys(b.modules)]);
  for (const slug of slugs) {
    const ma = a.modules[slug];
    const mb = b.modules[slug];
    if (ma && mb) modules[slug] = mergeModule(ma, mb);
    else modules[slug] = (ma ?? mb)!;
  }

  const updatedAt =
    (a.updatedAt ?? '') >= (b.updatedAt ?? '') ? a.updatedAt : b.updatedAt;

  return { projectSlug: a.projectSlug, modules, updatedAt };
}
