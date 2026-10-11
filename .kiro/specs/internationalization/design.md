# Documento de Diseño — Internacionalización (i18n es/en) de Lumen

## Overview

Esta funcionalidad añade soporte multi-idioma (español e inglés) a **Lumen**, la plataforma educativa construida con **Astro 5 en modo servidor** (`output: 'server'`, adaptador `@astrojs/node` standalone), desplegada tras CloudFront en `https://d3biq16yvr221f.cloudfront.net` y en la rama `feat/github-auth` (Node 22, tests con Vitest).

El diseño se apoya **exclusivamente en el enrutado i18n nativo de Astro 5** (clave `i18n` de `astro.config.mjs`), sin ninguna librería externa (Requisito 14.7). El objetivo transversal e innegociable es **no romper lo que ya funciona** (Requisito 14): las URLs españolas existentes permanecen idénticas y sin prefijo, las páginas públicas prerenderizadas siguen siéndolo, la protección server-side sigue operativa, y `astro build` permanece en verde.

### Decisiones confirmadas que gobiernan el diseño

1. **Astro i18n nativo.** Se configura la clave `i18n` con `locales: ['es', 'en']`, `defaultLocale: 'es'` y `routing: { prefixDefaultLocale: false }`. Esto hace que `es` se sirva **sin prefijo** (`/projects`) y `en` **con prefijo** (`/en/projects`). Las URLs ya publicadas en CloudFront no cambian (Requisitos 2.1, 2.3, 2.4, 14.6).
2. **Español = Default_Locale sin prefijo; inglés con `/en`.** `prefixDefaultLocale: false` cubre exactamente esto.
3. **Contenido traducido de los 15 módulos de Tetragon dentro de alcance.** Enfoque: **el agente traduce → el usuario revisa → se publica**. Una variante inglesa no revisada se marca con `reviewStatus: 'draft'` en el frontmatter y queda **excluida de la entrega publicada en `en`** mediante un filtro de publicación en la capa de resolución de contenido (Requisito 11.3). Las alternativas (traducción manual completa, o traducción automática sin revisión) se descartan explícitamente.
4. **Memoria de preferencia de idioma.** `localStorage` para Guest (clave única con fallback tolerante, reutilizando el patrón de `src/lib/storage.ts` y de `lumen:last-provider` de `OAuthButtons.astro`); persistencia opcional en el perfil DynamoDB para Authenticated_User, consistente con el patrón "recordar último método de acceso".

### Resumen de investigación (estado actual del código)

- `astro.config.mjs`: `output: 'server'`, adaptador node standalone, integraciones `mdx()` + `preact()`, markdown con Shiki + `rehype-mermaid`, y el workaround `vite.optimizeDeps.noDiscovery: true` (con `include` predeclarado) para que `astro dev` no tropiece al pre-escanear backticks en comentarios del frontmatter `.astro`. **Este workaround se conserva** y conviene vigilarlo al añadir el módulo `src/i18n/` (ver Error Handling).
- `src/middleware.ts`: resuelve sesión Better Auth (`auth.api.getSession`), la expone en `context.locals.{session,user}`, protege `PROTECTED_PREFIXES = ['/projects']` con `isProtected()`, redirige a `/login?redirect=` y **salta la resolución de sesión en `context.isPrerendered`**.
- `src/content.config.ts` + `src/lib/schema.ts`: cinco colecciones (`projects`, `modules`, `labs`, `challenges`, `solutions`) con glob loaders cuyo `base` es `./projects` (no `src/content`). Patrones `*/README.md`, `*/lessons/**/*.{md,mdx}`, `*/labs/**/*.{md,mdx}`, etc. Los 15 módulos viven en `projects/01-tetragon-runtime-security/lessons/<NN>-<slug>/index.md`.
- Páginas prerenderizadas (`prerender = true`): `index.astro`, `login.astro`, `register.astro`, `forgot-password.astro`, `404.astro`. Páginas SSR (`prerender = false`): `projects/index.astro`, `projects/[project]/index.astro`, `projects/[project]/[module].astro`, que resuelven datos desde `Astro.params` contra las colecciones (ya no usan `getStaticPaths`).
- Cadenas de UI en español embebidas en `Nav.astro` (marca "Lumen", "Home"/"Proyectos", "Iniciar sesión"/"Empezar gratis"/"Mis proyectos"/"Cerrar sesión", toggle de tema), `BaseLayout.astro` (`<html lang="es">`, skip-link, footer), `ModuleLayout.astro` ("Módulo N de M", etc.), plantillas de página y auth (`AuthShell.astro`, `OAuthButtons.astro`).
- `src/lib/storage.ts`: patrón de acceso a `localStorage` con detección de operatividad (prueba set/remove) y fallback que nunca lanza — modelo a imitar para `Language_Preference`.

## Architecture

### Vista de alto nivel

```mermaid
flowchart TD
    Req[Petición HTTP] --> CF[CloudFront]
    CF --> Lambda[Astro Node handler]
    Lambda --> I18N[I18n_Router nativo Astro 5]
    I18N -->|resuelve Astro.currentLocale| MW[middleware.ts]
    MW -->|isProtected locale-aware| Prot{¿Ruta protegida?}
    Prot -->|sí y sin sesión| Redir[redirect a login localizado]
    Prot -->|no o con sesión| Route[Resolución de página]
    Route --> Pages[Páginas .astro es/en]
    Pages --> DataHelper[localizedContent helper]
    Pages --> UIDict[UI_Dictionary t locale key]
    DataHelper --> Collections[(Content Collections glob projects)]
    UIDict --> I18nMod[src/i18n es.json / en.json]
    Pages --> Head[BaseLayout head: lang + hreflang]
    Pages --> Switcher[Language_Switcher en Nav]
```

### Piezas nuevas y modificadas

| Pieza | Tipo | Rol |
|-------|------|-----|
| `astro.config.mjs` (`i18n`) | Modificación | Declara locales, default y estrategia de prefijo. |
| `src/i18n/index.ts` + `es.ts` + `en.ts` | Nuevo | UI_Dictionary tipado y helper `t(locale, key)`. |
| `src/i18n/routing.ts` | Nuevo | Utilidades puras: resolución de locale, construcción de URL equivalente, validación de locale. |
| `src/lib/content-i18n.ts` | Nuevo | Capa de resolución de contenido localizado + filtro de publicación + fallback. |
| `src/lib/language-preference.ts` | Nuevo | Lógica pura de preferencia de idioma (validación + resolución); acceso a `localStorage` con fallback. |
| `src/components/LanguageSwitcher.astro` | Nuevo | Selector de idioma accesible, alojado en `Nav`. |
| `src/middleware.ts` | Modificación | `isProtected()` y redirect locale-aware. |
| `src/content.config.ts` + `src/lib/schema.ts` | Modificación | Campos `lang` y `reviewStatus`; glob loaders por idioma. |
| `src/layouts/BaseLayout.astro` | Modificación | `lang` dinámico + `hreflang`/`x-default` en `<head>`. |
| `src/components/Nav.astro`, layouts, páginas, auth | Modificación | Consumen `UI_Dictionary` vía `t()`. |

### Estrategia de rutas para ambos locales

Astro i18n con `prefixDefaultLocale: false` resuelve el locale a partir de la URL y expone `Astro.currentLocale`. El reto conocido es que **Astro no duplica automáticamente las páginas**: para servir `/en/...` con las mismas páginas que `/...`, se usa el **routing dinámico por locale** evitando copiar a mano cada página.

**Páginas públicas prerenderizadas (home, login, register, forgot-password, 404).** Se mantienen en `es` sin prefijo y prerenderizadas (Requisitos 2.5, 14.2). Para su variante inglesa se adopta la estrategia de **copia fina**: una carpeta `src/pages/en/` con páginas-wrapper mínimas que importan el mismo componente de contenido y le pasan `locale="en"`. Como son estáticas y pocas (5), el coste de mantenerlas es bajo y se evita SSR innecesario. Cada wrapper es `prerender = true` y reusa el cuerpo real a través de un componente compartido, de modo que no se duplica markup, solo el punto de entrada de ruta.

> Alternativa evaluada y descartada: dejar que el middleware reescriba internamente `/en/login` → `login.astro`. Se descarta porque reescribir rutas prerenderizadas en SSR las convertiría de hecho en SSR, violando el Requisito 14.2.

**Páginas de contenido SSR (`projects/**`).** Se mantienen `prerender = false` para ambos locales (Requisito 8.4). Para no duplicar los tres archivos `[project]/[module].astro` etc., se usa un **segmento de ruta opcional de locale** mediante una carpeta `src/pages/[...locale]/projects/` **o**, de forma más alineada con Astro i18n, una pareja de árboles de ruta que comparten un **componente de página real** y un **helper de resolución de datos** (`resolveLocalizedModule`, etc.) keyed por `Astro.currentLocale`:

- Árbol español (sin prefijo): `src/pages/projects/...` (ya existente) pasa a delegar su cuerpo a componentes de página compartidos en `src/pages/_shared/` (p. ej. `ModulePage.astro`), invocados con el locale resuelto.
- Árbol inglés (prefijo `/en`): `src/pages/en/projects/...` con los mismos wrappers finos que invocan los mismos componentes compartidos con `locale="en"`.

Ambos árboles son SSR y comparten el 100 % del markup y de la lógica de datos; lo único duplicado es el fichero de entrada de ruta (pocas líneas). La resolución real de datos vive en `src/lib/content-i18n.ts` y recibe `{ params, locale }`, devolviendo la variante correcta o aplicando fallback. Así se cumple "servir ambos locales sin duplicar cada página a mano" concentrando el markup en `_shared/` y dejando los wrappers como adaptadores de ruta.

> Interacción i18n + prerender: `Astro.currentLocale` está disponible tanto en SSR como en prerender. En las páginas prerenderizadas el locale se fija por la ruta estática (p. ej. `/en/login` ⇒ `en`); en SSR lo resuelve el router por petición. El middleware **no** debe resolver sesión en rutas prerenderizadas (se conserva el guard `context.isPrerendered`).

## Components and Interfaces

### I18n_Router (configuración)

`astro.config.mjs` añade:

```js
i18n: {
  locales: ['es', 'en'],
  defaultLocale: 'es',
  routing: {
    prefixDefaultLocale: false,   // es sin prefijo, en con /en (Req 2.4)
    redirectToDefaultLocale: false, // no redirigir / a /es (Req 2.1, 14.6)
  },
},
```

Esto satisface los Requisitos 1.6, 2.1, 2.2, 2.4 y 14.7. El resto de la configuración (`output`, `adapter`, integraciones, markdown, el workaround `vite.optimizeDeps.noDiscovery`) **permanece sin cambios** (Requisito 14.1).

### UI_Dictionary y helper `t()`

Módulo `src/i18n/` con diccionarios tipados en TypeScript (no JSON suelto), para que las claves estén tipadas y una clave ausente en un locale sea un error de compilación detectable:

```ts
// src/i18n/es.ts
export const es = {
  'nav.brand': 'Lumen',
  'nav.home': 'Home',
  'nav.projects': 'Proyectos',
  'nav.signin': 'Iniciar sesión',
  'nav.cta': 'Empezar gratis',
  'nav.myProjects': 'Mis proyectos',
  'nav.signout': 'Cerrar sesión',
  'nav.themeToggle': 'Cambiar entre tema claro y oscuro',
  'switcher.label': 'Seleccionar idioma',
  'switcher.unavailable': 'Este idioma aún no está disponible',
  'content.fallbackNotice': 'Este contenido aún no está disponible en inglés; se muestra en español.',
  // ... resto de claves de layouts, páginas y auth
} as const;

// src/i18n/en.ts
import type { UIKey } from './index';
export const en: Record<UIKey, string> = {
  'nav.brand': 'Lumen',
  'nav.home': 'Home',
  'nav.projects': 'Projects',
  // ... todas las claves de `es`, traducidas
};
```

```ts
// src/i18n/index.ts
import { es } from './es';
import { en } from './en';

export type Locale = 'es' | 'en';
export const SUPPORTED_LOCALES = ['es', 'en'] as const;
export const DEFAULT_LOCALE: Locale = 'es';
export type UIKey = keyof typeof es;

const DICTIONARIES: Record<Locale, Record<UIKey, string>> = { es, en };

/**
 * Resuelve una UI_String por clave y locale con fallback (Req 3.6, 6.5, 10.1, 10.2):
 *  1. Entrada no vacía en el locale activo.
 *  2. Si falta/está vacía → entrada del Default_Locale (es).
 *  3. Si tampoco existe en es → marcador legible `[[key]]` y aviso de error.
 */
export function t(locale: Locale, key: UIKey): string {
  const active = DICTIONARIES[locale]?.[key];
  if (active && active.trim() !== '') return active;
  const fallback = DICTIONARIES[DEFAULT_LOCALE]?.[key];
  if (fallback && fallback.trim() !== '') return fallback;
  console.error(`[i18n] UI_String ausente en todos los locales: ${key}`);
  return `[[${key}]]`;
}
```

Consumo en `.astro`:

```astro
---
import { t, type Locale } from '../i18n';
const locale = (Astro.currentLocale ?? 'es') as Locale;
---
<a href="/">{t(locale, 'nav.home')}</a>
```

Esto cubre los Requisitos 6.1–6.6 (una entrada por locale por clave, resolución por locale activo, sustitución de cadenas embebidas, fallback y marcador legible). La resolución es un acceso a objeto en memoria (muy por debajo de 50 ms, Requisito 6.3).

### Language_Switcher (`src/components/LanguageSwitcher.astro`)

Alojado dentro de `Nav.astro`, en la navegación principal persistente visible sin scroll (Requisito 4.1). Diseño:

```astro
---
import { SUPPORTED_LOCALES, t, type Locale } from '../i18n';
import { equivalentPath } from '../i18n/routing';

interface Props { currentPath: string; }
const { currentPath } = Astro.props;
const active = (Astro.currentLocale ?? 'es') as Locale;

const LOCALE_NAMES: Record<Locale, string> = { es: 'Español', en: 'English' };
const options = SUPPORTED_LOCALES.map((loc) => ({
  locale: loc,
  href: equivalentPath(currentPath, loc),   // URL equivalente en el otro locale (Req 4.3, 4.4)
  name: LOCALE_NAMES[loc],                   // nombre en su propio idioma (Req 5.4)
  isActive: loc === active,
}));
---
<nav class="kll-lang" aria-label={t(active, 'switcher.label')}>
  <ul class="kll-lang__list" role="list">
    {options.map((opt) => (
      <li>
        <a
          class="kll-lang__option"
          href={opt.href}
          hreflang={opt.locale}
          lang={opt.locale}
          aria-current={opt.isActive ? 'true' : undefined}
          data-locale={opt.locale}
        >{opt.name}</a>
      </li>
    ))}
  </ul>
</nav>
```

Decisiones de accesibilidad (Requisito 5):
- **Nombre accesible del control**: `aria-label` en el `<nav>` contenedor (Req 5.3).
- **Nombre de cada opción en su idioma de destino**: texto "Español"/"English" + atributo `lang` en cada enlace (Req 5.4).
- **Estado activo programáticamente determinable**: `aria-current="true"` en la opción del locale activo (Req 5.2, 5.5) y clase visual distinta.
- **`hreflang`** en cada opción con el código del locale de destino (Req 5.6).
- **Foco visible** con contraste ≥ 3:1 vía `:focus-visible` (Req 5.1), reutilizando los tokens de foco del tema.
- **Operable por teclado**: al ser enlaces `<a>`, Enter los activa de forma nativa; se garantiza orden de tabulación natural (Req 5.2).
- La selección guarda la `Language_Preference` (ver abajo) mediante un `<script>` cliente ligero que escucha el clic/activación antes de navegar; como la navegación es un `<a>`, el guardado es sincrónico sobre `localStorage` (bien dentro de los 500 ms del Req 12.1).

Comportamiento ante locale de destino no disponible para esa página (Req 5.7, 4.5): `equivalentPath` siempre devuelve una URL navegable; si el **contenido** no existe en el locale destino, la página destino aplica Translation_Fallback (Req 10) y muestra el aviso visible (Req 4.6, 10.4). Para el caso explícito de "idioma no disponible" en una opción (p. ej. una página que decide no ofrecer variante), el switcher puede marcar la opción con `aria-disabled="true"` y exponer el mensaje `switcher.unavailable` de forma accesible (`role="status"`), manteniendo el locale actual.

### Protection_Middleware (locale-aware)

`src/middleware.ts` se extiende para reconocer rutas protegidas en ambos locales y para construir redirects que conserven el locale:

```ts
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from './i18n';
import { localeFromPath, loginPathForLocale, homePathForLocale } from './i18n/routing';

const PROTECTED_BASES = ['/projects'];

/** ¿La ruta cae en el área protegida, en es (sin prefijo) o en en (/en/...)? */
function isProtected(pathname: string): boolean {
  const { locale, rest } = localeFromPath(pathname); // rest = path sin prefijo de locale
  return PROTECTED_BASES.some((p) => rest === p || rest.startsWith(`${p}/`));
}
```

En `onRequest`, cuando `isProtected(pathname)` y no hay sesión:

```ts
const { locale } = localeFromPath(pathname);
const redirectTo = encodeURIComponent(pathname + context.url.search);
return context.redirect(`${loginPathForLocale(locale)}?redirect=${redirectTo}`, 302);
```

- `loginPathForLocale('es') === '/login'`, `loginPathForLocale('en') === '/en/login'` (Req 9.1, 9.2, 9.5).
- `redirect` conserva el path completo con locale, de modo que tras autenticarse se vuelve a `/en/projects/...` (Req 9.5).
- Se conserva el guard `context.isPrerendered` y el salto en `/api/auth/*`: la protección y la resolución de sesión siguen sin tocar páginas públicas prerenderizadas (Req 9.7, 14.2).
- `redirect` ausente/vacío/fuera del área conocida ⇒ se redirige a `homePathForLocale(locale)` (Req 9.6). Este saneamiento del parámetro `redirect` se aplica en el handler de post-login (OAuth callback / `getRedirectTarget` de `OAuthButtons.astro`), validando que el destino empiece por `/projects` o `/en/projects` antes de usarlo.

### Capa de resolución de contenido localizado (`src/lib/content-i18n.ts`)

Lógica pura + acceso a colecciones, keyed por locale, que las páginas compartidas invocan:

```ts
import { getCollection } from 'astro:content';
import type { Locale } from '../i18n';

export interface ContentVariant<T> { data: T; locale: Locale; isFallback: boolean; }

/**
 * Entrega publicable de una colección para un locale:
 *  - filtra variantes del locale pedido,
 *  - excluye las que no están publicadas (reviewStatus !== 'published') en `en` (Req 11.3),
 *  - en `es`, todo lo válido es publicable.
 */
export function publishableVariants<T extends { lang: Locale; reviewStatus?: string }>(
  entries: readonly { data: T }[], locale: Locale,
): T[] { /* filtra por lang === locale y publicación */ }

/**
 * Resuelve una pieza por (translationKey/slug, locale) con fallback a es (Req 8.1, 8.7, 10.3):
 *  - variante del locale activo si existe y es publicable → { isFallback: false },
 *  - si no, variante es publicable → { isFallback: true },
 *  - si tampoco → null (la página responde 404, Req 8.8).
 */
export async function resolveLocalizedModule(
  slug: string, locale: Locale,
): Promise<ContentVariant<...> | null> { /* ... */ }
```

El `isFallback` lo usa la página compartida para mostrar el aviso visible del Req 10.4 / 4.6. Los enlaces entre piezas (módulo↔lab↔challenge↔solución) se resuelven hacia la variante del locale activo cuando existe, y a la de `es` en su defecto, sin deshabilitar enlaces (Req 8.5, 8.6, 10.5).

### Language_Preference (`src/lib/language-preference.ts` + perfil DynamoDB)

Lógica pura (testeable) separada del acceso a `localStorage`, imitando `src/lib/storage.ts`:

```ts
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, type Locale } from '../i18n';

const KEY = 'lumen:lang';

/** Valida que un valor almacenado pertenezca a Supported_Locales (Req 12.5). */
export function isSupportedLocale(v: unknown): v is Locale {
  return typeof v === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(v);
}

/** Lee la preferencia; nunca lanza (Req 12.6). Devuelve null si no hay o es inválida. */
export function readLanguagePreference(): Locale | null { /* getLocalStorage() + validación */ }

/** Guarda la preferencia; nunca lanza (Req 12.6). */
export function writeLanguagePreference(locale: Locale): { noPersist: boolean } { /* ... */ }
```

- **Guest**: una única clave `localStorage` cuyo valor es el código (`es`/`en`), con el patrón de operatividad set/remove de `storage.ts` (Req 12.2). Si `localStorage` falla, se sigue con el locale de la URL sin errores (Req 12.6).
- **Authenticated_User**: se persiste opcionalmente en el perfil del usuario en DynamoDB, de forma análoga a "recordar último método de acceso". Se añade un atributo `languagePreference` al registro de usuario del adaptador DynamoDB existente; se escribe al cambiar de idioma estando autenticado y se lee en el middleware para, en rutas sin prefijo explícito, aplicar el locale preferido sin alterar el path de los CloudFront_Links (Req 12.3, 12.4). La aplicación de la preferencia en `/` se hace preservando el path (no se reescribe `/projects`): si la preferencia es `en`, el cliente/servidor puede ofrecer el contenido en inglés equivalente sin cambiar las URLs ya publicadas en `es` (Req 12.4).
- Un valor almacenado fuera de `Supported_Locales` se ignora y el locale se resuelve por la URL (Req 12.5).

### SEO en `<head>` (BaseLayout)

`BaseLayout.astro` pasa a:

```astro
---
import { SUPPORTED_LOCALES, DEFAULT_LOCALE, type Locale } from '../i18n';
import { absoluteUrlForLocale } from '../i18n/routing';

const locale = (Astro.currentLocale ?? DEFAULT_LOCALE) as Locale;
const site = Astro.site ?? new URL('https://d3biq16yvr221f.cloudfront.net');
const path = Astro.url.pathname;
// alternates: solo los locales en que la página tiene variante (Req 13.5)
const alternates = SUPPORTED_LOCALES
  .filter((loc) => Astro.props.availableLocales?.includes(loc) ?? true)
  .map((loc) => ({ loc, href: absoluteUrlForLocale(site, path, loc) }));
---
<html lang={locale}>
  <head>
    ...
    {alternates.map((a) => (
      <link rel="alternate" hreflang={a.loc} href={a.href} />
    ))}
    <link rel="alternate" hreflang="x-default" href={absoluteUrlForLocale(site, path, DEFAULT_LOCALE)} />
  </head>
```

- `<html lang>` con el locale activo (Req 13.1).
- Un `<link hreflang>` por locale disponible, con URL absoluta a la variante equivalente, generadas según el esquema del Req 2 (es sin prefijo, en con `/en`) (Req 13.2, 13.4).
- Exactamente un `x-default` apuntando a la variante en Default_Locale (Req 13.3).
- Si una variante no existe para un locale, se omite su `hreflang` conservando el del locale activo y el `x-default` (Req 13.5). Se añade `Astro.site` a `astro.config.mjs` para construir URLs absolutas.

## Data Models

### Modelo de contenido multi-idioma

**Decisión de representación (baja fricción):** cada pieza de contenido declara su `lang` en el frontmatter y se empareja con su variante del otro idioma mediante un `translationKey` compartido (por defecto, el `slug`, que ya es estable). Organización de ficheros por **subdirectorio de idioma dentro de cada lección**, de modo que los glob loaders existentes solo cambian en el patrón:

```
projects/01-tetragon-runtime-security/
  lessons/
    01-introduction/
      index.md        # variante es (existente, intacta — Req 11.6)
      index.en.md     # variante en (nueva; lang: en, reviewStatus: draft|published)
    02-environment-setup/
      index.md
      index.en.md
    ...
```

Se elige el sufijo `*.en.md` (hermano del `index.md` español) frente a un subdirectorio `en/` porque:
- Mantiene el `index.md` español **sin tocar** (Req 11.6): no se mueve ni se renombra.
- El glob loader distingue variantes por sufijo sin reorganizar carpetas.
- `translationKey`/`slug` empareja es↔en de forma explícita.

**Cambios en los glob loaders (`src/content.config.ts`).** Los patrones actuales `*/lessons/**/*.{md,mdx}` ya capturan `index.en.md`; lo que cambia es el **esquema** (añadir `lang` y `reviewStatus`) y la **lógica de carga/derivación del locale**. El `lang` puede inferirse del nombre de fichero (`*.en.md` ⇒ `en`; `index.md`/`*.md` ⇒ `es`) para evitar duplicar la fuente de verdad, pero se declara también en frontmatter y se valida con zod (Req 7.1, 7.2). Opción recomendada: un pequeño loader envoltorio o un `transform`/refine que fije `lang` por defecto a `es` cuando el fichero no lleva sufijo, y lo exija `en` cuando sí lo lleva.

**Esquema zod (en `src/lib/schema.ts` / `content.config.ts`).** Se añade a cada colección de contenido (`modules`, `labs`, `challenges`, `solutions`) y a `projects`:

```ts
export const Locale = z.enum(['es', 'en']);                 // Req 7.1, 7.2
export const ReviewStatus = z.enum(['draft', 'published']); // Req 11.3, 11.4

// Campos añadidos a cada schema de contenido:
{
  lang: Locale.default('es'),               // locale de la variante (Req 7.1)
  translationKey: z.string().optional(),    // empareja es↔en; por defecto = slug
  reviewStatus: ReviewStatus.default('published'), // es siempre published; en nace draft
}
```

- `lang` fuera de `Supported_Locales` ⇒ zod rechaza la pieza en build (Req 7.2).
- Se conservan **todos** los campos y validaciones existentes por variante (slugs, enlaces entre colecciones, estructura pedagógica de 8 secciones, `order`, etc.) aplicados **por variante de locale** (Req 7.4). La validación cruzada de `src/lib/content.ts` (`validateTetragonStructure`, `validateSections`, `validateChallengeSolutions`, etc.) se ejecuta **por locale**: el conjunto de los 15 slugs esperados se valida independientemente para `es` y para `en`.
- Una pieza que no cumpla el esquema en un locale se excluye **solo de ese locale**, conservando sus variantes válidas en otros, y el build continúa (Req 7.5) emitiendo un mensaje que identifica pieza + locale (Req 7.6). `astro build` termina en exit 0 procesando todo lo válido (Req 7.7).

### Modelo de publicación de la variante inglesa (Req 11)

```mermaid
stateDiagram-v2
    [*] --> NoExiste
    NoExiste --> Draft: agente traduce (index.en.md, reviewStatus=draft)
    Draft --> Draft: falla zod / falta sección (se mantiene draft, se reporta)
    Draft --> Published: usuario aprueba (reviewStatus=published)
    Published --> EntregaEN: filtro publishableVariants la incluye
    Draft --> ExcluidaEN: filtro la excluye de la entrega en
```

- Cada uno de los 15 Tetragon_Modules tendrá su `index.en.md` (Req 11.1), conforme al modelo multi-idioma y superando las mismas validaciones zod (Req 11.2).
- `reviewStatus: 'draft'` ⇒ excluida de la entrega publicada en `en`; `getCollection` la carga pero `publishableVariants('en')` la filtra (Req 11.3). Al no ser publicable, una petición a su slug en `en` aplica fallback a `es` (Req 10.3).
- `reviewStatus: 'published'` (tras aprobación del usuario) ⇒ habilitada en `en` (Req 11.4).
- Si la variante inglesa falla zod o le falta una sección pedagógica, se mantiene no publicada y se indica el módulo afectado (Req 11.5), reutilizando `validateSections` de `src/lib/content.ts`.
- La variante española se conserva intacta (texto, orden/número de secciones, frontmatter) (Req 11.6).
- El enfoque "agente traduce + usuario revisa" queda registrado como decisión confirmada (Req 11.7); alternativas descartadas: traducción manual completa y traducción automática sin revisión.

### App.Locals (sin cambios estructurales)

`src/env.d.ts` mantiene `App.Locals { session, user }`. No es necesario exponer el locale en `locals` porque `Astro.currentLocale` ya está disponible en páginas y componentes; si se quisiera cachear la preferencia leída de DynamoDB para el Nav, se podría añadir `locals.preferredLocale?: Locale`, pero no es requisito.

## Correctness Properties

*Una propiedad es una característica o comportamiento que debe cumplirse en todas las ejecuciones válidas del sistema — esencialmente, un enunciado formal sobre lo que el sistema debe hacer. Las propiedades son el puente entre las especificaciones legibles por humanos y las garantías de corrección verificables por máquina.*

El modelo i18n de Lumen concentra su lógica en **funciones puras y deterministas** (resolución de locale, construcción de URL equivalente, resolución del diccionario con fallback, resolución de contenido localizado con fallback, reconocimiento de rutas protegidas, filtro de publicación y preferencia de idioma). Esas funciones son el objetivo natural del property-based testing. Lo declarativo (configuración `i18n`, `prerender`, dependencias) y lo integrado con servicios externos (content layer de Astro, Better Auth/DynamoDB, respuestas HTTP end-to-end) se validan con smoke/integration tests, no con PBT (ver Testing Strategy). Tras la reflexión de propiedades se consolidaron los criterios redundantes en el conjunto mínimo siguiente.

### Property 1: Pertenencia al conjunto de locales soportados

*Para todo* valor de tipo string, `isSupportedLocale(v)` devuelve `true` si y solo si `v` es exactamente `'es'` o `'en'`.

**Validates: Requirements 1.1, 7.2**

### Property 2: Resolución del locale desde la ruta

*Para toda* ruta (con o sin segmento inicial), `localeFromPath(path).locale` siempre pertenece a `{es, en}`; es igual al locale del prefijo cuando el primer segmento coincide (sin distinción de mayúsculas/minúsculas) con un locale soportado, y es `es` (Default_Locale) en cualquier otro caso (sin prefijo, raíz, o prefijo no soportado), conservando el resto del path en `rest`.

**Validates: Requirements 1.3, 1.4, 1.5, 3.1, 3.2, 3.3, 3.4**

### Property 3: Forma y round-trip de la URL por locale

*Para toda* ruta sin prefijo, `equivalentPath(path, 'es')` es igual a `path` (normalizado) y no introduce ningún prefijo de locale, mientras que `equivalentPath(path, 'en')` produce una ruta que comienza por `/en`; y para todo locale, aplicar `equivalentPath` al resultado volviendo al locale original reproduce la ruta original (preservación de los CloudFront_Links en `es`).

**Validates: Requirements 2.1, 2.2, 2.3, 4.3**

### Property 4: Completitud del UI_Dictionary

*Para toda* clave del UI_Dictionary y *para todo* locale de Supported_Locales, existe una entrada no vacía, de modo que el número de entradas por clave es igual al número de locales soportados.

**Validates: Requirements 6.2**

### Property 5: Resolución del diccionario con fallback

*Para toda* clave y locale, `t(locale, key)` devuelve la entrada del locale activo cuando existe y no está vacía; en su defecto devuelve la entrada no vacía del Default_Locale (`es`); y si la clave no tiene entrada no vacía en ningún locale, devuelve un marcador legible no vacío derivado de la clave, sin lanzar nunca una excepción.

**Validates: Requirements 3.5, 3.6, 5.3, 6.1, 6.5, 6.6, 10.1, 10.2**

### Property 6: Resolución de contenido localizado con fallback

*Para todo* conjunto de variantes de contenido y todo locale activo, `resolveLocalizedContent(slug, locale)` devuelve la variante publicable del locale activo con `isFallback = false` cuando existe; si no existe pero sí existe la variante publicable en `es`, devuelve esa con `isFallback = true`; y si no existe variante publicable en ningún locale, devuelve `null`.

**Validates: Requirements 4.4, 4.5, 8.1, 8.2, 8.3, 8.6, 8.7, 8.8, 10.3**

### Property 7: Preservación de enlaces bajo fallback

*Para todo* conjunto de enlaces de navegación entre piezas de contenido y todo locale activo, resolver cada enlace (hacia la variante del locale activo si existe, o hacia la de `es` por fallback) produce un conjunto de enlaces con la misma cardinalidad que el original, sin eliminar ni deshabilitar ninguno.

**Validates: Requirements 8.5, 10.5**

### Property 8: Reconocimiento de rutas protegidas locale-aware

*Para todo* locale de Supported_Locales y todo subpath, `isProtected` reconoce como protegida la ruta `<prefijo-locale>/projects` y cualquier ruta bajo ella (con prefijo `/en` para `en` y sin prefijo para `es`), y como no protegida cualquier ruta fuera del área `/projects`; además, el destino de login elegido conserva el locale (`/login` para `es`, `/en/login` para `en`) y el valor `redirect` codificado reproduce el path original con su locale al decodificarse.

**Validates: Requirements 9.1, 9.2, 9.4, 9.5**

### Property 9: Saneamiento del destino de redirección

*Para todo* valor de `redirect`, si no corresponde a una ruta del área de contenido conocida (`/projects` o `/en/projects`) o está ausente/vacío, `sanitizeRedirect(redirect, locale)` devuelve la página de inicio del locale correspondiente; y si corresponde a una ruta de contenido válida, la devuelve sin alterar.

**Validates: Requirements 9.6**

### Property 10: Filtro de publicación por locale y estado de revisión

*Para todo* conjunto de variantes (mezcla de locales `es`/`en` y de estados `draft`/`published`) y todo locale `L`, `publishableVariants(entries, L)` devuelve únicamente variantes cuyo `lang` es `L`, incluye en `en` solo las de `reviewStatus = 'published'` (excluyendo las `draft`), y nunca descarta ni altera variantes válidas de otros locales.

**Validates: Requirements 7.5, 11.3, 11.4, 11.5**

### Property 11: Round-trip y tolerancia de la preferencia de idioma

*Para todo* locale de Supported_Locales, cuando `localStorage` está disponible, escribir la Language_Preference y volver a leerla devuelve el mismo locale (round-trip) bajo una única clave cuyo valor es el código del locale; para todo valor almacenado que no pertenezca a Supported_Locales, la lectura devuelve `null`; y tanto la lectura como la escritura nunca lanzan excepción aunque `localStorage` falle.

**Validates: Requirements 12.1, 12.2, 12.5, 12.6**

### Property 12: Identidad del path al aplicar la preferencia

*Para toda* ruta sin prefijo de locale explícito y toda Language_Preference válida, el locale efectivo resuelto es el de la preferencia y el path devuelto es idéntico al de entrada (no se añade ni elimina prefijo), preservando los CloudFront_Links en Default_Locale.

**Validates: Requirements 12.4**

### Property 13: Enlaces alternates de SEO

*Para toda* ruta y todo conjunto de locales disponibles de la página, el `<html lang>` renderizado es igual al locale activo; el conjunto de enlaces `hreflang` emitidos coincide exactamente con los locales disponibles (omitiendo los ausentes, Req 13.5); hay exactamente un enlace `x-default` cuya URL absoluta es la de la variante en Default_Locale; y toda URL de `hreflang` se construye según el esquema del Requisito 2 (sin prefijo para `es`, con `/en` para `en`).

**Validates: Requirements 13.1, 13.2, 13.3, 13.4, 13.5**

### Property 14: Modelo de opciones del Language_Switcher

*Para todo* path y locale activo, el modelo de opciones del Language_Switcher contiene exactamente una opción por cada locale de Supported_Locales, con exactamente una marcada como activa (`aria-current = "true"`); y cada opción expone `hreflang` igual a su locale de destino, atributo `lang` igual a su locale de destino, un nombre accesible igual al nombre del idioma en su propio idioma de destino, y un `href` igual a `equivalentPath(path, opcion.locale)`.

**Validates: Requirements 4.2, 5.4, 5.5, 5.6**

## Error Handling

- **UI_String ausente (Req 6.5, 6.6, 10.1, 10.2):** `t()` degrada en cascada (locale activo → `es` → marcador `[[clave]]`), registra en consola la clave faltante en el último escalón y nunca lanza ni interrumpe el render del componente.
- **Contenido ausente en el locale activo (Req 8.7, 8.8, 10.3, 10.4, 10.6):** `resolveLocalizedContent` devuelve la variante `es` con `isFallback = true` (la página muestra el aviso visible y responde 2xx) o `null` cuando no hay variante en ningún locale (la página responde `404` con `new Response(null, { status: 404 })`, el patrón ya usado en las páginas SSR, sin provocar 5xx).
- **Prefijo de locale no soportado (Req 2.6, 3.3):** se trata como ruta en Default_Locale; si no resuelve a ninguna página, el router sirve la 404 en `es` sin error de servidor.
- **Variante inglesa inválida o no revisada (Req 7.5, 7.6, 11.3, 11.5):** el filtro de publicación la excluye del locale afectado; el build conserva las variantes válidas, continúa (exit 0) y el reporter emite un mensaje con pieza + locale. La validación reutiliza `validateSections`/`validateTetragonStructure` de `src/lib/content.ts` por locale.
- **`localStorage` no disponible (Req 12.6):** `language-preference.ts` imita el guard set/remove de `storage.ts`; devuelve `{ noPersist: true }` y la resolución cae al locale de la URL sin errores.
- **Fallo de sesión en ruta protegida (Req 9.1, 9.2, 14.5):** el middleware redirige al login localizado sin exponer contenido; se conserva el `try/catch` existente que mantiene el estado "invitado".
- **Interacción con el workaround de Vite (`noDiscovery`):** el nuevo módulo `src/i18n/` es TypeScript puro sin frontmatter `.astro`, por lo que no reintroduce el problema de pre-escaneo de backticks. Si algún diccionario necesitara importarse en el frontmatter de un `.astro` y `astro dev` tropezara, se añade el módulo al `vite.optimizeDeps.include` existente, sin desactivar el workaround. `astro build` no se ve afectado.

## Testing Strategy

Enfoque dual: **tests de ejemplo/integración** para casos concretos, configuración y servicios externos; **tests de propiedad** para las invariantes universales de las funciones puras. El property-based testing **sí aplica** a esta funcionalidad porque el núcleo de la lógica son funciones puras con un espacio de entrada amplio (paths, claves, datasets de variantes, valores de preferencia). No aplica a la configuración declarativa (`i18n`, `prerender`, dependencias) ni a los límites de integración (content layer de Astro, Better Auth/DynamoDB, respuestas HTTP end-to-end), que se cubren con smoke/integration tests.

### Librería de property-based testing

Se usa **fast-check** (estándar de facto en el ecosistema JS/TS, integra con Vitest, ya es el test runner del proyecto). No se implementa PBT a mano.

### Configuración de los tests de propiedad

- Mínimo **100 iteraciones** por propiedad (`fc.assert(fc.property(...), { numRuns: 100 })`).
- Cada test de propiedad referencia su propiedad de diseño con una etiqueta en comentario:
  `// Feature: internationalization, Property {n}: {texto de la propiedad}`.
- Cada propiedad de la sección Correctness Properties se implementa con **un único** test de propiedad.

### Generadores (resumen)

- **Paths**: segmentos arbitrarios, incluyendo prefijos `/es`, `/en`, `/EN`, prefijos inválidos (`/xx`), raíz `/`, query strings; para cubrir 1.3–1.5, 2.x, 9.x, 13.x.
- **Claves de diccionario**: muestreo de `keyof es` + claves inexistentes (para 5, 6.6).
- **Datasets de variantes**: listas de `{ lang, slug/translationKey, reviewStatus, válido? }` mezclando locales y estados (para 6, 7, 10).
- **Grafos de enlaces** entre piezas (para 7).
- **Valores de preferencia**: `es`/`en` + strings arbitrarios inválidos (para 11, 12).
- **localStorage simulado** que opcionalmente lanza en `setItem`/`getItem` (para 11, 12.6), replicando el patrón de `storage.test.ts`.

### Mapa propiedad → unidad bajo test

| Propiedad | Unidad | Fichero de test |
|-----------|--------|-----------------|
| 1 | `isSupportedLocale` | `src/i18n/routing.test.ts` |
| 2 | `localeFromPath` | `src/i18n/routing.test.ts` |
| 3 | `equivalentPath` | `src/i18n/routing.test.ts` |
| 4 | diccionarios `es`/`en` | `src/i18n/index.test.ts` |
| 5 | `t` | `src/i18n/index.test.ts` |
| 6 | `resolveLocalizedContent` | `src/lib/content-i18n.test.ts` |
| 7 | resolución de enlaces | `src/lib/content-i18n.test.ts` |
| 8, 9 | `isProtected` / `loginPathForLocale` / `sanitizeRedirect` | `src/middleware.i18n.test.ts` (unidad pura extraída) |
| 10 | `publishableVariants` | `src/lib/content-i18n.test.ts` |
| 11, 12 | `language-preference` | `src/lib/language-preference.test.ts` |
| 13 | `buildAlternates` / `absoluteUrlForLocale` | `src/i18n/routing.test.ts` |
| 14 | modelo de opciones del switcher | `src/components/language-switcher.model.test.ts` |

> Para que las propiedades 8–9 y 14 sean testeables en aislamiento, la lógica pura (reconocimiento de ruta protegida, elección de login path, saneamiento de redirect, y construcción del modelo de opciones) se **extrae a funciones puras** en `src/i18n/routing.ts`, de modo que el `.astro`/middleware las consuma. Esto evita acoplar los tests al render de Astro.

### Tests de ejemplo / integración / smoke

- **SMOKE (configuración):** aserciones sobre `astro.config.mjs` (i18n: locales/defaultLocale/prefixDefaultLocale/redirectToDefaultLocale; `output: 'server'`; adaptador node; `Astro.site`), `prerender` de las páginas públicas (`true`) y de contenido (`false`), ausencia de dependencias i18n externas en `package.json` (Req 1.6, 2.4, 2.5, 8.4, 14.1, 14.2, 14.3, 14.7).
- **INTEGRATION:** petición a `/xx/...` → 404 sin 5xx (Req 2.6); build de ejemplo que carga `index.md` + `index.en.md` y valida las 15 variantes (Req 7.3, 7.7, 11.1, 11.2); contenido con solo variante `es` servido en `/en` → 200 (Req 10.6); acceso protegido con sesión mock válida/ inválida en ambos locales (Req 9.3, 9.7, 14.4, 14.5); CloudFront_Link `es` responde igual sin redirect (Req 14.6); persistencia DynamoDB de `languagePreference` con el adaptador mock (Req 12.3).
- **EXAMPLE / render:** el `Nav` contiene el `LanguageSwitcher` visible (Req 4.1); render con `isFallback = true` muestra el aviso (Req 4.6, 10.4); interacción de teclado Enter/Espacio sobre el switcher (Req 5.2); opción no disponible marca `aria-disabled` + `role="status"` (Req 5.7); snapshot/diff de los 15 `index.md` sin cambios (Req 11.6); benchmark puntual de `t()` < 50 ms (Req 6.3).
- **Verificación manual de accesibilidad:** el contraste del foco ≥ 3:1 (Req 5.1) requiere inspección de estilos y validación con herramientas/lectores de pantalla; se documenta como verificación manual. La ausencia de cadenas literales embebidas (Req 6.4) se verifica con un lint/grep sobre los `.astro` afectados además de la revisión.

### Comandos

- Suite completa: `npx vitest --run`.
- Build de contenido en verde (no regresión): `npx astro build` (debe terminar en exit 0, Req 7.7, 14.x).
