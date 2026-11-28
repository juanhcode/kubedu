import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fc from 'fast-check';
import {
  readLanguagePreference,
  writeLanguagePreference,
  applyLanguagePreference,
} from './language-preference';
import { localeFromPath } from '../i18n/routing';
import { SUPPORTED_LOCALES, type Locale } from '../i18n/index';

/**
 * Tests de propiedad (fast-check) de la Language_Preference de
 * `src/lib/language-preference.ts`. Cubren las Correctness Properties 11 y 12
 * del diseño de internacionalización
 * (`.kiro/specs/internationalization/design.md`). Cada propiedad lleva una línea
 * `// Feature: internationalization, Property {n}: {texto}` que la referencia.
 *
 * El entorno de Vitest es Node, donde no existe `localStorage` de forma nativa.
 * Siguiendo el patrón de `src/lib/storage.test.ts`, se instala un stub en
 * `globalThis.localStorage`: respaldado por un `Map` para la ruta "disponible"
 * (debe soportar el ciclo de operatividad `setItem`/`removeItem` del probe de
 * `getLocalStorage`), o uno cuyas operaciones lanzan para la ruta "no
 * disponible" (su `setItem` lanza, de modo que el probe falla y se trata como no
 * disponible). `beforeEach`/`afterEach` instalan y restauran un stub fresco.
 */

/** Clave única de la Language_Preference (Requisito 12.2). */
const KEY = 'kubedu:lang';

/** Locale soportado arbitrario (`es`/`en`). */
const arbLocale: fc.Arbitrary<Locale> = fc.constantFrom(...SUPPORTED_LOCALES);

/** Instala un `localStorage` funcional respaldado por un `Map`. */
function installWorkingStorage(): Map<string, string> {
  const store = new Map<string, string>();
  const stub: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
  };
  (globalThis as { localStorage?: Storage }).localStorage = stub;
  return store;
}

/**
 * Instala un `localStorage` cuyas operaciones lanzan (modo privado, cuota…).
 * Su `setItem` lanza, por lo que la prueba de operatividad de `getLocalStorage`
 * falla y el módulo lo trata como no disponible.
 */
function installThrowingStorage(): void {
  const throwing: Storage = {
    length: 0,
    clear: () => {},
    getItem: () => {
      throw new Error('SecurityError');
    },
    key: () => null,
    removeItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  };
  (globalThis as { localStorage?: Storage }).localStorage = throwing;
}

function removeStorage(): void {
  delete (globalThis as { localStorage?: Storage }).localStorage;
}

beforeEach(() => {
  installWorkingStorage();
});

afterEach(() => {
  removeStorage();
  vi.restoreAllMocks();
});

describe('Property 11: round-trip y tolerancia de la preferencia de idioma', () => {
  // Feature: internationalization, Property 11: Para todo locale de Supported_Locales, cuando localStorage está disponible, escribir la Language_Preference y volver a leerla devuelve el mismo locale (round-trip) bajo una única clave cuyo valor es el código del locale.
  it('(a) round-trip: write luego read devuelve el mismo locale y la clave guarda el código', () => {
    fc.assert(
      fc.property(arbLocale, (locale) => {
        const store = installWorkingStorage();

        const result = writeLanguagePreference(locale);
        expect(result.noPersist).toBe(false);

        // La clave única guarda exactamente el código del locale (no JSON).
        expect(store.get(KEY)).toBe(locale);
        // El resto del almacenamiento solo contiene esa clave (el probe se limpia).
        expect(Array.from(store.keys())).toEqual([KEY]);

        // Y releer devuelve el mismo locale.
        expect(readLanguagePreference()).toBe(locale);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: internationalization, Property 11: Para todo valor almacenado que no pertenezca a Supported_Locales, la lectura devuelve null.
  it('(b) tolerancia: un valor almacenado fuera de Supported_Locales se lee como null', () => {
    const arbNonLocale = fc
      .string()
      .filter((s) => !(SUPPORTED_LOCALES as readonly string[]).includes(s));

    fc.assert(
      fc.property(arbNonLocale, (value) => {
        const store = installWorkingStorage();
        store.set(KEY, value);
        expect(readLanguagePreference()).toBeNull();
      }),
      { numRuns: 100 },
    );
  });

  // Feature: internationalization, Property 11: Tanto la lectura como la escritura nunca lanzan aunque localStorage falle: read devuelve null y write devuelve { noPersist: true }.
  it('(c) nunca lanza: con localStorage que lanza, read=null y write={noPersist:true}', () => {
    fc.assert(
      fc.property(arbLocale, (locale) => {
        installThrowingStorage();

        let readValue: Locale | null = locale;
        expect(() => {
          readValue = readLanguagePreference();
        }).not.toThrow();
        expect(readValue).toBeNull();

        let writeResult: { noPersist: boolean } | undefined;
        expect(() => {
          writeResult = writeLanguagePreference(locale);
        }).not.toThrow();
        expect(writeResult).toEqual({ noPersist: true });
      }),
      { numRuns: 100 },
    );
  });
});

describe('Property 12: identidad del path al aplicar la preferencia', () => {
  /**
   * Segmento inicial que NO es un locale soportado (ni case-insensitive), para
   * que el path no tenga prefijo de locale explícito. Se excluyen `es`/`en` en
   * cualquier combinación de mayúsculas/minúsculas.
   */
  const arbNonLocaleSegment = fc
    .string({ minLength: 1 })
    .filter((s) => !s.includes('/'))
    .filter((s) => !(SUPPORTED_LOCALES as readonly string[]).includes(s.toLowerCase()));

  /** Ruta sin prefijo de locale explícito (primer segmento no es es/en). */
  const arbPathWithoutLocalePrefix = fc.oneof(
    fc.constant('/'),
    fc.constant('/projects'),
    fc.constant('/projects/01-foo'),
    arbNonLocaleSegment.map((seg) => `/${seg}`),
    fc
      .tuple(arbNonLocaleSegment, fc.webPath())
      .map(([seg, rest]) => `/${seg}${rest.startsWith('/') ? rest : `/${rest}`}`),
  );

  // Feature: internationalization, Property 12: Para toda ruta sin prefijo de locale explícito y toda Language_Preference válida, el locale efectivo es el de la preferencia y el path devuelto es idéntico al de entrada (no se añade ni elimina prefijo).
  it('con preferencia válida: locale es la preferencia y el path queda idéntico', () => {
    fc.assert(
      fc.property(arbPathWithoutLocalePrefix, arbLocale, (path, preference) => {
        installWorkingStorage();
        writeLanguagePreference(preference);

        const applied = applyLanguagePreference(path);
        expect(applied.locale).toBe(preference);
        expect(applied.path).toBe(path);
      }),
      { numRuns: 100 },
    );
  });

  // Feature: internationalization, Property 12: Cuando no hay preferencia válida almacenada, el locale se resuelve del path y el path se devuelve sin modificar.
  it('sin preferencia válida: locale se resuelve del path y el path queda idéntico', () => {
    fc.assert(
      fc.property(arbPathWithoutLocalePrefix, (path) => {
        // Sin nada almacenado: la lectura no da preferencia válida.
        installWorkingStorage();

        const applied = applyLanguagePreference(path);
        expect(applied.path).toBe(path);
        expect(applied.locale).toBe(localeFromPath(path).locale);
      }),
      { numRuns: 100 },
    );
  });
});
