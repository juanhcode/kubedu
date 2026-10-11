import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  publishableVariants,
  resolveLocalizedContent,
  resolveLocalizedLinks,
  type LocalizedData,
} from './content-i18n';

/**
 * Tests de propiedad (fast-check) de la capa pura de resolución de contenido
 * localizado (`src/lib/content-i18n.ts`). Cubren las Correctness Properties 6,
 * 7 y 10 del diseño de internacionalización. Cada propiedad se implementa con
 * un único `fc.assert(fc.property(...), { numRuns: 100 })`.
 *
 * Modelo de publicación bajo test (ver `isPublishable` en el módulo):
 *  - `es`: toda variante `lang === 'es'` es publicable (reviewStatus irrelevante).
 *  - `en`: solo `lang === 'en'` con `reviewStatus === 'published'` es publicable.
 */

type Lang = 'es' | 'en';
type ReviewStatus = 'draft' | 'published';
type Entry = { data: LocalizedData };

// Pool pequeño de slugs/claves para forzar colisiones y emparejamientos
// es↔en durante la generación (recomendación de generadores del diseño).
const SLUG_POOL = ['intro', 'setup', 'policy', 'network', 'file'];
const slugArb = fc.constantFrom(...SLUG_POOL);
const langArb: fc.Arbitrary<Lang> = fc.constantFrom('es', 'en');
const reviewArb: fc.Arbitrary<ReviewStatus> = fc.constantFrom('draft', 'published');
const localeArb: fc.Arbitrary<Lang> = fc.constantFrom('es', 'en');

/** Arbitrario de una entrada `{ data: { lang, reviewStatus, slug, translationKey? } }`. */
const entryArb: fc.Arbitrary<Entry> = fc.record({
  lang: langArb,
  reviewStatus: reviewArb,
  slug: slugArb,
  // A veces presente (empareja es↔en por clave distinta del slug), a veces ausente.
  translationKey: fc.option(slugArb, { nil: undefined }),
}).map((data) => ({ data }));

/** Dataset arbitrario de entradas mezclando locales y estados. */
const datasetArb: fc.Arbitrary<Entry[]> = fc.array(entryArb, { maxLength: 12 });

/** Snapshot profundo (JSON) para detectar mutación del input. */
const snapshot = (entries: Entry[]): string => JSON.stringify(entries);

/** Réplica de la lógica de emparejamiento del módulo (slug o translationKey). */
const keyOf = (d: LocalizedData): string => d.translationKey ?? d.slug;
const matches = (d: LocalizedData, slug: string): boolean =>
  d.slug === slug || keyOf(d) === slug;

/** ¿Es publicable `d` en `locale`? (espejo de `isPublishable`). */
const isPublishable = (d: LocalizedData, locale: Lang): boolean =>
  locale === 'en' ? d.reviewStatus === 'published' : true;

describe('publishableVariants (Property 10)', () => {
  // Feature: internationalization, Property 10: Para todo conjunto de variantes
  // (mezcla de locales es/en y de estados draft/published) y todo locale L,
  // publishableVariants(entries, L) devuelve únicamente variantes cuyo lang es L,
  // incluye en en solo las de reviewStatus = 'published' (excluyendo las draft),
  // y nunca descarta ni altera variantes válidas de otros locales.
  it('filtra por lang y estado de publicación sin mutar la entrada', () => {
    fc.assert(
      fc.property(datasetArb, localeArb, (entries, locale) => {
        const before = snapshot(entries);
        const result = publishableVariants(entries, locale);

        // 1. El resultado contiene SOLO variantes del locale pedido.
        expect(result.every((d) => d.lang === locale)).toBe(true);

        // 2. En 'en' nunca aparece una variante 'draft'.
        if (locale === 'en') {
          expect(result.every((d) => d.reviewStatus === 'published')).toBe(true);
        }

        // 3. En 'es' se incluyen TODAS las variantes es, sin importar reviewStatus.
        if (locale === 'es') {
          const expectedEs = entries
            .map((e) => e.data)
            .filter((d) => d.lang === 'es');
          expect(result).toEqual(expectedEs);
        }

        // 4. Ninguna variante de otro locale está presente.
        expect(result.some((d) => d.lang !== locale)).toBe(false);

        // 5. El resultado es exactamente el conjunto publicable esperado, en orden.
        const expected = entries
          .map((e) => e.data)
          .filter((d) => d.lang === locale && isPublishable(d, locale));
        expect(result).toEqual(expected);

        // 6. El array de entrada no se muta (variantes de otros locales intactas).
        expect(snapshot(entries)).toBe(before);
      }),
      { numRuns: 100 },
    );
  });
});

describe('resolveLocalizedContent (Property 6)', () => {
  // Feature: internationalization, Property 6: Para todo conjunto de variantes de
  // contenido y todo locale activo, resolveLocalizedContent(slug, locale) devuelve
  // la variante publicable del locale activo con isFallback = false cuando existe;
  // si no existe pero sí existe la variante publicable en es, devuelve esa con
  // isFallback = true; y si no existe variante publicable en ningún locale, null.
  it('resuelve a locale activo, luego fallback es, luego null', () => {
    // Dataset que a veces garantiza variante en publicable, a veces solo es,
    // a veces ninguna; para ejercitar las tres ramas del algoritmo.
    const scenarioArb = fc.record({
      entries: datasetArb,
      // Variante en 'en' publicada para el slug objetivo (fuerza rama activa en).
      forceEnPublished: fc.option(slugArb, { nil: undefined }),
      // Variante en 'es' para el slug objetivo (fuerza rama fallback es).
      forceEs: fc.option(slugArb, { nil: undefined }),
    });

    fc.assert(
      fc.property(scenarioArb, slugArb, localeArb, (scenario, slug, locale) => {
        const entries: Entry[] = [...scenario.entries];
        if (scenario.forceEnPublished !== undefined) {
          entries.push({
            data: {
              lang: 'en',
              reviewStatus: 'published',
              slug: scenario.forceEnPublished,
            },
          });
        }
        if (scenario.forceEs !== undefined) {
          entries.push({
            data: { lang: 'es', reviewStatus: 'published', slug: scenario.forceEs },
          });
        }

        const before = snapshot(entries);
        const result = resolveLocalizedContent(slug, entries, locale);

        // Oráculo independiente: primera variante publicable del locale activo
        // que empareje, luego primera publicable en es.
        const activeHit = entries
          .map((e) => e.data)
          .find((d) => d.lang === locale && isPublishable(d, locale) && matches(d, slug));
        const esHit = entries
          .map((e) => e.data)
          .find((d) => d.lang === 'es' && isPublishable(d, 'es') && matches(d, slug));

        if (activeHit) {
          // Rama 1: variante del locale activo, sin fallback.
          expect(result).not.toBeNull();
          expect(result!.isFallback).toBe(false);
          expect(result!.locale).toBe(locale);
          expect(result!.data).toEqual(activeHit);
        } else if (locale !== 'es' && esHit) {
          // Rama 2: fallback a es (solo cuando el locale activo no es es).
          expect(result).not.toBeNull();
          expect(result!.isFallback).toBe(true);
          expect(result!.locale).toBe('es');
          expect(result!.data).toEqual(esHit);
        } else {
          // Rama 3: sin variante publicable en ningún locale aplicable.
          expect(result).toBeNull();
        }

        // El input no se muta.
        expect(snapshot(entries)).toBe(before);
      }),
      { numRuns: 100 },
    );
  });
});

describe('resolveLocalizedLinks (Property 7)', () => {
  // Feature: internationalization, Property 7: Para todo conjunto de enlaces de
  // navegación entre piezas de contenido y todo locale activo, resolver cada enlace
  // (hacia la variante del locale activo si existe, o hacia la de es por fallback)
  // produce un conjunto de enlaces con la misma cardinalidad que el original, sin
  // eliminar ni deshabilitar ninguno (los que no resuelven simplemente se omiten).
  it('conserva cardinalidad, orden y nunca incluye null', () => {
    const linkedSlugsArb = fc.array(slugArb, { maxLength: 10 });

    fc.assert(
      fc.property(datasetArb, linkedSlugsArb, localeArb, (entries, linkedSlugs, locale) => {
        const before = snapshot(entries);
        const result = resolveLocalizedLinks(linkedSlugs, entries, locale);

        // Oráculo: resolver cada slug individualmente.
        const resolvedEach = linkedSlugs.map((s) =>
          resolveLocalizedContent(s, entries, locale),
        );
        const expectedResolvable = resolvedEach.filter((v) => v !== null);

        // 1. La longitud de salida == número de slugs de entrada que resuelven.
        expect(result.length).toBe(expectedResolvable.length);

        // 2. Nunca incluye un null.
        expect(result.every((v) => v !== null && v !== undefined)).toBe(true);

        // 3. Orden preservado: la salida coincide con los resueltos en orden.
        expect(result).toEqual(expectedResolvable);

        // 4. Cuando TODOS los inputs resuelven, cardinalidad == longitud de entrada.
        if (expectedResolvable.length === linkedSlugs.length) {
          expect(result.length).toBe(linkedSlugs.length);
        }

        // El input no se muta.
        expect(snapshot(entries)).toBe(before);
      }),
      { numRuns: 100 },
    );
  });
});
