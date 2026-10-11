# Implementation Plan: Internacionalización (i18n es/en) de Lumen

## Overview

Este plan convierte el diseño de internacionalización de **Lumen** —la plataforma educativa Astro 5 en modo servidor (`output: 'server'`, adaptador `@astrojs/node` standalone)— en tareas incrementales de código y contenido. El alcance es "Todo": se traduce el chrome de interfaz (navegación, layouts, plantillas de página, componentes de autenticación) y el contenido educativo (los 15 módulos del proyecto Tetragon). Los locales soportados son **español (`es`, por defecto, sin prefijo)** e **inglés (`en`, con prefijo `/en`)**, usando exclusivamente el enrutado i18n nativo de Astro 5.

El objetivo transversal e innegociable es **no romper lo que ya funciona** (Requisito 14): las URLs españolas publicadas en CloudFront permanecen idénticas y sin prefijo, las páginas públicas prerenderizadas siguen siéndolo, la protección server-side sigue operativa en ambos locales y `astro build` permanece en verde.

El lenguaje de implementación es **TypeScript** (Astro 5 SSR), tal como fija el diseño; no hay pseudocódigo. Las pruebas basadas en propiedades (PBT) usan **fast-check** (≥100 iteraciones) sobre la lógica pura (`src/i18n/*.ts`, `src/lib/*.ts`) y validan las **14 Correctness Properties** del diseño. Cada test de propiedad lleva la etiqueta en comentario `// Feature: internationalization, Property {n}: ...` y se mapea según la tabla propiedad→unidad del diseño.

El orden de fases construye de abajo hacia arriba, cada tarea sobre las anteriores, sin dejar código huérfano:
- **A** Configuración del I18n_Router.
- **B** Núcleo i18n puro (diccionarios, helper `t()`, utilidades de routing) con sus pruebas de propiedad.
- **C** Modelo de contenido multi-idioma (esquemas zod + glob loaders) y capa de resolución de contenido localizado.
- **D** Preferencia de idioma y middleware locale-aware.
- **E** Interfaz: Language_Switcher, cableado en Nav, sustitución de cadenas embebidas y SEO en `<head>`.
- **F** Enrutado para ambos locales sin duplicar markup (componentes compartidos + wrappers finos).
- **G** Traducción de los 15 módulos Tetragon a inglés (`reviewStatus: 'draft'`).
- **H** Validación end-to-end (`npx vitest --run` + `npx astro build`).

Convenciones (heredadas del plan de la plataforma):
- Las subtareas marcadas con `*` son opcionales (tests). No se implementan salvo petición explícita.
- Cada tarea referencia por número los requisitos (sub-criterios) que satisface.
- Cada test de propiedad referencia explícitamente la propiedad del diseño que valida.

---

## Tasks

### FASE A — Configuración del I18n_Router

- [x] 1. Configurar el enrutado i18n nativo y `site` en `astro.config.mjs`
  - Añadir el bloque `i18n: { locales: ['es', 'en'], defaultLocale: 'es', routing: { prefixDefaultLocale: false, redirectToDefaultLocale: false } }`
  - Añadir `site: 'https://d3biq16yvr221f.cloudfront.net'` para construir URLs absolutas de `hreflang`
  - Mantener **intactos** `output: 'server'`, el adaptador `node({ mode: 'standalone' })`, las integraciones `mdx()`+`preact()`, el markdown (Shiki + `rehype-mermaid`) y el workaround `vite.optimizeDeps.noDiscovery` con su `include`
  - _Requisitos: 1.6, 2.1, 2.2, 2.4, 14.1, 14.7_

  - [x]* 1.1 Escribir smoke test de la configuración i18n
    - Aserciones sobre `astro.config.mjs`: `i18n.locales = ['es','en']`, `defaultLocale='es'`, `prefixDefaultLocale=false`, `redirectToDefaultLocale=false`, `site` presente, `output:'server'`, adaptador node, y ausencia de dependencias i18n externas en `package.json`
    - _Requisitos: 1.6, 2.4, 14.1, 14.7_

---

### FASE B — Núcleo i18n puro (diccionarios + routing)

- [x] 2. Crear el UI_Dictionary tipado y el helper `t()`
  - [x] 2.1 Implementar `src/i18n/index.ts` (tipos base + resolución con fallback)
    - Definir `type Locale = 'es' | 'en'`, `SUPPORTED_LOCALES = ['es','en'] as const`, `DEFAULT_LOCALE: Locale = 'es'`, `type UIKey = keyof typeof es`
    - Implementar `t(locale, key)` con fallback en cascada: entrada no vacía del locale activo → entrada no vacía de `es` → marcador legible `[[key]]` + `console.error`, sin lanzar nunca
    - _Requisitos: 3.5, 3.6, 6.1, 6.3, 6.5, 6.6, 10.1, 10.2_

  - [x] 2.2 Implementar el diccionario español `src/i18n/es.ts`
    - Diccionario tipado `as const` que enumere TODAS las UI_String reales embebidas hoy: de `Nav.astro` (`nav.brand` "Lumen", `nav.home` "Home", `nav.projects` "Proyectos", `nav.signin` "Iniciar sesión", `nav.cta` "Empezar gratis", `nav.myProjects` "Mis proyectos", `nav.signout` "Cerrar sesión", `nav.themeToggle`), de `BaseLayout.astro` (skip-link, footer), de `ModuleLayout.astro` ("Módulo N de M", pestañas Teoría/Lab/Challenge, etc.), de las plantillas de página (home, 404, listado/página de proyecto, página de módulo) y de los componentes de auth (`AuthShell.astro`, `OAuthButtons.astro`)
    - Incluir claves del switcher y del fallback: `switcher.label`, `switcher.unavailable`, `content.fallbackNotice`
    - Enumerar las cadenas leyendo los componentes afectados para no omitir ninguna
    - _Requisitos: 6.1, 6.2, 6.4_

  - [x] 2.3 Implementar el diccionario inglés `src/i18n/en.ts`
    - `export const en: Record<UIKey, string>` con **todas** las claves de `es` traducidas a inglés (una entrada no vacía por clave), de modo que una clave ausente sea error de compilación
    - _Requisitos: 6.1, 6.2_

  - [x]* 2.4 Escribir prueba de propiedad de completitud del UI_Dictionary
    - **Property 4: Completitud del UI_Dictionary**
    - **Validates: Requirements 6.2**
    - Para toda clave de `es` y todo locale, existe entrada no vacía; nº de entradas por clave = nº de locales
    - Fichero: `src/i18n/index.test.ts`

  - [x]* 2.5 Escribir prueba de propiedad de resolución del diccionario con fallback
    - **Property 5: Resolución del diccionario con fallback**
    - **Validates: Requirements 3.5, 3.6, 5.3, 6.1, 6.5, 6.6, 10.1, 10.2**
    - Generar claves existentes + inexistentes y locales; verificar cascada activo→`es`→marcador no vacío, sin excepciones
    - Fichero: `src/i18n/index.test.ts`

- [x] 3. Implementar las utilidades puras de routing i18n (`src/i18n/routing.ts`)
  - [x] 3.1 Implementar validación y resolución de locale desde la ruta
    - `isSupportedLocale(v): v is Locale` (true sii `'es'` o `'en'`)
    - `localeFromPath(path): { locale, rest }` — detecta prefijo inicial sin distinción de mayúsculas/minúsculas; locale del prefijo si coincide, `es` en cualquier otro caso (raíz, sin prefijo, prefijo no soportado), conservando `rest` sin el prefijo
    - _Requisitos: 1.1, 1.3, 1.4, 1.5, 3.1, 3.2, 3.3, 3.4, 7.2_

  - [x]* 3.2 Escribir prueba de propiedad de pertenencia al conjunto de locales
    - **Property 1: Pertenencia al conjunto de locales soportados**
    - **Validates: Requirements 1.1, 7.2**
    - Fichero: `src/i18n/routing.test.ts`

  - [x]* 3.3 Escribir prueba de propiedad de resolución del locale desde la ruta
    - **Property 2: Resolución del locale desde la ruta**
    - **Validates: Requirements 1.3, 1.4, 1.5, 3.1, 3.2, 3.3, 3.4**
    - Generar paths con prefijos `/es`, `/en`, `/EN`, inválidos `/xx`, raíz `/`, y verificar `locale` ∈ {es,en} y `rest` preservado
    - Fichero: `src/i18n/routing.test.ts`

  - [x] 3.4 Implementar construcción de URLs equivalentes y por locale
    - `equivalentPath(path, locale)` — `es` sin prefijo (= path normalizado), `en` con prefijo `/en`; round-trip al volver al locale original reproduce el path
    - `loginPathForLocale(locale)` (`/login` / `/en/login`), `homePathForLocale(locale)` (`/` / `/en/`)
    - `absoluteUrlForLocale(site, path, locale)` — URL absoluta según el esquema del Requisito 2
    - `buildAlternates(site, path, availableLocales)` — lista de `{ loc, href }` solo para los locales disponibles
    - _Requisitos: 2.1, 2.2, 2.3, 4.3, 9.1, 9.2, 9.5, 9.6, 13.2, 13.3, 13.4, 13.5_

  - [x]* 3.5 Escribir prueba de propiedad de forma y round-trip de la URL por locale
    - **Property 3: Forma y round-trip de la URL por locale**
    - **Validates: Requirements 2.1, 2.2, 2.3, 4.3**
    - Fichero: `src/i18n/routing.test.ts`

  - [x]* 3.6 Escribir prueba de propiedad de los enlaces alternates de SEO
    - **Property 13: Enlaces alternates de SEO**
    - **Validates: Requirements 13.1, 13.2, 13.3, 13.4, 13.5**
    - Verificar que `buildAlternates` emite exactamente los locales disponibles y que `absoluteUrlForLocale` respeta el esquema del Requisito 2; existencia de un único `x-default`
    - Fichero: `src/i18n/routing.test.ts`

  - [x] 3.7 Implementar saneamiento de redirect y modelo de opciones del switcher
    - `sanitizeRedirect(redirect, locale)` — devuelve el destino si empieza por `/projects` o `/en/projects`; en otro caso (ausente/vacío/fuera del área) devuelve `homePathForLocale(locale)`
    - `languageSwitcherOptions(path, activeLocale)` — una opción por locale con `{ locale, href: equivalentPath(path, locale), name (idioma en su propio idioma), isActive, hreflang, lang }`
    - _Requisitos: 4.2, 5.4, 5.5, 5.6, 9.6_

  - [x]* 3.8 Escribir prueba de propiedad de saneamiento del destino de redirección
    - **Property 9: Saneamiento del destino de redirección**
    - **Validates: Requirements 9.6**
    - Fichero: `src/i18n/routing.test.ts`

  - [x]* 3.9 Escribir prueba de propiedad del modelo de opciones del Language_Switcher
    - **Property 14: Modelo de opciones del Language_Switcher**
    - **Validates: Requirements 4.2, 5.4, 5.5, 5.6**
    - Exactamente una opción por locale, exactamente una activa, `hreflang`/`lang`/`name`/`href` correctos
    - Fichero: `src/components/language-switcher.model.test.ts`

- [x] 4. Checkpoint — Núcleo i18n puro compila y sus tests pasan
  - Ejecutar `npx vitest --run`; asegurar que los diccionarios compilan (todas las claves presentes en ambos locales) y que las pruebas de propiedad 1–5, 9, 13, 14 pasan. Ensure all tests pass, ask the user if questions arise.

---

### FASE C — Modelo de contenido multi-idioma y resolución localizada

- [x] 5. Extender el modelo de contenido con `lang`, `translationKey` y `reviewStatus`
  - [x] 5.1 Añadir los campos de locale a los esquemas zod (`src/lib/schema.ts`)
    - Definir `Locale = z.enum(['es','en'])` y `ReviewStatus = z.enum(['draft','published'])`
    - Añadir a cada esquema de contenido (`projects`, `modules`, `labs`, `challenges`, `solutions`): `lang: Locale.default('es')`, `translationKey: z.string().optional()` (por defecto = slug), `reviewStatus: ReviewStatus.default('published')`
    - Conservar **todos** los campos y validaciones existentes sin eliminarlos
    - _Requisitos: 7.1, 7.2, 11.3, 11.4_

  - [x] 5.2 Ajustar los glob loaders para cargar variantes `*.en.md` e inferir `lang` (`src/content.config.ts`)
    - Confirmar que los patrones existentes capturan `index.en.md` (hermano del `index.md`); añadir derivación de `lang` por nombre de fichero (`*.en.md` ⇒ `en`; `*.md` sin sufijo ⇒ `es`) vía loader envoltorio o `transform`/refine
    - Aplicar la validación zod **por variante de locale**; una pieza que falle en un locale se excluye solo de ese locale y el build continúa, emitiendo un mensaje con pieza + locale
    - _Requisitos: 7.1, 7.3, 7.4, 7.5, 7.6, 7.7_

  - [x] 5.3 Ejecutar las validaciones cruzadas de `src/lib/content.ts` por locale
    - Adaptar `validateTetragonStructure`, `validateSections`, `validateChallengeSolutions` (y afines) para que se ejecuten de forma independiente por locale (los 15 slugs esperados se validan por separado en `es` y `en`)
    - _Requisitos: 7.4, 11.2, 11.5_

  - [x]* 5.4 Escribir prueba de propiedad del filtro de publicación por locale y estado de revisión
    - **Property 10: Filtro de publicación por locale y estado de revisión**
    - **Validates: Requirements 7.5, 11.3, 11.4, 11.5**
    - Nota: la unidad bajo test (`publishableVariants`) se implementa en la tarea 6.1; este test puede escribirse junto a ella
    - Fichero: `src/lib/content-i18n.test.ts`

- [x] 6. Implementar la capa de resolución de contenido localizado (`src/lib/content-i18n.ts`)
  - [x] 6.1 Implementar `publishableVariants` y la resolución con fallback
    - `publishableVariants(entries, locale)` — filtra por `lang === locale`; en `en` incluye solo `reviewStatus === 'published'` (excluye `draft`); en `es` todo lo válido es publicable; nunca descarta/altera variantes de otros locales
    - `resolveLocalizedContent/resolveLocalizedModule(slug, locale)` — variante publicable del locale activo (`isFallback: false`); si no, variante publicable `es` (`isFallback: true`); si tampoco, `null`
    - Resolver enlaces entre piezas (módulo↔lab↔challenge↔solución↔proyecto) hacia la variante del locale activo si existe, o a `es` por fallback, sin deshabilitar enlaces
    - _Requisitos: 4.4, 4.5, 8.1, 8.2, 8.3, 8.5, 8.6, 8.7, 8.8, 10.3, 10.5, 11.3_

  - [x]* 6.2 Escribir prueba de propiedad de resolución de contenido localizado con fallback
    - **Property 6: Resolución de contenido localizado con fallback**
    - **Validates: Requirements 4.4, 4.5, 8.1, 8.2, 8.3, 8.6, 8.7, 8.8, 10.3**
    - Fichero: `src/lib/content-i18n.test.ts`

  - [x]* 6.3 Escribir prueba de propiedad de preservación de enlaces bajo fallback
    - **Property 7: Preservación de enlaces bajo fallback**
    - **Validates: Requirements 8.5, 10.5**
    - Generar grafos de enlaces; verificar que la resolución preserva la cardinalidad sin eliminar/deshabilitar ninguno
    - Fichero: `src/lib/content-i18n.test.ts`

---

### FASE D — Preferencia de idioma y middleware locale-aware

- [x] 7. Implementar la preferencia de idioma (`src/lib/language-preference.ts`)
  - [x] 7.1 Implementar la lógica pura de preferencia + acceso a localStorage con fallback
    - Reutilizar `isSupportedLocale` de `src/i18n`
    - `readLanguagePreference()` — lee la clave única `lumen:lang`, valida contra Supported_Locales, devuelve `Locale | null`; nunca lanza
    - `writeLanguagePreference(locale)` — guarda el código del locale; devuelve `{ noPersist }`; nunca lanza, imitando el guard set/remove de `src/lib/storage.ts`
    - Un valor almacenado fuera de Supported_Locales se ignora (lectura devuelve `null`)
    - _Requisitos: 12.1, 12.2, 12.5, 12.6_

  - [x]* 7.2 Escribir prueba de propiedad de round-trip y tolerancia de la preferencia
    - **Property 11: Round-trip y tolerancia de la preferencia de idioma**
    - **Validates: Requirements 12.1, 12.2, 12.5, 12.6**
    - Mockear `localStorage` que opcionalmente lanza en `getItem`/`setItem`, replicando el patrón de `storage.test.ts`
    - Fichero: `src/lib/language-preference.test.ts`

  - [x]* 7.3 Escribir prueba de propiedad de identidad del path al aplicar la preferencia
    - **Property 12: Identidad del path al aplicar la preferencia**
    - **Validates: Requirements 12.4**
    - Para toda ruta sin prefijo explícito y preferencia válida, el locale efectivo es el de la preferencia y el path devuelto es idéntico (preserva CloudFront_Links)
    - Fichero: `src/lib/language-preference.test.ts`

  - [x] 7.4 Persistir opcionalmente `languagePreference` en el perfil DynamoDB
    - Añadir el atributo `languagePreference` al registro de usuario del adaptador DynamoDB existente, de forma análoga a "recordar último método de acceso"; escribir al cambiar de idioma estando autenticado
    - _Requisitos: 12.3_

- [x] 8. Hacer el Protection_Middleware locale-aware (`src/middleware.ts`)
  - [x] 8.1 Extraer y aplicar `isProtected` locale-aware y redirects localizados
    - Usar `localeFromPath` para reconocer como protegidas `/projects/**` y `/en/projects/**` (`PROTECTED_BASES = ['/projects']`)
    - Cuando esté protegido y sin sesión: `redirect` a `loginPathForLocale(locale)?redirect=<pathname+search percent-encoded>`, conservando el locale en el destino
    - Conservar el guard `context.isPrerendered` y el salto en `/api/auth/*`; resolver sesión y exponerla en `Astro.locals` solo en SSR
    - Aplicar `sanitizeRedirect` en el handler post-login (OAuth callback / `getRedirectTarget` de `OAuthButtons.astro`)
    - _Requisitos: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 14.4, 14.5_

  - [x]* 8.2 Escribir prueba de propiedad de reconocimiento de rutas protegidas locale-aware
    - **Property 8: Reconocimiento de rutas protegidas locale-aware**
    - **Validates: Requirements 9.1, 9.2, 9.4, 9.5**
    - Verificar `isProtected` por locale, elección de login path y round-trip del `redirect` codificado/decodificado
    - Fichero: `src/middleware.i18n.test.ts` (unidad pura extraída)

- [x] 9. Checkpoint — Modelo de contenido, resolución, preferencia y middleware validados
  - Ejecutar `npx vitest --run`; asegurar que las pruebas de propiedad 6, 7, 8, 9, 10, 11, 12 pasan y que la validación zod no se rompe. Ensure all tests pass, ask the user if questions arise.

---

### FASE E — Interfaz: switcher, cableado de `t()` y SEO

- [x] 10. Implementar el Language_Switcher y cablearlo en la navegación
  - [x] 10.1 Implementar `src/components/LanguageSwitcher.astro` accesible
    - Consumir `languageSwitcherOptions(currentPath, activeLocale)`; renderizar `<nav aria-label={t(active,'switcher.label')}>` con enlaces `<a hreflang lang aria-current data-locale>`
    - Accesibilidad: nombre accesible del control, nombre de cada opción en su propio idioma, `aria-current="true"` en el activo, foco visible `:focus-visible` con contraste ≥3:1, operable por teclado (Enter nativo en `<a>`)
    - `<script>` cliente ligero que guarda la `Language_Preference` (vía `writeLanguagePreference`) antes de navegar; opción no disponible → `aria-disabled="true"` + `role="status"` con `switcher.unavailable`
    - _Requisitos: 4.1, 4.2, 4.3, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 12.1_

  - [x] 10.2 Cablear el Language_Switcher dentro de `Nav.astro`
    - Insertar `LanguageSwitcher` en la navegación principal persistente, visible sin scroll en el viewport inicial, pasando el `currentPath` y el locale activo
    - _Requisitos: 4.1_

  - [x]* 10.3 Escribir test de render del switcher en el Nav
    - Verificar que el `Nav` contiene el `LanguageSwitcher` visible; interacción de teclado Enter/Espacio; opción no disponible marca `aria-disabled` + `role="status"`
    - _Requisitos: 4.1, 5.2, 5.7_

- [x] 11. Sustituir las cadenas de UI embebidas por lecturas del UI_Dictionary
  - [x] 11.1 Migrar `Nav.astro` y `BaseLayout.astro` a `t(locale, key)`
    - Resolver `const locale = (Astro.currentLocale ?? 'es') as Locale`; reemplazar marca, enlaces, acciones de sesión, toggle de tema, skip-link y footer por `t()`; no dejar ninguna cadena literal embebida
    - _Requisitos: 3.4, 3.5, 6.3, 6.4_

  - [x] 11.2 Migrar `ModuleLayout.astro` y las plantillas de página a `t(locale, key)`
    - Reemplazar "Módulo N de M", pestañas Teoría/Lab/Challenge y textos de home, 404, listado/página de proyecto y página de módulo por `t()`
    - _Requisitos: 3.4, 3.5, 6.3, 6.4_

  - [x] 11.3 Migrar los componentes de autenticación a `t(locale, key)`
    - Reemplazar las cadenas embebidas de `src/components/auth/AuthShell.astro` y `OAuthButtons.astro` por `t()`
    - _Requisitos: 3.4, 3.5, 6.3, 6.4_

  - [x]* 11.4 Verificar la ausencia de cadenas literales embebidas (lint/grep)
    - Grep sobre los `.astro` afectados para confirmar que no queda ninguna UI_String literal embebida
    - _Requisitos: 6.4_

- [x] 12. Implementar el SEO multi-idioma en `<head>` (`BaseLayout.astro`)
  - Fijar `<html lang={localeActivo}>`; emitir un `<link rel="alternate" hreflang>` por cada locale disponible (vía `buildAlternates`) con URL absoluta según el Requisito 2; emitir exactamente un `hreflang="x-default"` apuntando a la variante en Default_Locale
  - Recibir `availableLocales` como prop para omitir los `hreflang` de locales ausentes
  - _Requisitos: 13.1, 13.2, 13.3, 13.4, 13.5_

- [x] 13. Checkpoint — La interfaz localizada renderiza
  - Ejecutar `npx astro build` y `npx vitest --run`; asegurar que el sitio se genera, el switcher aparece y la cabecera SEO es correcta. Ensure all tests pass, ask the user if questions arise.

---

### FASE F — Enrutado para ambos locales sin duplicar markup

- [x] 14. Extraer los cuerpos de página compartidos a `src/pages/_shared/`
  - [x] 14.1 Extraer los cuerpos de las páginas públicas prerenderizadas a componentes compartidos
    - Mover el markup real de home, login, register, forgot-password y 404 a componentes en `src/pages/_shared/` que reciban `locale` como prop y usen `t()`; las páginas `es` existentes pasan a delegar en ellos conservando `prerender = true` y su ruta sin prefijo
    - _Requisitos: 2.5, 14.2_

  - [x] 14.2 Extraer los cuerpos de las páginas de contenido SSR a componentes compartidos
    - Mover el markup de `projects/index.astro`, `projects/[project]/index.astro` y `projects/[project]/[module].astro` a componentes de página compartidos en `src/pages/_shared/` (p. ej. `ModulePage.astro`) que reciban `{ params, locale }` y usen `resolveLocalizedContent`; las páginas `es` existentes delegan en ellos conservando `prerender = false`
    - Mostrar el aviso visible de fallback cuando `isFallback === true`
    - _Requisitos: 8.1, 8.4, 10.4, 4.6_

- [x] 15. Crear los wrappers de ruta en inglés `src/pages/en/`
  - [x] 15.1 Crear los wrappers finos de las páginas públicas en `src/pages/en/`
    - Páginas-wrapper mínimas (`prerender = true`) para `/en`, `/en/login`, `/en/register`, `/en/forgot-password` y la 404 inglesa, que importan los componentes compartidos y les pasan `locale="en"`
    - _Requisitos: 2.2, 2.5, 14.2_

  - [x] 15.2 Crear los wrappers finos de las páginas de contenido en `src/pages/en/projects/`
    - Wrappers SSR (`prerender = false`) para `/en/projects`, `/en/projects/[project]` y `/en/projects/[project]/[module]` que invocan los componentes compartidos con `locale="en"`; devolver 404 (`new Response(null,{status:404})`) cuando `resolveLocalizedContent` devuelve `null`
    - _Requisitos: 2.2, 8.1, 8.2, 8.4, 8.8, 10.6_

- [x] 16. Checkpoint — Ambos locales enrutan sin duplicar markup
  - Ejecutar `npx astro build`; asegurar que `/projects` (es) y `/en/projects` sirven el mismo markup compartido, que las públicas inglesas prerenderizan y que los CloudFront_Links `es` responden idénticos. Ensure all tests pass, ask the user if questions arise.

---

### FASE G — Traducción de los 15 módulos Tetragon a inglés

- [x] 17. Traducir los módulos 01–08 a inglés (`index.en.md`, `reviewStatus: 'draft'`)
  - Crear `index.en.md` como hermano del `index.md` en: `01-introduction`, `02-environment-setup`, `03-ebpf-intro`, `04-tetragon-install`, `05-first-events`, `06-process-execution`, `07-kubernetes-identity`, `08-tracingpolicy`
  - Frontmatter con `lang: en`, `reviewStatus: draft`, `translationKey` = slug; conservar las 8 secciones pedagógicas en orden y todos los campos requeridos para pasar zod; inglés técnico traducido por el agente
  - **No modificar** el `index.md` español existente
  - _Requisitos: 11.1, 11.2, 11.3, 11.6, 7.1, 7.4_

- [x] 18. Traducir los módulos 09–15 a inglés (`index.en.md`, `reviewStatus: 'draft'`)
  - Crear `index.en.md` como hermano del `index.md` en: `09-file-access`, `10-network-monitoring`, `11-runtime-scenarios`, `12-enforcement`, `13-observability`, `14-eks-lab`, `15-final-challenge`
  - Mismas reglas de frontmatter y secciones que la tarea 17; inglés técnico traducido por el agente; `index.md` español intacto
  - _Requisitos: 11.1, 11.2, 11.3, 11.6, 7.1, 7.4_

  - [x]* 18.1 Escribir test de no modificación de las variantes españolas
    - Snapshot/diff que confirme que los 15 `index.md` conservan texto, orden/número de secciones y frontmatter sin cambios
    - _Requisitos: 11.6_

---

### FASE H — Validación end-to-end

- [x] 19. Escribir los tests de integración y smoke restantes
  - [x]* 19.1 Escribir los tests de integración i18n
    - Petición a `/xx/...` → 404 sin 5xx (Req 2.6); build que carga `index.md` + `index.en.md` y valida las 15 variantes (Req 7.3, 7.7, 11.1, 11.2); contenido solo-`es` servido en `/en` → 200 con aviso (Req 10.6, 10.4); acceso protegido con sesión mock válida/inválida en ambos locales (Req 9.3, 9.7, 14.4, 14.5); CloudFront_Link `es` responde igual sin redirect (Req 14.6); persistencia DynamoDB de `languagePreference` con adaptador mock (Req 12.3)
    - _Requisitos: 2.6, 7.3, 7.7, 9.3, 9.7, 10.4, 10.6, 11.1, 11.2, 12.3, 14.4, 14.5, 14.6_

- [x] 20. Ejecutar la suite completa de tests (unit + PBT)
  - Ejecutar `npx vitest --run`; asegurar que todas las pruebas unitarias y las 14 pruebas de propiedad (Property 1–14, `numRuns ≥ 100`, cada una con su etiqueta `// Feature: internationalization, Property {n}: ...`) pasan sin fallos
  - _Requisitos: 1.1, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.2, 4.3, 4.4, 4.5, 5.3, 5.4, 5.5, 5.6, 6.1, 6.2, 6.5, 6.6, 7.2, 7.5, 8.1, 8.2, 8.3, 8.5, 8.6, 8.7, 8.8, 9.1, 9.2, 9.4, 9.5, 9.6, 10.1, 10.2, 10.3, 10.5, 11.3, 11.4, 11.5, 12.1, 12.2, 12.4, 12.5, 12.6, 13.1, 13.2, 13.3, 13.4, 13.5_

- [x] 21. Verificar el build de contenido en verde (no regresión)
  - Ejecutar `npx astro build`; confirmar exit 0 procesando todas las variantes válidas (`es` + `en`), que las páginas públicas (`index`, `login`, `register`, `forgot-password`, `404`) prerenderizan y las de contenido son SSR en ambos locales, y que ningún CloudFront_Link `es` cambia de path ni emite redirección
  - _Requisitos: 7.7, 14.1, 14.2, 14.3, 14.6_

---

## Notes

- Las subtareas marcadas con `*` son opcionales (tests: PBT, integración, smoke, example) y pueden omitirse para un MVP más rápido; las tareas de implementación nunca se marcan opcionales.
- Cada tarea referencia por número los requisitos (sub-criterios) que satisface, para trazabilidad.
- Las 14 pruebas de propiedad usan **fast-check** con `numRuns ≥ 100` y la etiqueta `// Feature: internationalization, Property {n}: ...`, mapeadas según la tabla propiedad→unidad del diseño.
- La corrección se concentra en funciones puras (`src/i18n/*`, `src/lib/content-i18n.ts`, `src/lib/language-preference.ts`, lógica extraída del middleware); la configuración declarativa y los límites de integración se cubren con smoke/integration tests, no con PBT.
- Verificación manual aparte (no son tareas de código): contraste del foco ≥3:1 (Req 5.1) y validación con lectores de pantalla.
- Fuera de alcance en esta fase: aprobar la publicación (`reviewStatus: 'published'`) de las variantes inglesas; nacen todas en `draft` y el usuario las revisa después (Req 11.3, 11.4).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "1.1", "2.1", "3.1"] },
    { "id": 1, "tasks": ["2.2", "3.2", "3.3", "3.4"] },
    { "id": 2, "tasks": ["2.3", "3.5", "3.6", "3.7", "5.1"] },
    { "id": 3, "tasks": ["2.4", "2.5", "3.8", "3.9", "5.2"] },
    { "id": 4, "tasks": ["5.3", "6.1", "7.1"] },
    { "id": 5, "tasks": ["5.4", "6.2", "6.3", "7.2", "7.3", "7.4", "8.1"] },
    { "id": 6, "tasks": ["8.2", "10.1", "11.1", "11.3"] },
    { "id": 7, "tasks": ["10.2", "11.2", "12"] },
    { "id": 8, "tasks": ["10.3", "11.4", "14.1", "14.2"] },
    { "id": 9, "tasks": ["15.1", "15.2"] },
    { "id": 10, "tasks": ["17", "18"] },
    { "id": 11, "tasks": ["18.1", "19.1"] }
  ]
}
```
