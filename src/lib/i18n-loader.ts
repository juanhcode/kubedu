/**
 * Loader envoltorio multi-idioma para las content collections (Requisito 7).
 *
 * El content layer de Astro 5 ya captura, con los patrones glob existentes
 * (`* /lessons/** /*.{md,mdx}`, etc.), tanto el `index.md` español como su
 * hermano `index.en.md`: ambos ficheros coinciden con `*.{md,mdx}`. Lo que
 * falta es DERIVAR el locale del nombre de fichero para que una variante
 * `*.en.md` que no declare `lang: en` en su frontmatter no herede por defecto
 * el `es` del esquema zod.
 *
 * Decisión de diseño (sección «Modelo de contenido multi-idioma»): el `lang`
 * se declara en el frontmatter como fuente de verdad, pero se infiere del
 * sufijo del fichero como RED DE SEGURIDAD y como valor por defecto cuando el
 * autor lo omite:
 *   - fichero cuyo basename termina en `.en.md` / `.en.mdx`  ⇒ `lang = 'en'`
 *   - cualquier otro fichero (`index.md`, `*.md`, `*.mdx`)   ⇒ `lang = 'es'`
 * El frontmatter explícito SIEMPRE gana sobre la inferencia (Requisito 7.1).
 *
 * `translationKey` empareja la variante `es` con la `en`: por defecto es el
 * slug base (sin el sufijo `.en`), de modo que `index.md` e `index.en.md` de la
 * misma lección comparten `translationKey` y la capa de resolución los puede
 * aparejar (Requisitos 7.1, 7.5).
 *
 * Implementación: se envuelve el `glob()` nativo. No se reescriben los patrones
 * (siguen capturando ambas variantes); se interceptan dos puntos del loader:
 *   1. `generateId` — genera ids limpios y DISTINTOS por variante de locale, de
 *      modo que `index.md` e `index.en.md` coexistan en el store sin colisión
 *      (si no, ambos resolverían a slugs casi iguales y el `.en` quedaría con un
 *      id derivado poco legible como `.../index-en`).
 *   2. `parseData` — antes de validar con zod, inyecta en los datos crudos el
 *      `lang` inferido del nombre de fichero y el `translationKey` por defecto
 *      (= slug base) cuando el frontmatter no los trae. Así la validación zod
 *      se aplica POR VARIANTE DE LOCALE con el `lang` correcto (Requisito 7.4),
 *      y una pieza que falle en un locale se excluye solo de ese locale sin
 *      detener el build (Requisitos 7.5, 7.6, 7.7).
 *
 * IMPORTANTE: mientras solo exista contenido español (sin ningún `*.en.md`),
 * el comportamiento es idéntico al de `glob()` a secas: todo se infiere como
 * `es` y el build permanece en verde (Requisito 14.1).
 *
 * Requisitos: 7.1, 7.3, 7.4, 7.5, 7.6, 7.7.
 */
import { glob } from 'astro/loaders';
import type { Loader, LoaderContext } from 'astro/loaders';
import type { Locale } from './schema';

/** Opciones aceptadas por `glob()`, reexpuestas para el envoltorio. */
type GlobOptions = Parameters<typeof glob>[0];

/**
 * Sufijo del nombre de fichero que marca una variante en inglés. Se detecta de
 * forma insensible a mayúsculas (`.EN.MD` también cuenta) para tolerar autoría
 * descuidada; cualquier otro fichero se considera español (Default_Locale).
 */
const EN_SUFFIX_RE = /\.en\.(md|mdx)$/i;

/**
 * Infere el locale de una ruta/basename de fichero:
 *   `*.en.md` / `*.en.mdx` ⇒ `'en'`; en cualquier otro caso ⇒ `'es'`.
 */
export function inferLocaleFromFile(file: string): Locale {
  return EN_SUFFIX_RE.test(file) ? 'en' : 'es';
}

/**
 * Dado el slug/id que generaría el glob por defecto para una variante, devuelve
 * el slug BASE compartido por ambas variantes de locale (quita el sufijo `.en`
 * o `-en` que el slugificador introduce). Sirve como `translationKey` por
 * defecto para aparejar `es` ↔ `en`.
 */
export function baseKeyFromId(id: string): string {
  // El slugificador de Astro transforma `index.en` en `index-en`; además,
  // nuestro `generateId` emite ids con sufijo `/en`. Normalizamos ambos casos.
  return id
    .replace(/\/en$/i, '') // id propio del envoltorio: `<base>/en` ⇒ `<base>`
    .replace(/[.-]en$/i, '') // slug nativo: `...index-en` / `...index.en`
    .replace(/\/index$/i, ''); // colapsa un eventual `/index` final
}

/**
 * Deriva el slug base (sin extensión, sin `index`, sin sufijo de locale) desde
 * la ruta relativa del fichero dentro del `base` del loader. Es el id del
 * variante español y la raíz del id de la inglesa.
 */
function baseSlugFromEntry(entry: string): string {
  // Quita la extensión final (`.md`/`.mdx`) y un eventual `.en` previo.
  const noExt = entry.replace(/\.(md|mdx)$/i, '').replace(/\.en$/i, '');
  // Colapsa el `/index` final (patrón de lección: `01-introduction/index`).
  return noExt.replace(/\/index$/i, '');
}

/**
 * `generateId` locale-aware: `es` conserva el slug base; `en` recibe el mismo
 * slug base con el sufijo `/en`, garantizando ids únicos por variante dentro de
 * la colección. El frontmatter `slug` explícito sigue teniendo prioridad, igual
 * que en el `glob()` nativo.
 */
function generateLocaleAwareId(opts: {
  entry: string;
  base: URL;
  data: Record<string, unknown>;
}): string {
  const isEn = inferLocaleFromFile(opts.entry) === 'en';
  // Fuente del id base: el `slug` explícito del frontmatter si lo hay (como el
  // `glob()` nativo), o el slug derivado de la ruta. En ambos casos la variante
  // inglesa recibe el sufijo `/en` para NO colisionar con la española: nuestros
  // módulos declaran `slug` explícito y las dos variantes comparten ese valor.
  const baseSlug =
    typeof opts.data.slug === 'string' && opts.data.slug
      ? opts.data.slug
      : baseSlugFromEntry(opts.entry);
  return isEn ? `${baseSlug}/en` : baseSlug;
}

/**
 * Envuelve `glob()` para inferir `lang` y `translationKey` por nombre de
 * fichero. Mantiene intacto el patrón y el `base`; solo añade la derivación de
 * locale descrita en la cabecera del módulo.
 */
export function i18nGlob(options: GlobOptions): Loader {
  // Mapa filePath -> locale inferido, poblado por `generateId` (que recibe el
  // `entry` relativo) y consultado por el `parseData` interceptado (que recibe
  // el `filePath` absoluto). Se usa el basename para evitar depender del
  // formato exacto de la ruta.
  const localeByBasename = new Map<string, Locale>();
  const keyByBasename = new Map<string, string>();

  const wrappedGenerateId: NonNullable<GlobOptions['generateId']> = (opts) => {
    const locale = inferLocaleFromFile(opts.entry);
    const baseSlug = baseSlugFromEntry(opts.entry);
    const basename = opts.entry.split('/').pop() ?? opts.entry;
    localeByBasename.set(basename, locale);
    keyByBasename.set(basename, baseSlug);
    return generateLocaleAwareId(opts as never);
  };

  const inner = glob({ ...options, generateId: wrappedGenerateId });

  return {
    name: 'i18n-glob-loader',
    schema: inner.schema,
    load: (context: LoaderContext) => {
      const originalParseData = context.parseData.bind(context);

      // Intercepta la validación para inyectar el locale inferido y el
      // translationKey por defecto ANTES de que corra el esquema zod.
      const parseData: LoaderContext['parseData'] = (props) => {
        const filePath = props.filePath ?? '';
        const basename = filePath.split('/').pop() ?? filePath;
        // Fuente primaria: inferencia directa del propio filePath; como red de
        // seguridad, el mapa poblado por generateId con el `entry` relativo.
        const inferred =
          (filePath ? inferLocaleFromFile(filePath) : undefined) ??
          localeByBasename.get(basename) ??
          'es';

        const data = { ...(props.data as Record<string, unknown>) };
        // El frontmatter explícito gana; solo rellenamos lo ausente.
        if (data.lang === undefined) {
          data.lang = inferred;
        }
        if (data.translationKey === undefined) {
          const baseKey = baseKeyFromId(props.id);
          data.translationKey = keyByBasename.get(basename) ?? baseKey;
        }

        return originalParseData({ ...props, data });
      };

      return inner.load({ ...context, parseData });
    },
  };
}
