/**
 * Acceso a `localStorage` para el Progress_Tracker, con fallback tolerante.
 *
 * Este módulo aísla TODA la interacción con `localStorage` (leer/escribir la
 * clave `kll:progress:<projectSlug>`). La lógica pura del Progress_Tracker vive
 * en `lib/progress.ts` (cálculo de porcentaje, derivación de estado, sugerencia
 * de siguiente módulo) y no toca el DOM ni `localStorage`; esta separación
 * permite testear la lógica de forma determinista.
 *
 * Regla clave (Requisito 23.6): si `localStorage` no está disponible —porque no
 * existe (SSR/entorno sin `window`) o porque su acceso lanza excepción (modo
 * privado, cuota, políticas de privacidad)— este módulo NUNCA propaga la
 * excepción. En su lugar devuelve el estado que tenga en memoria más un flag
 * `noPersist: true`, de modo que la isla pueda mostrar el contenido educativo
 * igualmente y avisar de que el progreso no se guardará.
 *
 * Requisitos: 23.1 (persistencia local sin backend), 23.6 (fallback sin
 * localStorage).
 */

/**
 * Estados de progreso derivados de un módulo (Requisitos 5.3, 5.4, 23.2).
 *
 * Se declara localmente para evitar acoplar este módulo de acceso a
 * `lib/progress.ts` mientras se implementa en paralelo. La forma coincide con
 * el modelo de datos del Progress_Tracker descrito en el diseño; cuando
 * `lib/progress.ts` exporte sus tipos, ambas definiciones deben mantenerse
 * consistentes.
 */
export type ModuleStatus = 'NO_INICIADO' | 'EN_PROGRESO' | 'COMPLETADO';

/**
 * Progreso persistido de un único módulo dentro de un proyecto.
 *
 * - `lessonsCompleted`: ids de lecciones completadas.
 * - `lessonsTotal`: nº total de lecciones del módulo.
 * - `challengeCompleted`: si el Challenge del módulo está completado
 *   (Requisito 23.4).
 * - `status`: estado derivado (Requisitos 5.3, 5.4, 23.2).
 */
export interface ModuleProgress {
  lessonsCompleted: string[];
  lessonsTotal: number;
  challengeCompleted: boolean;
  status: ModuleStatus;
}

/**
 * Estado completo del Progress_Tracker para un proyecto, tal cual se serializa
 * bajo la clave `kll:progress:<projectSlug>`.
 */
export interface ProgressState {
  projectSlug: string;
  modules: Record<string, ModuleProgress>;
  updatedAt: string;
}

/**
 * Resultado de una lectura de progreso.
 *
 * - `state`: el estado leído, o `null` si no había nada persistido / no se pudo
 *   leer.
 * - `noPersist`: `true` cuando `localStorage` no está disponible y, por tanto,
 *   cualquier cambio solo vivirá en memoria (Requisito 23.6).
 */
export interface ReadResult {
  state: ProgressState | null;
  noPersist: boolean;
}

/**
 * Resultado de una escritura de progreso.
 *
 * - `state`: el estado que quedó vigente (el mismo que se intentó guardar).
 * - `noPersist`: `true` si `localStorage` no estaba disponible y el estado solo
 *   quedó en memoria del llamante (Requisito 23.6).
 */
export interface WriteResult {
  state: ProgressState;
  noPersist: boolean;
}

/** Prefijo de la clave de `localStorage` del Progress_Tracker. */
const KEY_PREFIX = 'kll:progress:';

/**
 * Construye la clave de `localStorage` para un proyecto: `kll:progress:<slug>`.
 */
export function storageKey(projectSlug: string): string {
  return `${KEY_PREFIX}${projectSlug}`;
}

/**
 * Devuelve la instancia de `localStorage` si está disponible y operativa, o
 * `null` en caso contrario. Nunca lanza: encapsula la detección exigida por el
 * Requisito 23.6.
 *
 * Se comprueba tanto la existencia (`window.localStorage`) como la operatividad
 * real (una escritura/borrado de prueba), porque en algunos entornos el objeto
 * existe pero su uso lanza (p. ej. modo privado o almacenamiento bloqueado).
 */
function getLocalStorage(): Storage | null {
  try {
    if (typeof globalThis === 'undefined') return null;
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    if (!ls) return null;
    // Prueba de operatividad: algunos navegadores exponen el objeto pero lanzan
    // al escribir. Un ciclo set/remove confirma que se puede usar de verdad.
    const probe = '__kll_probe__';
    ls.setItem(probe, probe);
    ls.removeItem(probe);
    return ls;
  } catch {
    return null;
  }
}

/**
 * Lee el estado de progreso de un proyecto desde `localStorage`.
 *
 * - Si `localStorage` no está disponible, devuelve `{ state: null, noPersist:
 *   true }` sin lanzar (Requisito 23.6).
 * - Si no hay nada guardado o el JSON es inválido, devuelve `{ state: null,
 *   noPersist: false }`.
 * - Si hay un estado válido, lo devuelve con `noPersist: false`.
 */
export function readProgress(projectSlug: string): ReadResult {
  const ls = getLocalStorage();
  if (!ls) {
    return { state: null, noPersist: true };
  }
  try {
    const raw = ls.getItem(storageKey(projectSlug));
    if (raw === null) {
      return { state: null, noPersist: false };
    }
    const state = parseProgress(raw, projectSlug);
    return { state, noPersist: false };
  } catch {
    // Un fallo de lectura/parseo no debe romper la experiencia: se degrada a
    // "sin estado guardado", pero la persistencia sigue considerándose posible.
    return { state: null, noPersist: false };
  }
}

/**
 * Escribe el estado de progreso de un proyecto en `localStorage`.
 *
 * Siempre devuelve el `state` recibido para que el llamante lo conserve en
 * memoria. Si `localStorage` no está disponible o la escritura falla, devuelve
 * `noPersist: true` y no propaga la excepción (Requisito 23.6).
 */
export function writeProgress(state: ProgressState): WriteResult {
  const ls = getLocalStorage();
  if (!ls) {
    return { state, noPersist: true };
  }
  try {
    ls.setItem(storageKey(state.projectSlug), JSON.stringify(state));
    return { state, noPersist: false };
  } catch {
    return { state, noPersist: true };
  }
}

/**
 * Parsea el JSON persistido en un `ProgressState`, o `null` si no cumple la
 * forma esperada. No lanza ante JSON malformado o estructura inesperada: el
 * llamante trata `null` como "sin estado guardado".
 */
function parseProgress(raw: string, projectSlug: string): ProgressState | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data)) return null;

  const modulesRaw = data.modules;
  if (!isRecord(modulesRaw)) return null;

  const modules: Record<string, ModuleProgress> = {};
  for (const [moduleSlug, value] of Object.entries(modulesRaw)) {
    const parsed = parseModuleProgress(value);
    if (parsed === null) return null;
    modules[moduleSlug] = parsed;
  }

  // `projectSlug` del payload debe existir; si difiere del solicitado, se
  // prioriza el solicitado para mantener la coherencia con la clave leída.
  const payloadSlug =
    typeof data.projectSlug === 'string' ? data.projectSlug : projectSlug;

  const updatedAt =
    typeof data.updatedAt === 'string' ? data.updatedAt : new Date(0).toISOString();

  return {
    projectSlug: payloadSlug,
    modules,
    updatedAt,
  };
}

/** Parsea el progreso de un módulo, o `null` si la forma es inválida. */
function parseModuleProgress(value: unknown): ModuleProgress | null {
  if (!isRecord(value)) return null;

  const { lessonsCompleted, lessonsTotal, challengeCompleted, status } = value;

  if (!Array.isArray(lessonsCompleted)) return null;
  if (!lessonsCompleted.every((l): l is string => typeof l === 'string')) return null;
  if (typeof lessonsTotal !== 'number' || !Number.isFinite(lessonsTotal)) return null;
  if (typeof challengeCompleted !== 'boolean') return null;
  if (!isModuleStatus(status)) return null;

  return {
    lessonsCompleted: [...lessonsCompleted],
    lessonsTotal,
    challengeCompleted,
    status,
  };
}

/** Type guard: `value` es un objeto plano (registro clave→valor). */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Type guard: `value` es un `ModuleStatus` válido. */
function isModuleStatus(value: unknown): value is ModuleStatus {
  return value === 'NO_INICIADO' || value === 'EN_PROGRESO' || value === 'COMPLETADO';
}
