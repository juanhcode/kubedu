/**
 * Integridad del contenido de `projects/**` (curaduría de contribuciones).
 *
 * El loader usa el `slug` del frontmatter como id de cada entrada, y el id es
 * GLOBAL a la colección: si dos proyectos declaran `challenge-01`, el segundo
 * pisa al primero y el build solo emite un warning. Este test convierte esos
 * casos en un fallo de CI, y además comprueba que las referencias entre
 * colecciones (moduleSlug, challengeSlug, solutionSlug, challengeSlugs,
 * projectSlug) apunten a entradas que existen.
 *
 * También valida la plantilla `templates/proyecto/` como si fuera un proyecto
 * más, para que copiarla nunca choque con el contenido existente.
 */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(__dirname, '..', '..');
const PROJECTS = join(ROOT, 'projects');
const TEMPLATE = join(ROOT, 'templates', 'proyecto');

type Kind = 'modules' | 'labs' | 'challenges' | 'solutions';
const DIRS: Record<Kind, string> = {
  modules: 'lessons',
  labs: 'labs',
  challenges: 'challenges',
  solutions: 'solutions',
};

interface Entry {
  kind: Kind;
  file: string;
  lang: 'es' | 'en';
  fm: string;
}

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.mdx?$/.test(name) ? [p] : [];
  });
}

function frontmatter(file: string): string {
  const m = readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/);
  return m ? m[1] : '';
}

/** Valor escalar de una clave de primer nivel (`key: "valor"`). */
function scalar(fm: string, key: string): string | undefined {
  const m = fm.match(new RegExp(`^${key}:\\s*"?([^"\\n]*)"?\\s*$`, 'm'));
  return m ? m[1].trim() : undefined;
}

/** Lista de strings de una clave de primer nivel (`key:` + `  - "x"`). */
function list(fm: string, key: string): string[] {
  const m = fm.match(new RegExp(`^${key}:[ \\t]*\\n((?:[ \\t]+-.*\\n?)*)`, 'm'));
  if (!m) return [];
  return [...m[1].matchAll(/-\s*"?([^"\n]+?)"?\s*$/gm)].map((x) => x[1]);
}

function entriesOf(projectDir: string): Entry[] {
  return (Object.keys(DIRS) as Kind[]).flatMap((kind) =>
    walk(join(projectDir, DIRS[kind])).map((file) => ({
      kind,
      file,
      lang: /\.en\.mdx?$/.test(file) ? ('en' as const) : ('es' as const),
      fm: frontmatter(file),
    })),
  );
}

const projectDirs = existsSync(PROJECTS)
  ? readdirSync(PROJECTS)
      .map((n) => join(PROJECTS, n))
      .filter((p) => statSync(p).isDirectory())
  : [];

function checkIntegrity(dirs: string[]): string[] {
  const problems: string[] = [];
  const entries = dirs.flatMap(entriesOf);
  const rel = (f: string) => relative(ROOT, f);

  // 1. Slugs únicos por colección y locale.
  const seen = new Map<string, string>();
  for (const e of entries) {
    const slug = scalar(e.fm, 'slug');
    if (!slug) {
      problems.push(`${rel(e.file)}: falta "slug"`);
      continue;
    }
    const key = `${e.kind}:${e.lang}:${slug}`;
    const prev = seen.get(key);
    if (prev) problems.push(`slug duplicado "${slug}" en ${e.kind}: ${prev} y ${rel(e.file)}`);
    else seen.set(key, rel(e.file));
  }

  // 2. Referencias entre colecciones.
  const slugs = (kind: Kind) =>
    new Set(entries.filter((e) => e.kind === kind).map((e) => scalar(e.fm, 'slug')));
  const modules = slugs('modules');
  const challenges = slugs('challenges');
  const solutions = slugs('solutions');
  const projects = new Set(dirs.map((d) => scalar(frontmatter(join(d, 'README.md')), 'slug')));

  const ref = (e: Entry, field: string, value: string | undefined, pool: Set<unknown>) => {
    if (value && !pool.has(value)) problems.push(`${rel(e.file)}: ${field} "${value}" no existe`);
  };
  for (const e of entries) {
    if (e.kind === 'modules') {
      ref(e, 'projectSlug', scalar(e.fm, 'projectSlug'), projects);
      for (const c of list(e.fm, 'challengeSlugs')) ref(e, 'challengeSlugs', c, challenges);
    }
    if (e.kind === 'labs' || e.kind === 'challenges') {
      ref(e, 'moduleSlug', scalar(e.fm, 'moduleSlug'), modules);
    }
    if (e.kind === 'challenges') ref(e, 'solutionSlug', scalar(e.fm, 'solutionSlug'), solutions);
    if (e.kind === 'solutions') ref(e, 'challengeSlug', scalar(e.fm, 'challengeSlug'), challenges);
  }

  // 3. El slug del proyecto coincide con su carpeta.
  for (const d of dirs) {
    const slug = scalar(frontmatter(join(d, 'README.md')), 'slug');
    const folder = d.split(/[\\/]/).pop();
    if (d !== TEMPLATE && slug !== folder) {
      problems.push(`${rel(d)}/README.md: slug "${slug}" no coincide con la carpeta "${folder}"`);
    }
  }
  return problems;
}

describe('integridad del contenido de projects/', () => {
  it('no hay slugs duplicados ni referencias rotas', () => {
    expect(checkIntegrity(projectDirs)).toEqual([]);
  });

  it('la plantilla de proyecto no choca con el contenido existente', () => {
    expect(checkIntegrity([...projectDirs, TEMPLATE])).toEqual([]);
  });
});
