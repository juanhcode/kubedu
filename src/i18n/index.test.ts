import { describe, it, expect, vi } from 'vitest';
import fc from 'fast-check';
import { t, SUPPORTED_LOCALES, DEFAULT_LOCALE, type UIKey } from './index';
import { es } from './es';
import { en } from './en';

/**
 * Tests basados en propiedades (fast-check) del UI_Dictionary de `src/i18n/`.
 *
 * Cubre las Correctness Properties 4 y 5 del diseño de internacionalización:
 *  - Property 4: completitud del UI_Dictionary.
 *  - Property 5: resolución del helper `t()` con fallback en cascada.
 *
 * El diccionario español (`es`) es la fuente de verdad de claves. Para la
 * Property 5 se mezclan claves reales con claves inexistentes arbitrarias para
 * ejercitar las tres ramas del fallback de `t()`.
 */

// Claves reales derivadas de la fuente de verdad (`es`).
const REAL_KEYS = Object.keys(es) as UIKey[];

// Diccionarios indexados por locale para las aserciones de completitud.
const DICTS: Record<(typeof SUPPORTED_LOCALES)[number], Record<string, string>> = {
  es,
  en,
};

describe('UI_Dictionary — Property 4: completitud', () => {
  // Feature: internationalization, Property 4: Para toda clave del UI_Dictionary y para todo locale de Supported_Locales, existe una entrada no vacía, de modo que el número de entradas por clave es igual al número de locales soportados.
  it('toda clave de `es` tiene una entrada no vacía en cada locale soportado', () => {
    // Aserción directa: cada clave de la fuente de verdad existe y es no vacía
    // en todos los diccionarios de los locales soportados.
    for (const key of REAL_KEYS) {
      for (const locale of SUPPORTED_LOCALES) {
        const entry = DICTS[locale][key];
        expect(typeof entry).toBe('string');
        expect(entry.trim()).not.toBe('');
      }
      // El número de entradas no vacías por clave == número de locales.
      const present = SUPPORTED_LOCALES.filter(
        (loc) => typeof DICTS[loc][key] === 'string' && DICTS[loc][key].trim() !== '',
      );
      expect(present.length).toBe(SUPPORTED_LOCALES.length);
    }
  });

  // Feature: internationalization, Property 4: Para toda clave del UI_Dictionary y para todo locale de Supported_Locales, existe una entrada no vacía, de modo que el número de entradas por clave es igual al número de locales soportados.
  it('impulsada por fc.constantFrom sobre claves y locales reales', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...REAL_KEYS),
        fc.constantFrom(...SUPPORTED_LOCALES),
        (key, locale) => {
          const entry = DICTS[locale][key];
          // Entrada presente, de tipo string y no vacía (descartando blancos).
          expect(typeof entry).toBe('string');
          expect(entry.trim().length).toBeGreaterThan(0);
          // El conteo de entradas no vacías para esta clave == nº de locales.
          const count = SUPPORTED_LOCALES.filter(
            (loc) =>
              typeof DICTS[loc][key] === 'string' && DICTS[loc][key].trim() !== '',
          ).length;
          expect(count).toBe(SUPPORTED_LOCALES.length);
        },
      ),
      { numRuns: 100 },
    );
  });
});

describe('UI_Dictionary — Property 5: resolución de `t()` con fallback', () => {
  // Feature: internationalization, Property 5: Para toda clave y locale, t(locale, key) devuelve la entrada del locale activo cuando existe y no está vacía; en su defecto la entrada no vacía del Default_Locale (es); y si no hay entrada no vacía en ningún locale, un marcador legible no vacío derivado de la clave, sin lanzar nunca.
  it('resuelve con fallback en cascada, nunca lanza, para claves reales e inexistentes', () => {
    // Silenciar el aviso de error del fallback de 3er nivel para no ensuciar la salida.
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      fc.assert(
        fc.property(
          fc.constantFrom(...SUPPORTED_LOCALES),
          fc.oneof(fc.constantFrom(...REAL_KEYS), fc.string()),
          (locale, rawKey) => {
            const key = rawKey as UIKey;

            // Nunca lanza.
            let result!: string;
            expect(() => {
              result = t(locale, key);
            }).not.toThrow();

            // Siempre devuelve un string no vacío.
            expect(typeof result).toBe('string');
            expect(result.length).toBeGreaterThan(0);

            // Lookup contra el diccionario sin heredar propiedades de
            // Object.prototype (p. ej. `valueOf`, `toString`): solo cuentan las
            // entradas propias y de tipo string del diccionario.
            const ownEntry = (
              dict: Record<string, string>,
              k: string,
            ): string | undefined =>
              Object.prototype.hasOwnProperty.call(dict, k) &&
              typeof dict[k] === 'string'
                ? dict[k]
                : undefined;

            const active = ownEntry(DICTS[locale], key as string);
            const fallback = ownEntry(DICTS[DEFAULT_LOCALE], key as string);

            if (typeof active === 'string' && active.trim() !== '') {
              // Rama 1: entrada no vacía del locale activo.
              expect(result).toBe(active);
            } else if (typeof fallback === 'string' && fallback.trim() !== '') {
              // Rama 2: entrada no vacía del Default_Locale (es).
              expect(result).toBe(fallback);
            } else {
              // Rama 3: marcador legible no vacío derivado de la clave.
              expect(result).toBe(`[[${String(key)}]]`);
              expect(result).toContain(String(key));
              expect(result.trim().length).toBeGreaterThan(0);
            }
          },
        ),
        { numRuns: 100 },
      );
    } finally {
      errorSpy.mockRestore();
    }
  });
});
