import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { mergeProgress } from './progress-merge';
import type { ModuleProgress, ProgressState, ModuleStatus } from './storage';

/**
 * Tests de propiedad (fast-check) de la fusión de progreso `mergeProgress`
 * (estrategia unión/OR no destructiva). Verifican que la fusión nunca pierde
 * avance, que el conjunto de módulos resultante es la unión y que es idempotente.
 */

const STATUS_RANK: Record<ModuleStatus, number> = {
  NO_INICIADO: 0,
  EN_PROGRESO: 1,
  COMPLETADO: 2,
};

const statusArb: fc.Arbitrary<ModuleStatus> = fc.constantFrom(
  'NO_INICIADO',
  'EN_PROGRESO',
  'COMPLETADO',
);

const moduleArb: fc.Arbitrary<ModuleProgress> = fc.record({
  lessonsCompleted: fc.array(fc.constantFrom('l1', 'l2', 'l3', 'l4'), { maxLength: 4 }),
  lessonsTotal: fc.integer({ min: 0, max: 8 }),
  challengeCompleted: fc.boolean(),
  status: statusArb,
});

const SLUGS = ['01-a', '02-b', '03-c', '04-d'];

const stateArb: fc.Arbitrary<ProgressState> = fc
  .record({
    modules: fc.dictionary(fc.constantFrom(...SLUGS), moduleArb, { maxKeys: 4 }),
    updatedAt: fc
      .integer({ min: Date.UTC(2020, 0, 1), max: Date.UTC(2030, 0, 1) })
      .map((ms) => new Date(ms).toISOString()),
  })
  .map((r) => ({ projectSlug: 'proj', modules: r.modules, updatedAt: r.updatedAt }));

describe('mergeProgress — unión no destructiva', () => {
  it('el conjunto de módulos resultante es la unión de ambos', () => {
    fc.assert(
      fc.property(stateArb, stateArb, (a, b) => {
        const merged = mergeProgress(a, b)!;
        const expected = new Set([...Object.keys(a.modules), ...Object.keys(b.modules)]);
        expect(new Set(Object.keys(merged.modules))).toEqual(expected);
      }),
      { numRuns: 100 },
    );
  });

  it('nunca degrada el estado: el status fusionado es el más avanzado de los dos', () => {
    fc.assert(
      fc.property(stateArb, stateArb, (a, b) => {
        const merged = mergeProgress(a, b)!;
        for (const slug of Object.keys(merged.modules)) {
          const ra = a.modules[slug] ? STATUS_RANK[a.modules[slug].status] : -1;
          const rb = b.modules[slug] ? STATUS_RANK[b.modules[slug].status] : -1;
          const expected = Math.max(ra, rb);
          expect(STATUS_RANK[merged.modules[slug].status]).toBe(expected);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('un módulo COMPLETADO en cualquiera de los dos lo es en el resultado', () => {
    fc.assert(
      fc.property(stateArb, stateArb, (a, b) => {
        const merged = mergeProgress(a, b)!;
        for (const slug of Object.keys(merged.modules)) {
          const done =
            a.modules[slug]?.status === 'COMPLETADO' ||
            b.modules[slug]?.status === 'COMPLETADO';
          if (done) expect(merged.modules[slug].status).toBe('COMPLETADO');
        }
      }),
      { numRuns: 100 },
    );
  });

  it('las lecciones completadas se unen sin perder ninguna', () => {
    fc.assert(
      fc.property(stateArb, stateArb, (a, b) => {
        const merged = mergeProgress(a, b)!;
        for (const slug of Object.keys(merged.modules)) {
          const union = new Set([
            ...(a.modules[slug]?.lessonsCompleted ?? []),
            ...(b.modules[slug]?.lessonsCompleted ?? []),
          ]);
          expect(new Set(merged.modules[slug].lessonsCompleted)).toEqual(union);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('idempotencia: merge(x, x) conserva el contenido de x', () => {
    fc.assert(
      fc.property(stateArb, (x) => {
        const merged = mergeProgress(x, x)!;
        expect(new Set(Object.keys(merged.modules))).toEqual(new Set(Object.keys(x.modules)));
        for (const slug of Object.keys(x.modules)) {
          expect(merged.modules[slug].status).toBe(x.modules[slug].status);
          expect(merged.modules[slug].challengeCompleted).toBe(x.modules[slug].challengeCompleted);
        }
      }),
      { numRuns: 100 },
    );
  });

  it('con un lado null devuelve el otro', () => {
    fc.assert(
      fc.property(stateArb, (x) => {
        expect(mergeProgress(null, x)).toEqual(x);
        expect(mergeProgress(x, null)).toEqual(x);
      }),
      { numRuns: 50 },
    );
    expect(mergeProgress(null, null)).toBeNull();
  });
});
