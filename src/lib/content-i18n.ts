/**
 * Capa de resolución de contenido localizado de Kubedu.
 *
 * Este módulo concentra la lógica **pura** que decide qué variante de una pieza
 * de contenido se entrega para un locale dado: el filtro de publicación por
 * locale y estado de revisión (`publishableVariants`), la resolución de una
 * pieza con fallback a español (`resolveLocalizedContent`) y la resolución de
 * una lista de enlaces entre piezas conservando su cardinalidad
 * (`resolveLocalizedLinks`).
 *
 * Es intencionadamente **puro**: no llama a `getCollection` ni a ninguna API de
 * Astro. El llamante (las páginas compartidas en `src/pages/_shared/`) carga las
 * entradas con `getCollection` y se las pasa como array. Así estas funciones son
 * deterministas y testeables, objetivo natural del property-based testing (ver
 * Correctness Properties 6, 7 y 10 del diseño).
 *
 * Esquema de publicación (Modelo de publicación de la variante inglesa, Req 11):
 *  - Español (`es`, Default_Locale): toda variante `lang === 'es'` es publicable;
 *    el `reviewStatus` es irrelevante (nace siempre `published`).
 *  - Inglés (`en`): solo es publicable la variante `lang === 'en'` con
 *    `reviewStatus === 'published'`; las `draft` (traducidas pero no revisadas)
 *    se excluyen de la entrega publicada en `en` (Req 11.3).
 *
 * Fallback (Req 8.1, 8.7, 10.3): si no hay variante publicable del locale activo
 * se cae a la variante publicable en `es` marcándola con `isFallback = true`; si
 * tampoco existe en ningún locale, se devuelve `null` y el llamante responde 404
 * (Req 8.8). Para los enlaces entre piezas no hay 404: un enlace sin variante en
 * ningún locale simplemente se omite, pero nunca se "deshabilita" uno que sí
 * resuelve (Req 8.5, 10.5).
 *
 * Requisitos: 4.4, 4.5, 8.1, 8.2, 8.3, 8.5, 8.6, 8.7, 8.8, 10.3, 10.5, 11.3.
 */
import { DEFAULT_LOCALE, type Locale } from '../i18n';

/**
 * Forma mínima que debe cumplir el `data` de una entrada de contenido para
 * participar en la resolución localizada. Es un contrato estructural: cualquier
 * esquema de colección (`projects`, `modules`, `labs`, `challenges`,
 * `solutions`) satisface esto porque todos declaran `lang`, `reviewStatus`,
 * `slug` y, opcionalmente, `translationKey` (ver `src/lib/schema.ts`).
 *
 * Se usa como constraint genérico (`T extends LocalizedData`) para que las
 * funciones trabajen con el tipo concreto de cada colección sin perder su forma.
 */
export interface LocalizedData {
  /** Locale de la variante (`'es'` | `'en'`). */
  lang: string;
  /** Estado de revisión: en `en`, solo `'published'` es publicable (Req 11.3). */
  reviewStatus: string;
  /** Identificador estable de la pieza dentro de su colección. */
  slug: string;
  /** Clave que empareja variantes es↔en; por defecto coincide con el `slug`. */
  translationKey?: string;
}

/**
 * Resultado de resolver una pieza de contenido para un locale.
 *
 * - `data`: el `data` de la variante entregada (del locale activo o de `es`).
 * - `locale`: el locale real de la variante devuelta (`en` si se encontró en el
 *   locale activo; `es` si se cayó al fallback).
 * - `isFallback`: `true` solo cuando se devuelve la variante `es` en lugar de la
 *   del locale pedido; la página compartida lo usa para mostrar el aviso visible
 *   (Req 4.6, 10.4).
 */
export interface ContentVariant<T> {
  data: T;
  locale: Locale;
  isFallback: boolean;
}

/**
 * Determina si una variante es **publicable** en el locale indicado según el
 * modelo de publicación (Req 11.3):
 *  - en `en`, solo las de `reviewStatus === 'published'`;
 *  - en `es` (y cualquier locale que no sea `en`), toda variante del locale es
 *    publicable, con independencia de su `reviewStatus`.
 *
 * No comprueba el `lang`; eso lo filtra el llamante (`publishableVariants`).
 */
function isPublishable<T extends LocalizedData>(data: T, locale: Locale): boolean {
  if (locale === 'en') return data.reviewStatus === 'published';
  return true;
}

/**
 * Devuelve la clave de emparejamiento es↔en de una pieza: su `translationKey`
 * explícito o, en su defecto, el `slug` (el valor por defecto del esquema).
 */
function keyOf<T extends LocalizedData>(data: T): string {
  return data.translationKey ?? data.slug;
}

/**
 * Entrega publicable de una colección para un locale (Req 7.5, 11.3, 11.4,
 * 11.5). Es la unidad bajo test de la Property 10 (Filtro de publicación por
 * locale y estado de revisión).
 *
 * Filtra las entradas quedándose **únicamente** con las variantes cuyo
 * `lang === locale` y que además son publicables en ese locale
 * (`isPublishable`). Nunca descarta ni altera variantes de otros locales: una
 * entrada de otro `lang` simplemente no entra en el resultado de este locale,
 * pero sigue intacta en el array original (la función no muta la entrada).
 *
 * Devuelve el `data` de cada variante publicable (no la entrada envuelta), en el
 * mismo orden relativo que tenían en `entries`.
 *
 * @param entries Entradas de la colección (cada una con su `data`), tal como las
 *   devuelve `getCollection` en el llamante.
 * @param locale  Locale para el que se calcula la entrega publicable.
 */
export function publishableVariants<T extends LocalizedData>(
  entries: readonly { data: T }[],
  locale: Locale,
): T[] {
  return entries
    .map((entry) => entry.data)
    .filter((data) => data.lang === locale && isPublishable(data, locale));
}

/**
 * Resuelve una pieza de contenido por `slug`/`translationKey` para un locale,
 * aplicando fallback a español (Req 8.1, 8.2, 8.3, 8.7, 8.8, 10.3). Es la unidad
 * bajo test de la Property 6 (Resolución de contenido localizado con fallback).
 *
 * Es genérica: funciona para cualquier colección cuyas entradas satisfagan
 * `LocalizedData` (`lang`, `reviewStatus`, `slug`, `translationKey?`). El
 * emparejamiento entre `slug` y `translationKey` permite que una variante
 * inglesa se asocie a su original español aunque su `slug` difiera, siempre que
 * compartan `translationKey` (o que el `slug` buscado coincida con el `slug` o el
 * `translationKey` de la variante).
 *
 * Algoritmo:
 *  1. Variante publicable del locale activo cuyo `slug` o `translationKey`
 *     coincide con `slug` ⇒ `{ data, locale, isFallback: false }`.
 *  2. Si no hay, variante publicable en `es` que coincida ⇒
 *     `{ data, locale: 'es', isFallback: true }`. Si el locale activo ya es `es`,
 *     el paso 1 cubre este caso y nunca se marca `isFallback`.
 *  3. Si no existe variante publicable en ningún locale ⇒ `null` (el llamante
 *     responde 404, Req 8.8).
 *
 * @param slug       `slug` o `translationKey` de la pieza buscada.
 * @param allEntries Todas las entradas de la colección (todos los locales).
 * @param locale     Locale activo resuelto por la ruta.
 */
export function resolveLocalizedContent<T extends LocalizedData>(
  slug: string,
  allEntries: readonly { data: T }[],
  locale: Locale,
): ContentVariant<T> | null {
  const matches = (data: T): boolean => data.slug === slug || keyOf(data) === slug;

  // 1. Variante publicable del locale activo.
  const active = publishableVariants(allEntries, locale).find(matches);
  if (active) return { data: active, locale, isFallback: false };

  // 2. Fallback: variante publicable en es. Si el locale activo ya era es, el
  //    paso 1 lo habría encontrado, así que aquí isFallback refleja un cambio
  //    real de locale (en → es).
  if (locale !== DEFAULT_LOCALE) {
    const fallback = publishableVariants(allEntries, DEFAULT_LOCALE).find(matches);
    if (fallback) return { data: fallback, locale: DEFAULT_LOCALE, isFallback: true };
  }

  // 3. Sin variante publicable en ningún locale.
  return null;
}

/**
 * Resuelve una lista de enlaces entre piezas (módulo↔lab↔challenge↔solución↔
 * proyecto) hacia la variante del locale activo o, en su defecto, a `es` por
 * fallback, **conservando la cardinalidad** (Req 8.5, 8.6, 10.5). Es la unidad
 * bajo test de la Property 7 (Preservación de enlaces bajo fallback).
 *
 * Para cada `slug` de `linkedSlugs` llama a `resolveLocalizedContent`:
 *  - si resuelve (locale activo o fallback a `es`), el enlace se conserva con su
 *    `ContentVariant` (incluido `isFallback: true` cuando cayó a `es`);
 *  - si devuelve `null` (no existe en ningún locale) el enlace se **omite**:
 *    aquí no hay 404, un enlace roto simplemente desaparece de la navegación.
 *
 * Nunca se "deshabilita" un enlace que sí resuelve: la lista de salida contiene
 * exactamente los enlaces de entrada que tienen alguna variante publicable, en
 * el mismo orden. Si todos los `linkedSlugs` resuelven, la cardinalidad de la
 * salida es idéntica a la de la entrada (invariante de la Property 7).
 *
 * @param linkedSlugs Slugs/translationKeys de las piezas enlazadas, en orden.
 * @param allEntries  Todas las entradas de la colección destino (todos locales).
 * @param locale      Locale activo resuelto por la ruta.
 */
export function resolveLocalizedLinks<T extends LocalizedData>(
  linkedSlugs: readonly string[],
  allEntries: readonly { data: T }[],
  locale: Locale,
): Array<ContentVariant<T>> {
  const resolved: Array<ContentVariant<T>> = [];
  for (const slug of linkedSlugs) {
    const variant = resolveLocalizedContent(slug, allEntries, locale);
    if (variant !== null) resolved.push(variant);
  }
  return resolved;
}
