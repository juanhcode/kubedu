/**
 * Modelo de contenido: las cinco content collections de la plataforma.
 *
 * Siguiendo el diseño (Data Models / Content_Model), el contenido educativo NO
 * se duplica en `src/content/`: cada `glob` loader apunta directamente a
 * `projects/**` (la estructura del Requisito 24 es la fuente de las colecciones).
 * Content Collections v2 permite ubicar el contenido fuera de `src/content`
 * mediante el `base` del loader.
 *
 * - `lessons/`    → colección `modules`
 * - `labs/`       → colección `labs`
 * - `challenges/` → colección `challenges`
 * - `solutions/`  → colección `solutions`
 * - `README.md` + metadatos del proyecto → colección `projects`
 *
 * La validación zod ocurre en build: un fichero que no cumpla el esquema hace
 * fallar o quedar excluido el build (Requisitos 1.2, 6.5, 8.4).
 *
 * ──────────────────────────────────────────────────────────────────────────
 * CARGA MULTI-IDIOMA (tarea 5.2, Requisito 7)
 * ──────────────────────────────────────────────────────────────────────────
 * Los loaders usan `i18nGlob` (envoltorio de `glob()` en `src/lib/i18n-loader`)
 * en lugar de `glob()` a secas. Los patrones son los MISMOS (ya capturan tanto
 * `index.md` como su hermano `index.en.md`), pero el envoltorio infiere el
 * `lang` del nombre de fichero —`*.en.md` ⇒ `en`; cualquier otro ⇒ `es`— y fija
 * el `translationKey` por defecto al slug base, de modo que las variantes
 * `es`↔`en` se apareen. El frontmatter explícito siempre prevalece sobre la
 * inferencia. Mientras no exista ningún `*.en.md`, el comportamiento es idéntico
 * al de `glob()` y el build se mantiene en verde (Requisitos 7.1, 7.3–7.7).
 *
 * Reutiliza los enums/tipos base definidos en `src/lib/schema.ts`
 * (`Difficulty`, `TechnologyCategory`, `PedagogicalSection`), tarea 3.1.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * FORMATO DE AUTORÍA DEL CONTENIDO ESTRUCTURADO (decisión, tarea 31.2)
 * ──────────────────────────────────────────────────────────────────────────
 * El contenido estructurado (`ContentBlock`, `LabStep`, `ChallengeBrief`) vive
 * en el frontmatter YAML de cada fichero Markdown de `projects/**`. Lo cargan
 * los mismos `glob` loaders que ya existen (sin tocar los patrones) y lo valida
 * zod en build. Es decir: el `body`/`steps`/`brief`/`blocks` NO es Markdown
 * libre en el cuerpo del fichero, sino datos tipados declarados en el
 * frontmatter y materializados por el Content_Renderer (Requisitos 8.1, 8.2,
 * 28.1–28.3).
 *
 * MIGRACIÓN (tarea 33): a día de hoy los 15 módulos de Tetragon y el resto del
 * contenido siguen siendo Markdown. Para mantener el build verde durante la
 * migración, los campos estructurados que se añaden aquí son OPCIONALES
 * (`.optional()`): el contenido Markdown actual sigue validando y
 * `npx astro build` permanece en exit 0. La tarea 33 poblará estos campos; una
 * tarea posterior PODRÁ hacerlos requeridos una vez migrado todo el contenido.
 *
 * Requisitos: 1.2, 3.1, 3.2, 4.1, 4.2, 6.3, 6.4, 7.1, 8.1, 8.2, 8.5, 10.1,
 * 10.3, 11.2, 11.5, 12.1, 12.2, 28.1, 28.2, 28.3.
 */
import { defineCollection, z } from 'astro:content';
import { i18nGlob } from './lib/i18n-loader';
import {
  ChallengeBrief,
  ContentBlock,
  Difficulty,
  LabStep,
  Locale,
  PedagogicalSection,
  ReviewStatus,
  TechnologyCategory,
} from './lib/schema';

/** Directorio raíz del contenido educativo (Requisito 24), hermano de `src/`. */
const PROJECTS_BASE = './projects';

/**
 * Lista no vacía de strings. Helper reutilizado por los campos que exigen
 * "al menos un" elemento (objetivos, categorías tecnológicas).
 */
const nonEmptyStringList = z.array(z.string()).nonempty();

/**
 * `projects` — metadatos del Project (Requisitos 3.1, 3.2, 4.1, 4.2).
 *
 * Alimentada por el `README.md`/metadatos de cada `projects/<slug>/`.
 * `moduleCount` es el número de módulos declarado (≥1); `difficultyRange`
 * expresa el rango de dificultad con los valores del enum `Difficulty`.
 */
const projects = defineCollection({
  loader: i18nGlob({ pattern: '*/README.md', base: PROJECTS_BASE }),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    // Al menos un objetivo educativo (Requisito 4.1).
    objectives: nonEmptyStringList,
    prerequisites: z.array(z.string()),
    // Número de módulos del proyecto, entero ≥ 1 (Requisitos 3.2, 4.3).
    moduleCount: z.number().int().min(1),
    // Rango de dificultad {from, to} dentro del enum Difficulty (Req 3.2, 6.4).
    difficultyRange: z.object({
      from: Difficulty,
      to: Difficulty,
    }),
    // Tecnología principal del proyecto, usada para su icono representativo en
    // listados y cabecera (Requisitos 3.1, 4.3, 27.4). Requerida: todo proyecto
    // debe declarar su tecnología dominante dentro del enum TechnologyCategory.
    primaryTechnology: TechnologyCategory,
    // Posición del proyecto en la lista (Requisito 3.1).
    order: z.number().int(),
    // Campos de internacionalización (Requisitos 7.1, 11.3, 11.4).
    lang: Locale.default('es'),
    translationKey: z.string().optional(),
    reviewStatus: ReviewStatus.default('published'),
  }),
});

/**
 * `modules` — equivale a Lesson (Requisitos 6.3, 6.4, 7.1, 8.1).
 *
 * Alimentada por `projects/<project>/lessons/**`. El cuerpo Markdown/MDX
 * materializa el formato de Lesson (Requisito 8.1); `sections` declara las
 * secciones de la Pedagogical_Structure (Requisito 7.1). `projectSlug` y
 * `challengeSlugs` enlazan con las colecciones `projects` y `challenges`.
 */
const modules = defineCollection({
  loader: i18nGlob({ pattern: '*/lessons/**/*.{md,mdx}', base: PROJECTS_BASE }),
  schema: z.object({
    slug: z.string(),
    // Orden del módulo dentro del proyecto (Requisitos 5.1, 6.1).
    order: z.number().int(),
    title: z.string(),
    difficulty: Difficulty,
    objective: z.string(),
    prerequisites: z.array(z.string()),
    // Lista de categorías de los conceptos que introduce; ≥1 (Req 18.2, 18.3).
    technologyCategory: z.array(TechnologyCategory).nonempty(),
    projectSlug: z.string(),
    challengeSlugs: z.array(z.string()),
    // Secciones pedagógicas declaradas por el módulo (Requisito 7.1).
    sections: z.array(PedagogicalSection),
    // Cuerpo estructurado del módulo (Requisitos 8.1, 8.2, 28.1–28.3): la
    // teoría como árbol de Content_Block, el laboratorio como lista de LabStep
    // y el enunciado del challenge como ChallengeBrief opcional. OPCIONAL
    // durante la migración (tarea 33): mientras el contenido siga en Markdown,
    // este campo puede faltar y el build se mantiene verde. Una tarea posterior
    // podrá exigirlo una vez migrado todo el contenido.
    body: z
      .object({
        theory: z.array(ContentBlock),
        lab: z.array(LabStep),
        challenge: ChallengeBrief.optional(),
      })
      .optional(),
    // Campos de internacionalización (Requisitos 7.1, 11.3, 11.4).
    lang: Locale.default('es'),
    translationKey: z.string().optional(),
    reviewStatus: ReviewStatus.default('published'),
  }),
});

/**
 * `labs` — Lab reproducible (Requisitos 10.1, 10.3).
 *
 * Alimentada por `projects/<project>/labs/**`. `moduleSlug` enlaza con el
 * módulo al que pertenece; `expectedResult` describe el resultado observable
 * esperado (Requisito 10.3).
 */
const labs = defineCollection({
  loader: i18nGlob({ pattern: '*/labs/**/*.{md,mdx}', base: PROJECTS_BASE }),
  schema: z.object({
    slug: z.string(),
    moduleSlug: z.string(),
    title: z.string(),
    commands: z.string(),
    expectedResult: z.string(),
    // Pasos estructurados del laboratorio (Requisitos 10.1, 10.3, 28.2): cada
    // LabStep lleva su instrucción, comandos y resultado esperado. OPCIONAL
    // durante la migración (tarea 33); convive con `commands`/`expectedResult`
    // (strings) para no romper el contenido Markdown actual y mantener el build
    // verde. Una tarea posterior podrá exigirlo y retirar los campos legados.
    steps: z.array(LabStep).optional(),
    // Campos de internacionalización (Requisitos 7.1, 11.3, 11.4).
    lang: Locale.default('es'),
    translationKey: z.string().optional(),
    reviewStatus: ReviewStatus.default('published'),
  }),
});

/**
 * `challenges` — Challenge (Requisitos 11.2, 11.5).
 *
 * Alimentada por `projects/<project>/challenges/**`. La solución se referencia
 * mediante `solutionSlug` (opcional), no se incrusta (Requisitos 11.2, 11.5).
 */
const challenges = defineCollection({
  loader: i18nGlob({ pattern: '*/challenges/**/*.{md,mdx}', base: PROJECTS_BASE }),
  schema: z.object({
    slug: z.string(),
    moduleSlug: z.string(),
    title: z.string(),
    statement: z.string(),
    // Opcional: un challenge referencia a lo sumo una solución (Req 11.2, 11.5).
    solutionSlug: z.string().optional(),
    // Enunciado estructurado del challenge (Requisito 28.3): objetivo, criterios
    // de aceptación y entregables como ChallengeBrief. OPCIONAL durante la
    // migración (tarea 33); convive con `statement` (string) para no romper el
    // contenido Markdown actual y mantener el build verde. Una tarea posterior
    // podrá exigirlo y retirar `statement`.
    brief: ChallengeBrief.optional(),
    // Campos de internacionalización (Requisitos 7.1, 11.3, 11.4).
    lang: Locale.default('es'),
    translationKey: z.string().optional(),
    reviewStatus: ReviewStatus.default('published'),
  }),
});

/**
 * `solutions` — Solution de un Challenge (Requisitos 12.1, 12.2).
 *
 * Alimentada por `projects/<project>/solutions/**`. `challengeSlug` enlaza con
 * el challenge; incluye el contenido de la solución, su explicación y los
 * errores comunes (Requisitos 12.1, 12.2).
 */
const solutions = defineCollection({
  loader: i18nGlob({ pattern: '*/solutions/**/*.{md,mdx}', base: PROJECTS_BASE }),
  schema: z.object({
    slug: z.string(),
    challengeSlug: z.string(),
    content: z.string(),
    explanation: z.string(),
    commonErrors: z.array(z.string()),
    // Contenido estructurado de la solución (Requisitos 8.1, 8.2, 28.1): árbol
    // de Content_Block. Se nombra `blocks` para no chocar con el campo string
    // `content` existente. OPCIONAL durante la migración (tarea 33); convive con
    // `content` (string) para no romper el contenido Markdown actual y mantener
    // el build verde. Una tarea posterior podrá exigirlo y retirar `content`.
    blocks: z.array(ContentBlock).optional(),
    // Campos de internacionalización (Requisitos 7.1, 11.3, 11.4).
    lang: Locale.default('es'),
    translationKey: z.string().optional(),
    reviewStatus: ReviewStatus.default('published'),
  }),
});

export const collections = { projects, modules, labs, challenges, solutions };
