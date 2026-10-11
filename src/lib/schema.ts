/**
 * Enums y tipos base del contenido educativo.
 *
 * Módulo reutilizable importado tanto por `src/content.config.ts` (para definir
 * los esquemas de las content collections) como por los helpers de `src/lib`.
 * Usa el `zod` que reexporta Astro con su content layer (`astro/zod`), de modo
 * que las validaciones son idénticas a las que aplica Astro en build.
 *
 * Requisitos: 5.2, 6.4, 7.1, 18.2, 18.3.
 */
import { z } from 'astro/zod';

/**
 * Nivel de dificultad de un Module / Project (Difficulty_Level).
 * Requisitos 5.2, 6.4: el rango de dificultad se expresa con los valores del
 * conjunto {BEGINNER, INTERMEDIATE, ADVANCED}.
 */
export const Difficulty = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
export type Difficulty = z.infer<typeof Difficulty>;

/** Valores de `Difficulty` en orden ascendente de exigencia. */
export const DIFFICULTY_ORDER = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;

/**
 * Categoría tecnológica de un concepto (TechnologyCategory).
 * Requisitos 18.2, 18.3: cada concepto se etiqueta con exactamente una de estas
 * categorías; a nivel de módulo, `technologyCategory` es la lista de categorías
 * de los conceptos que introduce.
 */
export const TechnologyCategory = z.enum([
  'Kubernetes',
  'Docker',
  'Tetragon',
  'eBPF',
  'AWS-EKS',
  'Helm',
  'Prometheus',
  'Grafana',
  'Loki',
]);
export type TechnologyCategory = z.infer<typeof TechnologyCategory>;

/**
 * Las ocho secciones de la Pedagogical_Structure, en orden (Requisito 7.1):
 * Contexto → Concepto → Hands-on → Observación → Ejercicio → Challenge →
 * Solución → Reflexión.
 *
 * El orden importa: los esquemas de contenido lo usan para validar que cada
 * módulo declare las ocho secciones en la secuencia definida (Requisito 7.1).
 */
export const PEDAGOGICAL_SECTIONS = [
  'Contexto',
  'Concepto',
  'Hands-on',
  'Observación',
  'Ejercicio',
  'Challenge',
  'Solución',
  'Reflexión',
] as const;

/**
 * Enum zod de la sección pedagógica. Se construye a partir de la tupla ordenada
 * `PEDAGOGICAL_SECTIONS` para que orden y valores permitidos sean una única
 * fuente de verdad.
 */
export const PedagogicalSection = z.enum(PEDAGOGICAL_SECTIONS);
export type PedagogicalSection = z.infer<typeof PedagogicalSection>;
/**
 * Comando de terminal reutilizable (Command).
 * Requisitos 9.2–9.4, 10.3: un comando lleva su texto, una explicación opcional
 * y el resultado esperado opcional para que la interfaz lo muestre con estilo de
 * terminal, botón de copiar y verificación.
 */
export const Command = z.object({
  command: z.string(),
  explanation: z.string().optional(),
  expectedResult: z.string().optional(),
});
export type Command = z.infer<typeof Command>;

/**
 * Enum zod con los nueve tipos de `Content_Block` (ContentBlockType).
 * Requisitos 8.1, 8.2, 28.1: fuente de verdad de los discriminantes `type`
 * admitidos; se exporta de forma independiente para referencia y validación.
 */
export const ContentBlockType = z.enum([
  'prose',
  'heading',
  'list',
  'command',
  'code',
  'callout',
  'diagram',
  'image',
  'techBadge',
]);
export type ContentBlockType = z.infer<typeof ContentBlockType>;

/**
 * Árbol de contenido tipado (Content_Block) como unión discriminada por `type`.
 *
 * Requisitos 8.1, 8.2, 8.4, 28.1: el material educativo es un dato estructurado
 * y validado en build, no Markdown libre. Cada variante corresponde a un
 * componente de interfaz dedicado del Content_Renderer, de modo que el layout y
 * la tipografía los controla la plataforma y no el autor del contenido.
 */
export const ContentBlock = z.discriminatedUnion('type', [
  // Párrafo/prosa de teoría.
  z.object({
    type: z.literal('prose'),
    text: z.string(),
  }),
  // Subtítulo dentro de una sección (niveles 2–4).
  z.object({
    type: z.literal('heading'),
    level: z.union([z.literal(2), z.literal(3), z.literal(4)]),
    text: z.string(),
  }),
  // Lista con o sin orden; al menos un elemento.
  z.object({
    type: z.literal('list'),
    ordered: z.boolean(),
    items: z.array(z.string()).nonempty(),
  }),
  // Comando de terminal (Reqs 9.2–9.4, 10.3).
  z.object({
    type: z.literal('command'),
    command: z.string(),
    explanation: z.string().optional(),
    expectedResult: z.string().optional(),
  }),
  // Bloque de código resaltado con Shiki en build (Req 9.1).
  z.object({
    type: z.literal('code'),
    lang: z.string(),
    code: z.string(),
    explanation: z.string().optional(),
  }),
  // Alerta/nota: info, aviso, peligro o tip.
  z.object({
    type: z.literal('callout'),
    variant: z.enum(['info', 'warning', 'danger', 'tip']),
    text: z.string(),
  }),
  // Diagrama Mermaid renderizado a SVG en build; `alt` obligatorio por accesibilidad.
  z.object({
    type: z.literal('diagram'),
    mermaid: z.string(),
    caption: z.string().optional(),
    alt: z.string(),
  }),
  // Imagen con texto alternativo obligatorio y pie opcional.
  z.object({
    type: z.literal('image'),
    src: z.string(),
    alt: z.string(),
    caption: z.string().optional(),
  }),
  // Etiqueta de categoría tecnológica con su `Tech_Icon`.
  z.object({
    type: z.literal('techBadge'),
    category: TechnologyCategory,
  }),
]);
export type ContentBlock = z.infer<typeof ContentBlock>;

/**
 * Paso de un laboratorio (LabStep).
 * Requisitos 10.1, 10.3, 28.2: una instrucción, su lista de comandos (que puede
 * estar vacía) y el resultado esperado opcional del paso.
 */
export const LabStep = z.object({
  instruction: z.string(),
  commands: z.array(Command),
  expectedResult: z.string().optional(),
});
export type LabStep = z.infer<typeof LabStep>;

/**
 * Locale soportado por la plataforma (Requisitos 7.1, 11.3, 11.4).
 * `'es'` es el idioma original; `'en'` es la traducción.
 */
export const Locale = z.enum(['es', 'en']);
export type Locale = z.infer<typeof Locale>;

/**
 * Estado de revisión de un contenido traducido (ReviewStatus).
 * Requisitos 11.3, 11.4: el contenido en español parte siempre como
 * `'published'`; el contenido en inglés nace como `'draft'` hasta que se revisa.
 */
export const ReviewStatus = z.enum(['draft', 'published']);
export type ReviewStatus = z.infer<typeof ReviewStatus>;

/**
 * Enunciado estructurado de un challenge (ChallengeBrief).
 * Requisito 28.3: objetivo, criterios de aceptación (al menos uno) y entregables.
 */
export const ChallengeBrief = z.object({
  objective: z.string(),
  acceptanceCriteria: z.array(z.string()).nonempty(),
  deliverables: z.array(z.string()),
});
export type ChallengeBrief = z.infer<typeof ChallengeBrief>;
