import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { localeFromPath, loginPathForLocale } from '../i18n/routing';

/**
 * Test de propiedad (fast-check) para la Correctness Property 8 del diseño de
 * internacionalización (`.kiro/specs/internationalization/design.md`):
 * «Reconocimiento de rutas protegidas locale-aware».
 *
 * El predicado real `isProtected` vive en `src/middleware.ts` y no se exporta
 * (es un detalle interno del middleware SSR). Para poder someterlo a property
 * testing sin arrastrar `astro:middleware` ni Better Auth, aquí se reproduce
 * exactamente su lógica pura, construida sobre el `localeFromPath` EXPORTADO de
 * `src/i18n/routing`, que es la misma dependencia que usa el middleware. Las
 * partes de destino de login y conservación de locale sí se validan contra las
 * utilidades exportadas reales (`loginPathForLocale`, `localeFromPath`).
 *
 * Esta ubicación (`src/lib/`) es intencional: la `include` de `vitest.config.ts`
 * cubre `src/lib/**`, `src/i18n/**` y `src/components/**`, pero NO `src/` a
 * secas, por lo que un `src/middleware.i18n.test.ts` no se recogería.
 *
 * Validates: Requirements 9.1, 9.2, 9.4, 9.5
 */

/**
 * Bases del área protegida, sin prefijo de locale. Réplica textual de
 * `PROTECTED_BASES` en `src/middleware.ts`.
 */
const PROTECTED_BASES = ['/projects'];

/**
 * Réplica pura del predicado `isProtected` de `src/middleware.ts`: desprefija la
 * ruta con el `localeFromPath` real y compara el `rest` contra las bases
 * protegidas (coincidencia exacta o subruta delimitada por `/`).
 */
function isProtected(pathname: string): boolean {
  const { rest } = localeFromPath(pathname);
  return PROTECTED_BASES.some((p) => rest === p || rest.startsWith(`${p}/`));
}

describe('Property 8: Reconocimiento de rutas protegidas locale-aware', () => {
  // Prefijo de locale: '' (es, sin prefijo) o '/en' (en, con prefijo).
  const localePrefix = fc.constantFrom('', '/en');

  // Subrutas protegidas (bajo /projects) y no protegidas, incluido el señuelo
  // '/projectsevil' que solo comparte prefijo textual y NO debe protegerse.
  const protectedRest = fc.constantFrom('/projects', '/projects/x', '/projects/a/b');
  const unprotectedRest = fc.constantFrom('/login', '/', '/about', '/projectsevil');

  // Query string opcional (a veces presente), para ejercitar el round-trip.
  const maybeQuery = fc.option(
    fc.constantFrom('?redirect=/projects', '?a=1&b=2', '?x=%2Fen%2Fprojects'),
    { nil: '' },
  );

  it('reconoce <prefijo>/projects y sus subrutas como protegidas en todo locale', () => {
    // Feature: internationalization, Property 8: Para todo locale de Supported_Locales y todo subpath, isProtected reconoce como protegida la ruta <prefijo-locale>/projects y cualquier ruta bajo ella.
    fc.assert(
      fc.property(localePrefix, protectedRest, (prefix, rest) => {
        const pathname = `${prefix}${rest}`;
        expect(isProtected(pathname)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('no protege rutas fuera del área /projects en ningún locale', () => {
    // Feature: internationalization, Property 8: isProtected reconoce como no protegida cualquier ruta fuera del área /projects (incluido el señuelo /projectsevil que solo comparte prefijo textual).
    fc.assert(
      fc.property(localePrefix, unprotectedRest, (prefix, rest) => {
        // '/en' + '/' = '/en/' sigue siendo home (no protegida); el resto son
        // rutas conocidas fuera del área protegida.
        const pathname = `${prefix}${rest}`;
        expect(isProtected(pathname)).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('el destino de login conserva el locale de la ruta protegida', () => {
    // Feature: internationalization, Property 8: el destino de login elegido conserva el locale (/login para es, /en/login para en), derivado de localeFromPath(pathname).locale.
    fc.assert(
      fc.property(localePrefix, protectedRest, (prefix, rest) => {
        const pathname = `${prefix}${rest}`;
        const { locale } = localeFromPath(pathname);
        const login = loginPathForLocale(locale);
        if (prefix === '/en') {
          expect(locale).toBe('en');
          expect(login).toBe('/en/login');
        } else {
          expect(locale).toBe('es');
          expect(login).toBe('/login');
        }
      }),
      { numRuns: 100 },
    );
  });

  it('el valor redirect codificado reproduce el path original con su locale al decodificarse', () => {
    // Feature: internationalization, Property 8: el valor redirect codificado (encodeURIComponent(pathname+search)) reproduce el path original con su locale al decodificarse (decodeURIComponent).
    fc.assert(
      fc.property(localePrefix, protectedRest, maybeQuery, (prefix, rest, search) => {
        const pathname = `${prefix}${rest}`;
        const original = pathname + search;
        const encoded = encodeURIComponent(original);
        expect(decodeURIComponent(encoded)).toBe(original);
        // El prefijo de locale se conserva en el round-trip.
        if (prefix === '/en') {
          expect(decodeURIComponent(encoded).startsWith('/en/projects')).toBe(true);
        }
      }),
      { numRuns: 100 },
    );
  });
});
