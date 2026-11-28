/**
 * Contribuciones: el formulario /contribute no guarda nada en Lumen. Construye
 * la URL de "nuevo issue" de GitHub con la plantilla `propuesta-contenido.yml`
 * ya rellenada, y el autor la envía con SU cuenta de GitHub. Así no hay tokens
 * en el servidor y la autoría queda registrada de forma nativa.
 *
 * GitHub rellena los campos de un issue form pasando `?<id-del-campo>=valor`;
 * los ids coinciden con los de `.github/ISSUE_TEMPLATE/propuesta-contenido.yml`.
 */
export const CONTRIBUTION_REPO = 'juanhcode/kubedu';
export const PROPOSAL_TEMPLATE = 'propuesta-contenido.yml';

/** Opciones del dropdown "tipo", con el texto EXACTO de la plantilla. */
export const PROPOSAL_TYPES = [
  'Módulo nuevo en un proyecto existente',
  'Proyecto nuevo',
  'Mejora de un módulo existente',
] as const;

export const PROPOSAL_DIFFICULTIES = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;

export interface Proposal {
  tipo?: string;
  tema?: string;
  objetivo?: string;
  dificultad?: string;
  lab?: string;
  challenge?: string;
  autor?: string;
}

const FIELDS: (keyof Proposal)[] = [
  'tipo',
  'tema',
  'objetivo',
  'dificultad',
  'lab',
  'challenge',
  'autor',
];

/** URL de github.com que abre el issue de propuesta con los campos rellenos. */
export function buildProposalUrl(p: Proposal, repo = CONTRIBUTION_REPO): string {
  const params = new URLSearchParams({ template: PROPOSAL_TEMPLATE });
  const tema = p.tema?.trim();
  if (tema) params.set('title', `[Propuesta] ${tema}`);
  for (const key of FIELDS) {
    const value = p[key]?.trim();
    if (value) params.set(key, value);
  }
  return `https://github.com/${repo}/issues/new?${params.toString()}`;
}
