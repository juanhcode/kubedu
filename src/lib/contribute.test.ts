import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildProposalUrl,
  PROPOSAL_TYPES,
  PROPOSAL_DIFFICULTIES,
  PROPOSAL_TEMPLATE,
} from './contribute';

const template = readFileSync(
  join(__dirname, '..', '..', '.github', 'ISSUE_TEMPLATE', PROPOSAL_TEMPLATE),
  'utf8',
);

describe('buildProposalUrl', () => {
  it('apunta a la plantilla y rellena título y campos', () => {
    const url = new URL(
      buildProposalUrl({ tema: ' Cilium ', objetivo: 'Bloquear tráfico', dificultad: 'BEGINNER' }),
    );
    expect(url.origin + url.pathname).toBe('https://github.com/juanhcode/kubedu/issues/new');
    expect(url.searchParams.get('template')).toBe(PROPOSAL_TEMPLATE);
    expect(url.searchParams.get('title')).toBe('[Propuesta] Cilium');
    expect(url.searchParams.get('objetivo')).toBe('Bloquear tráfico');
  });

  it('omite los campos vacíos', () => {
    const url = new URL(buildProposalUrl({ tema: '', lab: '   ' }));
    expect([...url.searchParams.keys()]).toEqual(['template']);
  });
});

describe('sincronía con .github/ISSUE_TEMPLATE/propuesta-contenido.yml', () => {
  it('los ids de campo existen en la plantilla', () => {
    for (const id of ['tipo', 'tema', 'objetivo', 'dificultad', 'lab', 'challenge', 'autor']) {
      expect(template).toMatch(new RegExp(`id: ${id}\\b`));
    }
  });

  it('las opciones de los dropdowns coinciden con la plantilla', () => {
    for (const option of [...PROPOSAL_TYPES, ...PROPOSAL_DIFFICULTIES]) {
      expect(template).toContain(`- ${option}`);
    }
  });
});
