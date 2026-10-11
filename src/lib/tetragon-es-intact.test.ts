import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PEDAGOGICAL_SECTIONS } from './schema';

/**
 * Test de no modificación de las variantes españolas (Task 18.1, Requisito 11.6).
 *
 * Tras añadir las variantes inglesas (`index.en.md`) de los 15 módulos Tetragon,
 * las variantes españolas (`index.md`) deben conservar su identidad y su
 * estructura pedagógica. No existe un snapshot git contra el que diferenciar
 * dentro del test, así que en su lugar se comprueban invariantes estructurales
 * robustas sobre cada `index.md` español:
 *
 *  - El fichero existe y tiene frontmatter YAML.
 *  - `lang` está ausente (los es usan el default de zod) o es exactamente "es";
 *    nunca ha de haberse volteado a "en".
 *  - `slug` coincide con el nombre del directorio de la lección.
 *  - `sections` tiene exactamente 8 entradas e iguala el orden canónico de
 *    PEDAGOGICAL_SECTIONS (la estructura pedagógica no cambió).
 *  - `reviewStatus` está ausente o es "published" (el contenido es permanece
 *    publicado; no debe haberse puesto a "draft").
 *
 * Además se verifica que hay exactamente 15 directorios de lección y que cada
 * uno contiene un `index.md`.
 *
 * El parseo del frontmatter es mínimo (no hay dependencia yaml/gray-matter en el
 * proyecto): se aísla el bloque entre los delimitadores `---` y se extraen por
 * regex únicamente los campos bajo test.
 */

// Raíz del repo: este fichero vive en src/lib/, subimos dos niveles.
const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LESSONS_DIR = join(
  REPO_ROOT,
  'projects',
  '01-tetragon-runtime-security',
  'lessons',
);

const EXPECTED_LESSON_COUNT = 15;

/** Devuelve, en orden alfabético, los nombres de los directorios de lección. */
function lessonDirNames(): string[] {
  return readdirSync(LESSONS_DIR)
    .filter((name) => {
      const full = join(LESSONS_DIR, name);
      return statSync(full).isDirectory();
    })
    .sort();
}

/** Aísla el bloque de frontmatter YAML (texto entre los dos `---` iniciales). */
function extractFrontmatter(raw: string): string | null {
  // El frontmatter debe abrir el fichero. Toleramos un BOM / espacios iniciales.
  const match = raw.replace(/^\uFEFF/, '').match(/^\s*---\r?\n([\s\S]*?)\r?\n---/);
  return match ? match[1] : null;
}

/**
 * Extrae un valor escalar de clave de nivel superior del frontmatter.
 * Devuelve `undefined` si la clave no aparece como escalar de nivel superior.
 * Quita comillas simples/dobles envolventes si las hay.
 */
function scalarField(frontmatter: string, key: string): string | undefined {
  // Clave al inicio de línea (sin indentación => nivel superior), seguida de `:`
  // y un valor en la misma línea.
  const re = new RegExp(`^${key}:[ \\t]*(.+?)[ \\t]*$`, 'm');
  const m = frontmatter.match(re);
  if (!m) return undefined;
  const value = m[1].trim();
  if (value === '') return undefined;
  return value.replace(/^["'](.*)["']$/, '$1');
}

/**
 * Extrae la lista de nivel superior `sections` del frontmatter como array de
 * strings, respetando el orden de aparición. Soporta la forma de bloque YAML:
 *
 *   sections:
 *     - "Contexto"
 *     - "Concepto"
 *
 * Se detiene en la siguiente clave de nivel superior (línea sin indentación).
 */
function listField(frontmatter: string, key: string): string[] | undefined {
  const lines = frontmatter.split(/\r?\n/);
  const startIdx = lines.findIndex((l) => new RegExp(`^${key}:[ \\t]*$`).test(l));
  if (startIdx === -1) return undefined;

  const items: string[] = [];
  for (let i = startIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '') continue;
    // Una línea sin indentación inicia una nueva clave de nivel superior: fin.
    if (!/^\s/.test(line)) break;
    const item = line.match(/^\s*-\s*(.+?)\s*$/);
    if (!item) {
      // Indentado pero no es un elemento de lista: estructura inesperada, cortar.
      break;
    }
    items.push(item[1].trim().replace(/^["'](.*)["']$/, '$1'));
  }
  return items;
}

describe('Variantes españolas de Tetragon intactas tras añadir en (Task 18.1, Req 11.6)', () => {
  it('existen exactamente 15 directorios de lección y cada uno tiene index.md', () => {
    const dirs = lessonDirNames();
    expect(dirs).toHaveLength(EXPECTED_LESSON_COUNT);
    for (const dir of dirs) {
      const indexPath = join(LESSONS_DIR, dir, 'index.md');
      expect(existsSync(indexPath), `falta ${dir}/index.md`).toBe(true);
    }
  });

  // Un bloque de aserciones por cada index.md español.
  for (const dir of lessonDirNames()) {
    describe(`lessons/${dir}/index.md`, () => {
      const indexPath = join(LESSONS_DIR, dir, 'index.md');

      it('tiene frontmatter YAML', () => {
        const raw = readFileSync(indexPath, 'utf8');
        const fm = extractFrontmatter(raw);
        expect(fm, `sin frontmatter en ${dir}/index.md`).not.toBeNull();
        expect((fm as string).trim().length).toBeGreaterThan(0);
      });

      it('lang está ausente o es exactamente "es" (no volteado a en)', () => {
        const fm = extractFrontmatter(readFileSync(indexPath, 'utf8')) as string;
        const lang = scalarField(fm, 'lang');
        // Ausente es válido (el es usa el default de zod). Si está presente,
        // debe ser "es"; "en" significaría que se volteó la variante española.
        if (lang !== undefined) {
          expect(lang, `${dir}/index.md tiene lang="${lang}"`).toBe('es');
        }
      });

      it('slug coincide con el nombre del directorio', () => {
        const fm = extractFrontmatter(readFileSync(indexPath, 'utf8')) as string;
        const slug = scalarField(fm, 'slug');
        expect(slug, `${dir}/index.md sin slug`).toBe(dir);
      });

      it('sections tiene 8 entradas e iguala el orden pedagógico canónico', () => {
        const fm = extractFrontmatter(readFileSync(indexPath, 'utf8')) as string;
        const sections = listField(fm, 'sections');
        expect(sections, `${dir}/index.md sin sections`).toBeDefined();
        expect(sections).toHaveLength(PEDAGOGICAL_SECTIONS.length);
        expect(sections).toHaveLength(8);
        // Orden y contenido exactos respecto a la fuente de verdad del esquema.
        expect(sections).toEqual([...PEDAGOGICAL_SECTIONS]);
      });

      it('reviewStatus está ausente o es "published" (no draft)', () => {
        const fm = extractFrontmatter(readFileSync(indexPath, 'utf8')) as string;
        const reviewStatus = scalarField(fm, 'reviewStatus');
        if (reviewStatus !== undefined) {
          expect(
            reviewStatus,
            `${dir}/index.md tiene reviewStatus="${reviewStatus}"`,
          ).toBe('published');
        }
      });
    });
  }
});
