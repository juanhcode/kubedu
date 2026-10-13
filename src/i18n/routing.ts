/**
 * Utilidades puras de enrutado i18n de Kubedu.
 *
 * Este módulo concentra la lógica determinista de resolución y construcción de
 * rutas por locale (I18n_Router). No toca el DOM, `localStorage`, ni la red:
 * son funciones puras y testeables, objetivo natural del property-based testing
 * (ver Correctness Properties del diseño). La configuración declarativa del
 * enrutado nativo (`i18n` de `astro.config.mjs`) vive aparte; aquí solo está la
 * lógica que las páginas, el middleware y el Language_Switcher comparten.
 *
 * El esquema de URLs (Requisito 2) es:
 *  - Español (`es`, Default_Locale): **sin prefijo** (`/projects`), para no
 *    romper los CloudFront_Links ya publicados (Req 2.1, 2.3, 14.6).
 *  - Inglés (`en`): **con prefijo** `/en` (`/en/projects`) (Req 2.2, 2.4).
 *
 * NOTA: este fichero implementa `isSupportedLocale` y `localeFromPath`
 * (tarea 3.1) y la construcción de URLs equivalentes y por locale
 * (`equivalentPath`, `loginPathForLocale`, `homePathForLocale`,
 * `absoluteUrlForLocale`, `buildAlternates`, tarea 3.4). Las utilidades
 * `sanitizeRedirect` y `languageSwitcherOptions` pertenecen a la tarea 3.7 y se
 * añadirán aquí más adelante.
 *
 * Requisitos: 1.1, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.3, 7.2,
 * 9.1, 9.2, 9.5, 9.6, 13.2, 13.3, 13.4, 13.5.
 */
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, type Locale } from './index';

/**
 * Type guard de pertenencia a Supported_Locales (Req 1.1, 7.2).
 *
 * Devuelve `true` si y solo si `v` es exactamente `'es'` o `'en'`. Acepta
 * `unknown` para poder validar valores de origen no fiable (p. ej. un valor
 * leído de `localStorage` o del perfil DynamoDB) sin lanzar: cualquier cosa que
 * no sea un string de un locale soportado produce `false`.
 *
 * Esta es la unidad bajo test de la Property 1 (Pertenencia al conjunto de
 * locales soportados).
 */
export function isSupportedLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(v);
}

/**
 * Resultado de resolver el locale a partir de una ruta.
 *
 * - `locale`: el locale efectivo de la ruta, siempre dentro de Supported_Locales.
 * - `rest`: el path **sin** el prefijo de locale, siempre empezando por `/`.
 */
export interface LocaleFromPath {
  locale: Locale;
  rest: string;
}

/**
 * Resuelve el locale de una ruta a partir de su primer segmento (Req 1.3, 1.4,
 * 1.5, 3.1, 3.2, 3.3, 3.4). Es la unidad bajo test de la Property 2 (Resolución
 * del locale desde la ruta).
 *
 * Reglas (deterministas, nunca lanza):
 *  - Si el primer segmento coincide —**sin distinción de mayúsculas/minúsculas**—
 *    con un locale soportado (p. ej. `/en`, `/EN`, `/En`), ese es el `locale` y
 *    `rest` es el path sin dicho prefijo. El locale devuelto siempre está
 *    normalizado a minúsculas (la forma canónica de Supported_Locales).
 *  - En cualquier otro caso —raíz (`/`), sin prefijo (`/projects`) o prefijo no
 *    soportado (`/xx/...`)— el `locale` es el Default_Locale (`es`) y `rest`
 *    conserva el path **completo** (no se recorta nada).
 *
 * Normalización de `rest` (contrato explícito del que dependen la Property 2 y
 * `equivalentPath` en tareas posteriores):
 *  - `rest` **siempre** empieza por `/`.
 *  - Al quitar un prefijo de locale, si no queda nada tras él, `rest` es `/`
 *    (p. ej. `/en` ⇒ `rest = '/'`, `/en/` ⇒ `rest = '/'`).
 *  - El resto del path se preserva verbatim (incluidos subrutas y, si los
 *    hubiera, query/hash que vinieran incluidos en `path`; esta función opera
 *    sobre el `pathname`, los parámetros se gestionan en la capa llamante).
 *
 * Ejemplos:
 *  - `'/'`             ⇒ `{ locale: 'es', rest: '/' }`
 *  - `'/projects'`     ⇒ `{ locale: 'es', rest: '/projects' }`
 *  - `'/en'`           ⇒ `{ locale: 'en', rest: '/' }`
 *  - `'/en/'`          ⇒ `{ locale: 'en', rest: '/' }`
 *  - `'/en/projects'`  ⇒ `{ locale: 'en', rest: '/projects' }`
 *  - `'/EN/projects'`  ⇒ `{ locale: 'en', rest: '/projects' }`
 *  - `'/xx/projects'`  ⇒ `{ locale: 'es', rest: '/xx/projects' }`
 */
export function localeFromPath(path: string): LocaleFromPath {
  // Normaliza la entrada a un path que empiece por `/`. Una cadena vacía o sin
  // barra inicial se trata como ruta absoluta equivalente para ser tolerante.
  const normalized = path === '' ? '/' : path.startsWith('/') ? path : `/${path}`;

  // Primer segmento: lo que hay entre la primera y la segunda `/`.
  // Para `/en/projects` ⇒ `en`; para `/` ⇒ `''`.
  const afterLeadingSlash = normalized.slice(1);
  const slashIndex = afterLeadingSlash.indexOf('/');
  const firstSegment =
    slashIndex === -1 ? afterLeadingSlash : afterLeadingSlash.slice(0, slashIndex);

  const candidate = firstSegment.toLowerCase();

  // ¿El primer segmento es un locale soportado (case-insensitive)?
  if (isSupportedLocale(candidate)) {
    // `rest` = path tras el prefijo de locale. Si no queda nada, es `/`.
    const remainder =
      slashIndex === -1 ? '' : afterLeadingSlash.slice(slashIndex);
    const rest = remainder === '' ? '/' : remainder;
    return { locale: candidate, rest };
  }

  // Sin prefijo de locale válido: Default_Locale y path completo preservado.
  return { locale: DEFAULT_LOCALE, rest: normalized };
}

/**
 * Construye la ruta equivalente de un `path` en el `locale` destino, aplicando
 * el esquema de URLs del Requisito 2 (Req 2.1, 2.2, 2.3, 4.3). Es la unidad bajo
 * test de la Property 3 (Forma y round-trip de la URL por locale).
 *
 * Se apoya en `localeFromPath` para extraer el `rest` (path sin prefijo de
 * locale, siempre empezando por `/`) y lo reconstruye según el locale destino:
 *  - `es` (Default_Locale): **sin prefijo** — devuelve el `rest` normalizado tal
 *    cual (p. ej. `/projects`, `/`), preservando los CloudFront_Links.
 *  - `en`: **con prefijo** `/en` — antepone `/en` al `rest`. Para la raíz
 *    (`rest === '/'`) produce `/en/` (coherente con `homePathForLocale('en')` y
 *    con la normalización de `localeFromPath`, que mapea `/en` y `/en/` a `/`).
 *
 * Round-trip (Property 3): como `equivalentPath` normaliza siempre a través de
 * `rest`, volver al locale original reproduce el path normalizado. Es decir,
 * `equivalentPath(equivalentPath(p, 'en'), 'es')` es igual al `rest` de `p`
 * (su forma normalizada sin prefijo), y análogamente al revés.
 *
 * Ejemplos:
 *  - `('/projects', 'es')`    ⇒ `'/projects'`
 *  - `('/projects', 'en')`    ⇒ `'/en/projects'`
 *  - `('/en/projects', 'es')` ⇒ `'/projects'`
 *  - `('/en/projects', 'en')` ⇒ `'/en/projects'`
 *  - `('/', 'en')`            ⇒ `'/en/'`
 *  - `('/en', 'es')`          ⇒ `'/'`
 */
export function equivalentPath(path: string, locale: Locale): string {
  // `rest` es el path sin prefijo de locale, siempre empezando por `/`.
  const { rest } = localeFromPath(path);

  if (locale === DEFAULT_LOCALE) {
    // Español: sin prefijo, el `rest` normalizado es la forma final.
    return rest;
  }

  // Inglés: se antepone `/en`. Para la raíz (`/`) el resultado es `/en/`; para
  // cualquier otra subruta (`/projects`) resulta `/en/projects`.
  return rest === '/' ? '/en/' : `/en${rest}`;
}

/**
 * Ruta de login localizada (Req 9.1, 9.2, 9.5). El middleware la usa como
 * destino del redirect cuando una ruta protegida no tiene sesión, conservando
 * el locale de la petición original.
 *
 *  - `loginPathForLocale('es') === '/login'`
 *  - `loginPathForLocale('en') === '/en/login'`
 */
export function loginPathForLocale(locale: Locale): string {
  return equivalentPath('/login', locale);
}

/**
 * Página de inicio localizada (Req 9.6). Destino por defecto cuando el
 * parámetro `redirect` está ausente, vacío o fuera del área conocida.
 *
 *  - `homePathForLocale('es') === '/'`
 *  - `homePathForLocale('en') === '/en/'`
 */
export function homePathForLocale(locale: Locale): string {
  return equivalentPath('/', locale);
}

/**
 * Construye la URL **absoluta** de un `path` en el `locale` destino, según el
 * esquema del Requisito 2 (es sin prefijo, en con `/en`) (Req 13.2, 13.4). Se
 * usa para los enlaces `hreflang`/`x-default` del `<head>` (SEO) y para
 * cualquier consumidor que necesite URLs completas.
 *
 * Combina `equivalentPath` (ruta equivalente por locale) con `new URL`, usando
 * `site` como base. `site` puede ser un string (p. ej.
 * `'https://d3biq16yvr221f.cloudfront.net'`) o una instancia de `URL` (p. ej.
 * `Astro.site`).
 *
 * Ejemplos (con `site = 'https://d3biq16yvr221f.cloudfront.net'`):
 *  - `(site, '/projects', 'es')` ⇒ `'https://d3biq16yvr221f.cloudfront.net/projects'`
 *  - `(site, '/projects', 'en')` ⇒ `'https://d3biq16yvr221f.cloudfront.net/en/projects'`
 */
export function absoluteUrlForLocale(
  site: string | URL,
  path: string,
  locale: Locale,
): string {
  const base = typeof site === 'string' ? site : site.href;
  return new URL(equivalentPath(path, locale), base).href;
}

/** Un enlace alternate de SEO: locale destino + URL absoluta a su variante. */
export interface Alternate {
  loc: Locale;
  href: string;
}

/**
 * Construye la lista de enlaces alternates (`hreflang`) de una página (Req 13.2,
 * 13.3, 13.4, 13.5). Es, junto con `absoluteUrlForLocale`, la unidad bajo test
 * de la Property 13 (Enlaces alternates de SEO).
 *
 * Emite **exactamente un** alternate por cada locale presente en
 * `availableLocales` (los locales en que la página tiene variante), omitiendo
 * los ausentes (Req 13.5). Cada `href` es absoluto y respeta el esquema del
 * Requisito 2 vía `absoluteUrlForLocale`. El orden sigue el de Supported_Locales
 * (Default_Locale primero) para que la salida sea determinista con independencia
 * del orden de `availableLocales`.
 *
 * El `x-default` (único, apuntando a la variante en Default_Locale, Req 13.3) lo
 * emite la capa de `<head>` por separado con `absoluteUrlForLocale(site, path,
 * DEFAULT_LOCALE)`; `buildAlternates` cubre solo los `hreflang` por locale.
 */
export function buildAlternates(
  site: string | URL,
  path: string,
  availableLocales: readonly Locale[],
): Alternate[] {
  // Se itera Supported_Locales (orden canónico) y se conserva solo el que esté
  // disponible, garantizando como mucho un alternate por locale y sin duplicados
  // aunque `availableLocales` traiga repeticiones.
  return SUPPORTED_LOCALES.filter((loc) => availableLocales.includes(loc)).map(
    (loc) => ({ loc, href: absoluteUrlForLocale(site, path, loc) }),
  );
}

/**
 * Prefijos del área de contenido conocida (I18n_Router). Un destino de
 * redirección solo se considera seguro si apunta dentro de ella en alguno de
 * los dos locales (`/projects` para `es`, `/en/projects` para `en`), que es la
 * única zona a la que tiene sentido devolver al usuario tras autenticarse.
 */
const KNOWN_REDIRECT_BASES = ['/projects', '/en/projects'] as const;

/**
 * Comprueba que `target` cae dentro de una base de contenido conocida
 * respetando el límite de segmento: vale la base exacta (`/projects`) o la base
 * seguida de `/`, `?` o `#` (`/projects/01`, `/projects?x=1`), pero no un path
 * distinto que solo comparta el prefijo textual (`/projectsevil`). Así se evita
 * tratar como interna una ruta ajena que empiece por las mismas letras.
 */
function isWithinKnownArea(target: string): boolean {
  return KNOWN_REDIRECT_BASES.some((base) => {
    if (target === base) return true;
    if (!target.startsWith(base)) return false;
    const next = target.charAt(base.length);
    return next === '/' || next === '?' || next === '#';
  });
}

/**
 * Sanea el destino de una redirección post-login para evitar open-redirects
 * (Req 9.6). Es la unidad bajo test de la Property 9 (Saneamiento del destino de
 * redirección).
 *
 * El `redirect` llega de fuente no fiable (el parámetro `?redirect=` de la URL
 * de login, que el middleware codifica percent-encoded al construir el enlace).
 * El contrato es defensivo: solo se devuelve el destino tal cual si —tras
 * decodificarlo si viene percent-encoded— es un path **interno** del área de
 * contenido conocida (`/projects` o `/en/projects`). En **cualquier** otro caso
 * se devuelve `homePathForLocale(locale)`:
 *  - ausente/vacío/`null`/`undefined`,
 *  - fuera del área conocida (p. ej. `/login`, `/`, `/otra-cosa`),
 *  - intentos de open-redirect: protocol-relative (`//evil.com`), absolutos
 *    (`https://evil.com`, `http://...`), o cualquier cosa que no empiece por `/`.
 *
 * Nota de seguridad: solo se admiten paths **same-origin** del área conocida.
 * Un valor como `//evil.com` empieza por `/` pero no por `/projects`, así que
 * cae en el fallback a home; igual que `https://...` (no empieza por `/`). El
 * `decodeURIComponent` puede lanzar ante secuencias percent malformadas: en ese
 * caso se trata como no fiable y se devuelve home, sin propagar la excepción.
 *
 * Ejemplos (con `locale = 'es'`, `home = '/'`):
 *  - `('/projects', 'es')`            ⇒ `'/projects'`
 *  - `('/projects/01', 'es')`         ⇒ `'/projects/01'`
 *  - `('/en/projects', 'en')`         ⇒ `'/en/projects'`
 *  - `('%2Fen%2Fprojects', 'en')`     ⇒ `'/en/projects'`  (decodificado)
 *  - `(undefined, 'es')`              ⇒ `'/'`
 *  - `('', 'en')`                     ⇒ `'/en/'`
 *  - `('//evil.com', 'es')`           ⇒ `'/'`
 *  - `('https://evil.com', 'es')`     ⇒ `'/'`
 *  - `('/login', 'es')`               ⇒ `'/'`
 */
export function sanitizeRedirect(
  redirect: string | null | undefined,
  locale: Locale,
): string {
  const home = homePathForLocale(locale);

  // Ausente/vacío ⇒ home.
  if (redirect == null || redirect === '') return home;

  // Decodifica si viene percent-encoded. Una secuencia malformada lanza; en ese
  // caso el valor no es fiable y se degrada a home.
  let candidate: string;
  try {
    candidate = decodeURIComponent(redirect);
  } catch {
    return home;
  }

  // Solo se admite un path interno del área de contenido conocida. Esto excluye
  // automáticamente `//evil.com` (no empieza por `/projects`), `https://...`
  // (no empieza por `/`) y cualquier ruta fuera del área.
  return isWithinKnownArea(candidate) ? candidate : home;
}

/**
 * Una opción del Language_Switcher: el locale de destino, el `href` a su
 * variante equivalente de la ruta actual, el nombre del idioma en su propio
 * idioma, si es el locale activo, y los atributos de accesibilidad/SEO
 * (`hreflang`, `lang`) que el componente proyecta sobre cada enlace.
 */
export interface LanguageOption {
  /** Locale de destino de la opción (dentro de Supported_Locales). */
  locale: Locale;
  /** URL equivalente de la ruta actual en el locale de destino (Req 4.3). */
  href: string;
  /** Nombre del idioma en su propio idioma ('Español' / 'English') (Req 5.4). */
  name: string;
  /** `true` solo en la opción del locale activo (Req 5.5). */
  isActive: boolean;
  /** `hreflang` del enlace, igual al locale de destino (Req 5.6). */
  hreflang: Locale;
  /** Atributo `lang` del enlace, igual al locale de destino (Req 5.4). */
  lang: Locale;
}

/**
 * Nombre de cada idioma en su propio idioma (endónimo), para que cada opción
 * del switcher se presente en su lengua de destino (Req 5.4).
 */
const LOCALE_NAMES: Record<Locale, string> = { es: 'Español', en: 'English' };

/**
 * Construye el modelo de opciones del Language_Switcher para un `path` y el
 * `activeLocale` actual (Req 4.2, 5.4, 5.5, 5.6). Es la unidad bajo test de la
 * Property 14 (Modelo de opciones del Language_Switcher).
 *
 * Emite **exactamente una** opción por cada locale de Supported_Locales (en su
 * orden canónico, Default_Locale primero), con **exactamente una** marcada como
 * activa (`isActive === true`, la del `activeLocale`). Cada opción expone:
 *  - `href = equivalentPath(path, locale)`: la variante equivalente de la ruta
 *    actual en el locale de destino, siempre navegable (Req 4.3).
 *  - `name`: el nombre del idioma en su propio idioma ('Español'/'English').
 *  - `hreflang` y `lang`: ambos iguales al locale de destino (Req 5.4, 5.6).
 *
 * La capa `.astro` consume este modelo para renderizar los enlaces con
 * `aria-current="true"` en la opción activa; aquí solo vive la lógica pura.
 */
export function languageSwitcherOptions(
  path: string,
  activeLocale: Locale,
): LanguageOption[] {
  return SUPPORTED_LOCALES.map((locale) => ({
    locale,
    href: equivalentPath(path, locale),
    name: LOCALE_NAMES[locale],
    isActive: locale === activeLocale,
    hreflang: locale,
    lang: locale,
  }));
}
