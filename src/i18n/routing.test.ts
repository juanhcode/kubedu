import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  isSupportedLocale,
  localeFromPath,
  equivalentPath,
  homePathForLocale,
  absoluteUrlForLocale,
  buildAlternates,
  sanitizeRedirect,
  languageSwitcherOptions,
} from './routing';
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, type Locale } from './index';

/**
 * Tests de propiedad (fast-check) para la lógica pura de enrutado i18n de
 * `src/i18n/routing.ts`. Cada test cubre una Correctness Property del diseño
 * (`.kiro/specs/internationalization/design.md`) y lleva una línea de comentario
 * `// Feature: internationalization, Property {n}: {texto}` que la referencia.
 *
 * No se mockea nada: las funciones bajo test son puras y deterministas. Los
 * generadores combinan paths realistas (`fc.webPath`) con un conjunto fijo de
 * casos límite relevantes al esquema de URLs del Requisito 2.
 */

// -- Generadores compartidos -------------------------------------------------

/** Casos límite fijos de path, relevantes al esquema es (sin prefijo) / en (/en). */
const EDGE_PATHS = [
  '/',
  '/projects',
  '/en',
  '/en/projects',
  '/EN/x',
  '/xx/y',
  '',
  '/projects/01-foo',
] as const;

/** Paths realistas: `fc.webPath` + los casos límite fijos. */
const arbPath = fc.oneof(fc.webPath(), fc.constantFrom(...EDGE_PATHS));

/**
 * Pathnames realistas de navegador para construir URLs absolutas: siempre un
 * único `/` inicial. `fc.webPath` puede emitir `//`-prefijos (protocol-relative,
 * host vacío) que no son `pathname` válidos de un navegador y que `new URL` no
 * acepta; se colapsan las barras iniciales a una sola para reflejar el contrato
 * real de `absoluteUrlForLocale` (opera sobre el `pathname` de la página).
 */
const arbPathname = arbPath.map((p) => {
  const normalized = p === '' ? '/' : p.startsWith('/') ? p : `/${p}`;
  return `/${normalized.replace(/^\/+/, '')}`;
});

/** Locale soportado arbitrario. */
const arbLocale: fc.Arbitrary<Locale> = fc.constantFrom(...SUPPORTED_LOCALES);

/** Site base para URLs absolutas. */
const SITE = 'https://d3biq16yvr221f.cloudfront.net';

/**
 * Normalización de referencia de `rest` según el contrato documentado de
 * `localeFromPath`: path que empieza por `/`, prefijo de locale (case-insensitive)
 * recortado, con `/` si no queda nada tras él, y path completo preservado cuando
 * el primer segmento no es un locale soportado.
 */
function expectedRest(path: string): string {
  const normalized = path === '' ? '/' : path.startsWith('/') ? path : `/${path}`;
  const afterLeadingSlash = normalized.slice(1);
  const slashIndex = afterLeadingSlash.indexOf('/');
  const firstSegment =
    slashIndex === -1 ? afterLeadingSlash : afterLeadingSlash.slice(0, slashIndex);
  const candidate = firstSegment.toLowerCase();
  if (candidate === 'es' || candidate === 'en') {
    const remainder = slashIndex === -1 ? '' : afterLeadingSlash.slice(slashIndex);
    return remainder === '' ? '/' : remainder;
  }
  return normalized;
}

// -- Property 1 --------------------------------------------------------------

describe('isSupportedLocale', () => {
  it('devuelve true si y solo si el valor es exactamente "es" o "en"', () => {
    // Feature: internationalization, Property 1: Para todo valor de tipo string, isSupportedLocale(v) devuelve true si y solo si v es exactamente 'es' o 'en'.
    fc.assert(
      fc.property(
        fc.oneof(fc.string(), fc.constantFrom('es', 'en', 'ES', 'En', 'fr', '', ' es ')),
        (v) => {
          const expected = v === 'es' || v === 'en';
          expect(isSupportedLocale(v)).toBe(expected);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// -- Property 2 --------------------------------------------------------------

describe('localeFromPath', () => {
  it('resuelve el locale desde el primer segmento y preserva el resto del path', () => {
    // Feature: internationalization, Property 2: Para toda ruta, localeFromPath(path).locale pertenece a {es, en}; es igual al locale del prefijo cuando el primer segmento coincide (case-insensitive) con un locale soportado, y es 'es' en cualquier otro caso, conservando el resto del path en rest.
    fc.assert(
      fc.property(arbPath, (path) => {
        const { locale, rest } = localeFromPath(path);

        // El locale siempre pertenece a Supported_Locales (normalizado a minúsculas).
        expect(SUPPORTED_LOCALES).toContain(locale);

        // `rest` siempre empieza por `/`.
        expect(rest.startsWith('/')).toBe(true);

        // Determina el primer segmento normalizado como lo hace la función.
        const normalized = path === '' ? '/' : path.startsWith('/') ? path : `/${path}`;
        const afterLeadingSlash = normalized.slice(1);
        const slashIndex = afterLeadingSlash.indexOf('/');
        const firstSegment =
          slashIndex === -1 ? afterLeadingSlash : afterLeadingSlash.slice(0, slashIndex);
        const candidate = firstSegment.toLowerCase();

        if (candidate === 'es' || candidate === 'en') {
          // Primer segmento = locale soportado ⇒ ese es el locale (minúsculas).
          expect(locale).toBe(candidate);
        } else {
          // Cualquier otro caso ⇒ Default_Locale.
          expect(locale).toBe(DEFAULT_LOCALE);
        }

        // `rest` coincide con la normalización de referencia del contrato.
        expect(rest).toBe(expectedRest(path));
      }),
      { numRuns: 100 },
    );
  });
});

// -- Property 3 --------------------------------------------------------------

describe('equivalentPath', () => {
  it('respeta el esquema por locale y es round-trip a través de la forma normalizada', () => {
    // Feature: internationalization, Property 3: equivalentPath(path,'es') no introduce prefijo y es la forma normalizada; equivalentPath(path,'en') comienza por /en; y volver al locale original reproduce la ruta normalizada.
    fc.assert(
      fc.property(arbPath, (path) => {
        const rest = expectedRest(path);

        const es = equivalentPath(path, 'es');
        const en = equivalentPath(path, 'en');

        // es: sin prefijo /en, igual al rest normalizado.
        expect(es).toBe(rest);
        expect(es.startsWith('/en/')).toBe(false);
        expect(es === '/en').toBe(false);

        // en: siempre empieza por /en.
        expect(en.startsWith('/en')).toBe(true);
        expect(en === '/en/' || en.startsWith('/en/')).toBe(true);

        // Round-trip: desde la variante en, volver a es reproduce la forma normalizada.
        expect(equivalentPath(en, 'es')).toBe(rest);
        // Round-trip: desde la variante es, volver a en reproduce la variante en.
        expect(equivalentPath(es, 'en')).toBe(en);
        // Idempotencia por locale.
        expect(equivalentPath(es, 'es')).toBe(es);
        expect(equivalentPath(en, 'en')).toBe(en);
      }),
      { numRuns: 100 },
    );
  });
});

// -- Property 9 --------------------------------------------------------------

describe('sanitizeRedirect', () => {
  it('devuelve solo destinos internos del área conocida, si no home del locale', () => {
    // Feature: internationalization, Property 9: Para todo redirect, se devuelve el destino solo si (tras decodificar) es un path interno de /projects o /en/projects; en cualquier otro caso homePathForLocale(locale); nunca una URL off-site.
    const arbRedirect = fc.oneof(
      fc.webPath(),
      fc.string(),
      fc.constantFrom(
        undefined,
        null,
        '',
        '//evil.com',
        'https://evil.com',
        'http://evil.com/projects',
        '/login',
        '/',
        '/projects',
        '/projects/x',
        '/projects?x=1',
        '/projectsevil',
        '/en/projects',
        '/en/projects/x',
        '%2Fprojects',
        '%2Fen%2Fprojects',
        '%2F%2Fevil.com',
        '/projects/%E0%A4%A', // percent malformado tras decodificar
      ) as fc.Arbitrary<string | null | undefined>,
    );

    fc.assert(
      fc.property(arbRedirect, arbLocale, (redirect, locale) => {
        const result = sanitizeRedirect(redirect, locale);
        const home = homePathForLocale(locale);

        // Nunca devuelve una URL off-site ni protocol-relative.
        expect(result.startsWith('//')).toBe(false);
        expect(/^[a-z]+:\/\//i.test(result)).toBe(false);

        // Modelo de referencia: decodifica y comprueba pertenencia al área conocida.
        let decoded: string | null = null;
        if (redirect != null && redirect !== '') {
          try {
            decoded = decodeURIComponent(redirect);
          } catch {
            decoded = null;
          }
        }
        const bases = ['/projects', '/en/projects'];
        const internal =
          decoded != null &&
          bases.some((base) => {
            if (decoded === base) return true;
            if (!decoded!.startsWith(base)) return false;
            const next = decoded!.charAt(base.length);
            return next === '/' || next === '?' || next === '#';
          });

        if (internal) {
          expect(result).toBe(decoded);
        } else {
          expect(result).toBe(home);
        }
      }),
      { numRuns: 100 },
    );
  });
});

// -- Property 13 -------------------------------------------------------------

describe('buildAlternates / absoluteUrlForLocale', () => {
  it('emite exactamente los locales disponibles en orden canónico con href absoluto por esquema', () => {
    // Feature: internationalization, Property 13: Para toda ruta y todo subconjunto de locales disponibles, buildAlternates emite exactamente esos locales (dedup, orden canónico) con href absoluto según el esquema del Requisito 2 (es sin prefijo, en con /en).
    const arbAvailable = fc.subarray([...SUPPORTED_LOCALES], { minLength: 0 });
    // Permite duplicados y orden arbitrario para probar dedup/orden canónico.
    const arbAvailableNoisy = fc
      .array(arbLocale, { maxLength: 6 })
      .map((xs) => xs as Locale[]);

    fc.assert(
      fc.property(arbPathname, fc.oneof(arbAvailable, arbAvailableNoisy), (path, available) => {
        const alternates = buildAlternates(SITE, path, available);

        const presentSet = new Set(available);
        const expectedLocales = SUPPORTED_LOCALES.filter((l) => presentSet.has(l));

        // Exactamente los locales disponibles, deduplicados y en orden canónico.
        expect(alternates.map((a) => a.loc)).toEqual([...expectedLocales]);

        for (const alt of alternates) {
          // href absoluto y con el host del site.
          const url = new URL(alt.href);
          expect(url.protocol).toBe('https:');
          expect(url.host).toBe('d3biq16yvr221f.cloudfront.net');

          // Coincide con absoluteUrlForLocale y respeta el esquema del Req 2.
          const expectedHref = absoluteUrlForLocale(SITE, path, alt.loc);
          expect(alt.href).toBe(expectedHref);

          if (alt.loc === 'en') {
            expect(url.pathname.startsWith('/en')).toBe(true);
          } else {
            expect(url.pathname.startsWith('/en/')).toBe(false);
            expect(url.pathname === '/en').toBe(false);
          }
        }
      }),
      { numRuns: 100 },
    );
  });
});

// -- Property 14 -------------------------------------------------------------

describe('languageSwitcherOptions', () => {
  it('emite una opción por locale soportado, exactamente una activa, con href equivalente', () => {
    // Feature: internationalization, Property 14: Para todo path y locale activo, hay exactamente una opción por cada SUPPORTED_LOCALE con exactamente una activa (la del locale activo); cada opción tiene hreflang===lang===su locale, name el endónimo, y href===equivalentPath(path, opcion.locale).
    const endonyms: Record<Locale, string> = { es: 'Español', en: 'English' };

    fc.assert(
      fc.property(arbPath, arbLocale, (path, activeLocale) => {
        const options = languageSwitcherOptions(path, activeLocale);

        // Una opción por cada locale soportado, en orden canónico.
        expect(options.map((o) => o.locale)).toEqual([...SUPPORTED_LOCALES]);

        // Exactamente una activa, y es la del locale activo.
        const active = options.filter((o) => o.isActive);
        expect(active).toHaveLength(1);
        expect(active[0].locale).toBe(activeLocale);

        for (const opt of options) {
          expect(opt.hreflang).toBe(opt.locale);
          expect(opt.lang).toBe(opt.locale);
          expect(opt.name).toBe(endonyms[opt.locale]);
          expect(opt.href).toBe(equivalentPath(path, opt.locale));
          expect(opt.isActive).toBe(opt.locale === activeLocale);
        }
      }),
      { numRuns: 100 },
    );
  });
});
