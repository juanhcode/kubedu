import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { languageSwitcherOptions } from '../i18n/routing';
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, type Locale } from '../i18n/index';

/**
 * Tarea 10.3 — Test de render/contrato del Language_Switcher.
 *
 * Renderizar un componente `.astro` en vitest exigiría el Container API de Astro
 * (no configurado en este entorno Node puro). En su lugar se verifican dos
 * capas complementarias, suficientes para fijar el contrato de accesibilidad y
 * el modelo que la plantilla proyecta:
 *
 *  1. **Contrato de fuente** (`LanguageSwitcher.astro` leído como texto): se
 *     asegura que la plantilla cablea los atributos de accesibilidad que exigen
 *     los Requisitos 4.1, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7 y 12.1 — `aria-label`
 *     en el `nav` (switcher.label), `aria-current` en la opción activa,
 *     `hreflang`/`lang`/`data-locale` por opción, la región viva `role="status"`
 *     para el aviso de "idioma no disponible", el estilo `:focus-visible`, y la
 *     llamada a `writeLanguagePreference` en el script cliente.
 *
 *  2. **Modelo que renderiza la `.astro`** (`languageSwitcherOptions`): para
 *     varias rutas y ambos locales activos, exactamente una opción por locale,
 *     exactamente una activa, `hreflang === lang === locale`, el endónimo
 *     correcto y `href === equivalentPath(path, locale)`. Es el dato exacto que
 *     el `.map(...)` de la plantilla proyecta sobre cada `<a>`.
 *
 * Nota: la Property 14 (cobertura PBT exhaustiva del modelo) vive en
 * `src/i18n/routing.test.ts`; aquí el nivel es example/integration para fijar el
 * contrato que consume la capa de presentación.
 *
 * Requisitos: 4.1, 4.3, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 12.1.
 */

// Texto fuente de la plantilla, resuelto de forma robusta respecto al cwd.
const SWITCHER_SOURCE = readFileSync(
  fileURLToPath(new URL('./LanguageSwitcher.astro', import.meta.url)),
  'utf8',
);

// Endónimos esperados (idioma en su propio idioma, Req 5.4).
const ENDONYMS: Record<Locale, string> = { es: 'Español', en: 'English' };

// equivalentPath replicado localmente no: usamos el href del propio modelo como
// fuente de verdad y lo comprobamos contra el esquema del Requisito 2 aquí.
function expectedHref(path: string, locale: Locale): string {
  // Deriva el `rest` igual que localeFromPath (prefijo /en case-insensitive).
  const normalized = path === '' ? '/' : path.startsWith('/') ? path : `/${path}`;
  const after = normalized.slice(1);
  const slash = after.indexOf('/');
  const first = (slash === -1 ? after : after.slice(0, slash)).toLowerCase();
  let rest: string;
  if (first === 'es' || first === 'en') {
    const remainder = slash === -1 ? '' : after.slice(slash);
    rest = remainder === '' ? '/' : remainder;
  } else {
    rest = normalized;
  }
  if (locale === DEFAULT_LOCALE) return rest;
  return rest === '/' ? '/en/' : `/en${rest}`;
}

describe('LanguageSwitcher.astro — contrato de accesibilidad (fuente)', () => {
  it('expone un nombre accesible via aria-label con switcher.label en el nav (Req 5.3, 4.1)', () => {
    expect(SWITCHER_SOURCE).toMatch(/<nav[^>]*aria-label=\{t\(active, 'switcher\.label'\)\}/);
  });

  it('marca la opción activa con aria-current="true" de forma determinable (Req 5.5)', () => {
    expect(SWITCHER_SOURCE).toContain("aria-current={opt.isActive ? 'true' : undefined}");
  });

  it('proyecta hreflang, lang y data-locale en cada opción (Req 5.4, 5.6)', () => {
    expect(SWITCHER_SOURCE).toContain('hreflang={opt.hreflang}');
    expect(SWITCHER_SOURCE).toContain('lang={opt.lang}');
    expect(SWITCHER_SOURCE).toContain('data-locale={opt.locale}');
  });

  it('usa enlaces nativos <a href> operables por teclado (Req 5.2)', () => {
    expect(SWITCHER_SOURCE).toMatch(/<a\b[\s\S]*?href=\{opt\.href\}/);
  });

  it('incluye una región viva role="status" para el aviso de idioma no disponible (Req 5.7)', () => {
    expect(SWITCHER_SOURCE).toMatch(/role="status"[^>]*data-lang-status/);
    // El mensaje accesible proviene de switcher.unavailable.
    expect(SWITCHER_SOURCE).toContain("t(active, 'switcher.unavailable')");
  });

  it('define estilo de foco visible via :focus-visible (Req 5.1)', () => {
    expect(SWITCHER_SOURCE).toContain('.kll-lang__option:focus-visible');
    expect(SWITCHER_SOURCE).toMatch(/:focus-visible\s*\{[\s\S]*?outline:/);
  });

  it('guarda la Language_Preference via writeLanguagePreference antes de navegar (Req 12.1)', () => {
    expect(SWITCHER_SOURCE).toContain('writeLanguagePreference');
    expect(SWITCHER_SOURCE).toContain("from '../lib/language-preference'");
  });

  it('consume el modelo puro languageSwitcherOptions (Req 4.3)', () => {
    expect(SWITCHER_SOURCE).toContain('languageSwitcherOptions(currentPath, active)');
  });
});

describe('languageSwitcherOptions — modelo que renderiza la plantilla', () => {
  const PATHS = [
    '/',
    '/projects',
    '/projects/01-foo',
    '/en',
    '/en/projects',
    '/en/projects/01-foo',
    '/login',
  ] as const;

  for (const activeLocale of SUPPORTED_LOCALES) {
    for (const path of PATHS) {
      it(`para activeLocale="${activeLocale}" y path="${path}" produce opciones accesibles correctas`, () => {
        const options = languageSwitcherOptions(path, activeLocale);

        // Exactamente una opción por locale soportado, en orden canónico.
        expect(options).toHaveLength(SUPPORTED_LOCALES.length);
        expect(options.map((o) => o.locale)).toEqual([...SUPPORTED_LOCALES]);

        // Exactamente una opción activa, la del locale activo.
        const active = options.filter((o) => o.isActive);
        expect(active).toHaveLength(1);
        expect(active[0].locale).toBe(activeLocale);

        for (const opt of options) {
          // hreflang y lang coinciden con el locale de destino (Req 5.4, 5.6).
          expect(opt.hreflang).toBe(opt.locale);
          expect(opt.lang).toBe(opt.locale);
          // Endónimo correcto (Req 5.4).
          expect(opt.name).toBe(ENDONYMS[opt.locale]);
          // href = ruta equivalente en el locale de destino (Req 4.3, 2.x).
          expect(opt.href).toBe(expectedHref(path, opt.locale));
          // isActive solo verdadero para el locale activo (Req 5.5).
          expect(opt.isActive).toBe(opt.locale === activeLocale);
        }
      });
    }
  }

  it('el href de la opción es (Default_Locale) nunca lleva prefijo /en (preserva CloudFront_Links)', () => {
    for (const path of PATHS) {
      const es = languageSwitcherOptions(path, 'es').find((o) => o.locale === 'es')!;
      expect(es.href.startsWith('/en')).toBe(false);
    }
  });

  it('el href de la opción en siempre empieza por /en', () => {
    for (const path of PATHS) {
      const en = languageSwitcherOptions(path, 'es').find((o) => o.locale === 'en')!;
      expect(en.href.startsWith('/en')).toBe(true);
    }
  });
});
