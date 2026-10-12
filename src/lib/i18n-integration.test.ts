import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

// =============================================================================
// Tests de integración / smoke de la internacionalización (Tarea 19.1).
//
// El diseño (Testing Strategy → SMOKE / INTEGRATION) especifica que la capa de
// configuración declarativa (Astro i18n, `output`, `site`) y los límites de
// integración (variantes de contenido por locale, prerender de páginas) se
// cubren con smoke/integration tests, NO con property-based testing.
//
// Como aquí no podemos levantar un servidor Astro en vivo, estos tests se
// implementan como smokes deterministas de configuración y contenido: leen los
// ficheros reales del repo (astro.config.mjs, package.json, páginas .astro y los
// 15 módulos Tetragon) y afirman propiedades estructurales estables. Son puros,
// rápidos y no dependen de red ni de render.
//
// Los paths se resuelven desde la raíz del repo. Vitest ejecuta con CWD = raíz
// del proyecto (donde vive vitest.config.ts), así que resolvemos relativo a ella.
// =============================================================================

const REPO_ROOT = resolve(__dirname, '..', '..');

function readRepoFile(relPath: string): string {
  const abs = join(REPO_ROOT, relPath);
  return readFileSync(abs, 'utf8');
}

// -----------------------------------------------------------------------------
// 1. CONFIG smoke — astro.config.mjs + package.json
//    (Req 1.6, 2.4, 2.5, 14.1, 14.7)
// -----------------------------------------------------------------------------
describe('CONFIG smoke: astro.config.mjs e i18n nativo', () => {
  const config = readRepoFile('astro.config.mjs');

  // Normalizamos espacios para que las aserciones toleren el formateo del bloque.
  const normalized = config.replace(/\s+/g, ' ');

  it('declara i18n con locales exactamente [es, en] (Req 1.6, 14.1)', () => {
    expect(normalized).toMatch(/i18n\s*:/);
    // locales: ['es', 'en'] con comillas simples o dobles, en ese orden.
    expect(normalized).toMatch(
      /locales\s*:\s*\[\s*['"]es['"]\s*,\s*['"]en['"]\s*\]/,
    );
  });

  it("defaultLocale es 'es' (Req 1.6, 2.4)", () => {
    expect(normalized).toMatch(/defaultLocale\s*:\s*['"]es['"]/);
  });

  it('prefixDefaultLocale es false — el español se sirve sin prefijo (Req 2.4, 14.7)', () => {
    expect(normalized).toMatch(/prefixDefaultLocale\s*:\s*false/);
  });

  it('redirectToDefaultLocale es false — la raíz no redirige (Req 2.4, 14.7)', () => {
    expect(normalized).toMatch(/redirectToDefaultLocale\s*:\s*false/);
  });

  it("output es 'server' (SSR) (Req 14.1)", () => {
    expect(normalized).toMatch(/output\s*:\s*['"]server['"]/);
  });

  it('site está presente para construir URLs absolutas de hreflang (Req 2.5)', () => {
    expect(normalized).toMatch(/site\s*:\s*['"]https?:\/\/[^'"]+['"]/);
  });

  it('usa el adaptador astro-sst para el deploy serverless (no regresión)', () => {
    // El deploy en AWS (Lambda+CloudFront) usa el adaptador astro-sst; el modo
    // dev local sigue sirviendo con el servidor de Astro. Antes se usaba el
    // adaptador @astrojs/node standalone (fase previa al deploy serverless).
    expect(normalized).toMatch(/import\s+aws\s+from\s+['"]astro-sst['"]/);
    expect(normalized).toMatch(/adapter\s*:\s*aws\(\)/);
  });
});

describe('CONFIG smoke: package.json sin dependencias i18n externas (Req 14.7)', () => {
  const pkgRaw = readRepoFile('package.json');
  const pkg = JSON.parse(pkgRaw) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    optionalDependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
  };

  // Librerías i18n externas que el diseño prohíbe: el enrutado es NATIVO de Astro 5.
  const FORBIDDEN_I18N_DEPS = [
    'i18next',
    'react-i18next',
    'astro-i18next',
    'astro-i18n',
    '@astrojs/i18n',
    'vue-i18n',
    'next-i18next',
    'svelte-i18n',
    'vue-intl',
    'react-intl',
    'format-message',
    'lingui',
    '@lingui/core',
    'polyglot',
    'node-polyglot',
    'typesafe-i18n',
    'rosetta',
    'intl-messageformat',
    'fluent',
    '@fluent/bundle',
  ];

  const allDeps: Record<string, string> = {
    ...(pkg.dependencies ?? {}),
    ...(pkg.devDependencies ?? {}),
    ...(pkg.optionalDependencies ?? {}),
    ...(pkg.peerDependencies ?? {}),
  };

  it('no incluye ninguna librería i18n de terceros', () => {
    const present = FORBIDDEN_I18N_DEPS.filter((dep) =>
      Object.prototype.hasOwnProperty.call(allDeps, dep),
    );
    expect(present).toEqual([]);
  });

  it('tampoco hay paquetes cuyo nombre sugiera un framework i18n externo', () => {
    // Red de seguridad: nada que empiece por "i18next" o contenga "-i18n"
    // (p. ej. "astro-i18next", "next-i18next"). El enrutado nativo de Astro
    // no aparece como dependencia aparte, así que esto no da falsos positivos.
    const suspicious = Object.keys(allDeps).filter(
      (name) => /^i18next/.test(name) || /-i18n(ext)?$/.test(name) || /-i18n-/.test(name),
    );
    expect(suspicious).toEqual([]);
  });
});

// -----------------------------------------------------------------------------
// 2. PRERENDER smoke — páginas públicas (true) vs. contenido SSR (false)
//    (Req 8.4, 14.2, 14.3)
// -----------------------------------------------------------------------------
describe('PRERENDER smoke: páginas públicas prerenderizadas (Req 14.2, 14.3)', () => {
  // Páginas públicas sin dependencia de sesión → deben prerenderizarse.
  const PRERENDER_TRUE_PAGES = [
    'src/pages/index.astro',
    'src/pages/login.astro',
    'src/pages/register.astro',
    'src/pages/forgot-password.astro',
    'src/pages/404.astro',
    'src/pages/en/index.astro',
    'src/pages/en/login.astro',
    'src/pages/en/register.astro',
    'src/pages/en/forgot-password.astro',
    'src/pages/en/404.astro',
  ];

  it.each(PRERENDER_TRUE_PAGES)('%s declara prerender = true', (relPath) => {
    const src = readRepoFile(relPath);
    expect(src).toMatch(/export\s+const\s+prerender\s*=\s*true\s*;/);
    // Y nunca lo contradice declarándolo false en el mismo fichero.
    expect(src).not.toMatch(/export\s+const\s+prerender\s*=\s*false\s*;/);
  });
});

describe('PRERENDER smoke: wrappers de contenido SSR (Req 8.4, 14.2)', () => {
  // Páginas de contenido protegido → SSR, nunca prerenderizadas.
  const PRERENDER_FALSE_PAGES = [
    'src/pages/projects/index.astro',
    'src/pages/projects/[project]/index.astro',
    'src/pages/projects/[project]/[module].astro',
    'src/pages/en/projects/index.astro',
    'src/pages/en/projects/[project]/index.astro',
    'src/pages/en/projects/[project]/[module].astro',
  ];

  it.each(PRERENDER_FALSE_PAGES)('%s declara prerender = false', (relPath) => {
    const src = readRepoFile(relPath);
    expect(src).toMatch(/export\s+const\s+prerender\s*=\s*false\s*;/);
    // Y nunca lo contradice declarándolo true en el mismo fichero.
    expect(src).not.toMatch(/export\s+const\s+prerender\s*=\s*true\s*;/);
  });
});

// -----------------------------------------------------------------------------
// 3. CONTENT smoke — las 15 lecciones Tetragon tienen variante es + en
//    (Req 7.3, 11.1, 11.2, 11.3)
// -----------------------------------------------------------------------------
describe('CONTENT smoke: variantes es/en de los módulos Tetragon (Req 7.3, 11.1, 11.2, 11.3)', () => {
  const LESSONS_DIR = join(
    REPO_ROOT,
    'projects',
    '01-tetragon-runtime-security',
    'lessons',
  );

  // Globbing robusto: solo subdirectorios de lessons/ (ignora .gitkeep y ficheros).
  const lessonDirs = readdirSync(LESSONS_DIR)
    .filter((name) => statSync(join(LESSONS_DIR, name)).isDirectory())
    .sort();

  it('hay exactamente 15 lecciones (Req 11.1)', () => {
    expect(lessonDirs).toHaveLength(15);
  });

  // Extrae el frontmatter YAML (bloque entre los primeros dos marcadores ---).
  function frontmatterOf(mdContent: string): string {
    const match = mdContent.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    return match ? match[1] : '';
  }

  // Afirma que una clave YAML tiene el valor esperado, tolerando comillas
  // simples/dobles o ausencia de comillas (p. ej. `lang: "en"`, `lang: en`).
  function expectYamlKeyValue(frontmatter: string, key: string, value: string) {
    const re = new RegExp(`^${key}\\s*:\\s*['"]?${value}['"]?\\s*$`, 'm');
    return re.test(frontmatter);
  }

  it.each(lessonDirs)(
    'lección %s tiene index.md e index.en.md con frontmatter en inglés válido',
    (lessonName) => {
      const dir = join(LESSONS_DIR, lessonName);
      const esPath = join(dir, 'index.md');
      const enPath = join(dir, 'index.en.md');

      // Ambas variantes deben existir (Req 7.3, 11.1).
      expect(existsSync(esPath), `${lessonName}: falta index.md`).toBe(true);
      expect(existsSync(enPath), `${lessonName}: falta index.en.md`).toBe(true);

      // La variante inglesa nace como traducción en revisión (Req 11.2, 11.3).
      const enFrontmatter = frontmatterOf(readFileSync(enPath, 'utf8'));
      expect(
        enFrontmatter.length,
        `${lessonName}: index.en.md no tiene frontmatter YAML`,
      ).toBeGreaterThan(0);

      expect(
        expectYamlKeyValue(enFrontmatter, 'lang', 'en'),
        `${lessonName}: index.en.md debe declarar lang: "en"`,
      ).toBe(true);

      expect(
        expectYamlKeyValue(enFrontmatter, 'reviewStatus', 'draft'),
        `${lessonName}: index.en.md debe declarar reviewStatus: "draft"`,
      ).toBe(true);
    },
  );
});
