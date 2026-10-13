/**
 * Preferencia de idioma de Kubedu (Language_Preference) para Guest.
 *
 * Este módulo aísla TODA la interacción con `localStorage` relativa a la
 * preferencia de idioma: una **clave única** `kubedu:lang` cuyo valor es el
 * código del locale (`es`/`en`). La lógica pura de validación de locale vive en
 * `src/i18n/routing.ts` (`isSupportedLocale`) y la de resolución de locale a
 * partir de la ruta en `localeFromPath`; aquí solo se añade la capa de
 * persistencia tolerante y la aplicación de la preferencia preservando el path.
 *
 * Se imita el patrón de `src/lib/storage.ts`: la disponibilidad de
 * `localStorage` se detecta con una prueba de operatividad real (ciclo
 * `setItem`/`removeItem`), porque en algunos entornos el objeto existe pero su
 * uso lanza (modo privado, cuota, políticas de privacidad, SSR sin `window`).
 *
 * Regla clave (Requisito 12.6): ni la lectura ni la escritura propagan NUNCA una
 * excepción. Si `localStorage` no está disponible, la lectura devuelve `null` y
 * la escritura devuelve `{ noPersist: true }`, de modo que la resolución del
 * locale caiga al de la URL sin errores.
 *
 * Requisitos: 12.1 (recordar la preferencia), 12.2 (clave única con fallback),
 * 12.4 (aplicar la preferencia sin alterar el path / CloudFront_Links), 12.5
 * (ignorar valores fuera de Supported_Locales), 12.6 (nunca lanzar).
 */
import { isSupportedLocale, localeFromPath } from '../i18n/routing';
import { DEFAULT_LOCALE, type Locale } from '../i18n/index';

/**
 * Clave única de `localStorage` de la Language_Preference (Requisito 12.2). Su
 * valor es el código del locale (`es`/`en`), no un JSON.
 */
const KEY = 'kubedu:lang';

/**
 * Resultado de una escritura de preferencia.
 *
 * - `noPersist`: `true` si `localStorage` no estaba disponible y, por tanto, la
 *   preferencia no quedó guardada (Requisito 12.6). `false` cuando se persistió
 *   con éxito.
 */
export interface WritePreferenceResult {
  noPersist: boolean;
}

/**
 * Resultado de aplicar la preferencia de idioma a una ruta.
 *
 * - `locale`: el locale efectivo (el de la preferencia si es válida; si no, el
 *   resuelto a partir del path).
 * - `path`: la ruta **sin modificar** respecto a la entrada (Requisito 12.4):
 *   aplicar la preferencia nunca añade ni elimina prefijo de locale, para no
 *   romper los CloudFront_Links ya publicados.
 */
export interface AppliedPreference {
  locale: Locale;
  path: string;
}

/**
 * Devuelve la instancia de `localStorage` si está disponible y operativa, o
 * `null` en caso contrario. Nunca lanza: encapsula la detección exigida por el
 * Requisito 12.6, imitando el guard de `src/lib/storage.ts`.
 *
 * Se comprueba tanto la existencia (`globalThis.localStorage`) como la
 * operatividad real (un ciclo `setItem`/`removeItem` de prueba), porque en
 * algunos entornos el objeto existe pero su uso lanza (p. ej. modo privado o
 * almacenamiento bloqueado).
 */
function getLocalStorage(): Storage | null {
  try {
    if (typeof globalThis === 'undefined') return null;
    const ls = (globalThis as { localStorage?: Storage }).localStorage;
    if (!ls) return null;
    // Prueba de operatividad: algunos navegadores exponen el objeto pero lanzan
    // al escribir. Un ciclo set/remove confirma que se puede usar de verdad.
    const probe = '__lumen_lang_probe__';
    ls.setItem(probe, probe);
    ls.removeItem(probe);
    return ls;
  } catch {
    return null;
  }
}

/**
 * Lee la Language_Preference persistida en `localStorage`.
 *
 * - Si `localStorage` no está disponible, devuelve `null` sin lanzar (Requisito
 *   12.6).
 * - Si no hay nada guardado, devuelve `null`.
 * - Si el valor almacenado no pertenece a Supported_Locales, se ignora y
 *   devuelve `null` (Requisito 12.5), de modo que el locale se resuelva por la
 *   URL.
 * - Si hay un locale soportado guardado, lo devuelve.
 *
 * Es, junto con `writeLanguagePreference`, la unidad bajo test de la Property 11
 * (round-trip y tolerancia de la preferencia de idioma).
 */
export function readLanguagePreference(): Locale | null {
  const ls = getLocalStorage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(KEY);
    // Un valor ausente o fuera de Supported_Locales se trata como "sin
    // preferencia válida" (Requisito 12.5).
    return isSupportedLocale(raw) ? raw : null;
  } catch {
    // Un fallo de lectura no debe romper la experiencia: se degrada a "sin
    // preferencia" sin propagar la excepción (Requisito 12.6).
    return null;
  }
}

/**
 * Guarda la Language_Preference en `localStorage` bajo la clave única `KEY`,
 * escribiendo el código del locale (`es`/`en`) (Requisitos 12.1, 12.2).
 *
 * Nunca lanza (Requisito 12.6): si `localStorage` no está disponible o la
 * escritura falla, devuelve `{ noPersist: true }`; en caso de éxito,
 * `{ noPersist: false }`.
 *
 * Es, junto con `readLanguagePreference`, la unidad bajo test de la Property 11.
 */
export function writeLanguagePreference(locale: Locale): WritePreferenceResult {
  const ls = getLocalStorage();
  if (!ls) return { noPersist: true };
  try {
    ls.setItem(KEY, locale);
    return { noPersist: false };
  } catch {
    return { noPersist: true };
  }
}

/**
 * Aplica la Language_Preference a una ruta **preservando el path** (Requisito
 * 12.4). Es la unidad bajo test de la Property 12 (identidad del path al aplicar
 * la preferencia).
 *
 * Contrato:
 *  - Si existe una preferencia válida almacenada, el `locale` efectivo es el de
 *    la preferencia y el `path` se devuelve **idéntico** al de entrada (no se
 *    añade ni elimina prefijo de locale), preservando los CloudFront_Links en
 *    Default_Locale.
 *  - Si no hay preferencia válida, el `locale` se resuelve a partir del path con
 *    `localeFromPath` (y el `path` también se devuelve sin modificar).
 *
 * El `path` NUNCA se modifica: esta función solo decide qué locale aplicar, no
 * reescribe URLs. Nunca lanza (reutiliza `readLanguagePreference`, Requisito
 * 12.6).
 */
export function applyLanguagePreference(path: string): AppliedPreference {
  const preferred = readLanguagePreference();
  if (preferred !== null) {
    // Preferencia válida: su locale manda, pero el path queda intacto (12.4).
    return { locale: preferred, path };
  }

  // Sin preferencia válida: el locale lo determina la propia ruta. `localeFromPath`
  // devuelve siempre un locale de Supported_Locales (DEFAULT_LOCALE para rutas sin
  // prefijo), de nuevo sin tocar el path recibido.
  const { locale } = localeFromPath(path);
  return { locale: locale ?? DEFAULT_LOCALE, path };
}
