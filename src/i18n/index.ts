/**
 * Núcleo del UI_Dictionary: tipos base del modelo i18n y helper `t()` de
 * resolución de UI_String por locale con fallback en cascada.
 *
 * Kubedu soporta dos locales: español (`es`, Default_Locale, sin prefijo) e
 * inglés (`en`, con prefijo `/en`). Toda la resolución de cadenas de interfaz
 * pasa por `t(locale, key)`, una función pura y determinista (un acceso a
 * objeto en memoria, muy por debajo de los 50 ms del Requisito 6.3) que nunca
 * lanza (Requisitos 6.6, 10.2).
 *
 * El diccionario español (`es.ts`) es la fuente de verdad de claves: `UIKey`
 * deriva de él, por lo que una clave ausente en `en.ts` es un error de
 * compilación (completitud del UI_Dictionary, Requisito 6.2).
 *
 * Requisitos: 3.5, 3.6, 6.1, 6.3, 6.5, 6.6, 10.1, 10.2.
 */
import { es } from './es';
import { en } from './en';

/** Locales soportados por la plataforma (Requisito 1.1). */
export type Locale = 'es' | 'en';

/**
 * Conjunto de Supported_Locales como tupla inmutable. El orden coloca primero
 * el Default_Locale (`es`). Útil para iterar locales (switcher, SEO) y para
 * validar pertenencia (`isSupportedLocale`).
 */
export const SUPPORTED_LOCALES = ['es', 'en'] as const;

/**
 * Default_Locale: español. Se sirve sin prefijo y actúa como destino del
 * fallback de resolución (diccionario y contenido).
 */
export const DEFAULT_LOCALE: Locale = 'es';

/**
 * Claves válidas del UI_Dictionary, derivadas del diccionario español. Al
 * tiparse `en` como `Record<UIKey, string>`, cualquier clave que falte en el
 * inglés rompe la compilación (Requisito 6.2).
 */
export type UIKey = keyof typeof es;

/**
 * Mapa de diccionarios por locale. El inglés se declara como
 * `Record<UIKey, string>` en `en.ts`, garantizando una entrada por cada clave.
 */
const DICTIONARIES: Record<Locale, Record<UIKey, string>> = { es, en };

/**
 * Resuelve una UI_String por clave y locale con fallback en cascada, sin lanzar
 * nunca (Requisitos 3.6, 6.5, 6.6, 10.1, 10.2):
 *
 *  1. Entrada no vacía del locale activo.
 *  2. Si falta o está vacía → entrada no vacía del Default_Locale (`es`).
 *  3. Si tampoco existe en `es` → marcador legible `[[key]]` + aviso por
 *     `console.error`, de modo que la ausencia sea visible sin romper la página.
 *
 * El criterio de "no vacía" descarta cadenas en blanco (solo espacios), para
 * que una entrada vacía active el fallback en vez de mostrarse (Requisito 6.5).
 *
 * @param locale Locale activo resuelto por la ruta (`Astro.currentLocale`).
 * @param key    Clave del UI_Dictionary a resolver.
 * @returns La UI_String resuelta, o un marcador legible no vacío.
 */
export function t(locale: Locale, key: UIKey): string {
  const active = lookup(DICTIONARIES[locale], key);
  if (active && active.trim() !== '') return active;

  const fallback = lookup(DICTIONARIES[DEFAULT_LOCALE], key);
  if (fallback && fallback.trim() !== '') return fallback;

  console.error(`[i18n] UI_String ausente en todos los locales: ${key}`);
  return `[[${key}]]`;
}

/**
 * Lee una entrada del diccionario de forma segura. Usa `hasOwnProperty` para
 * que claves que coinciden con miembros heredados de `Object.prototype`
 * (`valueOf`, `toString`, `constructor`, …) no resuelvan a la función heredada,
 * y comprueba que el valor sea `string`. Garantiza que `t()` nunca lance
 * (Requisitos 6.6, 10.2): sin esto, `DICTIONARIES[locale][key]` devolvería una
 * función para esas claves y `.trim()` fallaría.
 */
function lookup(
  dict: Record<UIKey, string> | undefined,
  key: UIKey,
): string | undefined {
  if (!dict || !Object.prototype.hasOwnProperty.call(dict, key)) return undefined;
  const value = (dict as Record<string, unknown>)[key as string];
  return typeof value === 'string' ? value : undefined;
}
