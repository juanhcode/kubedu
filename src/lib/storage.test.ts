import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  storageKey,
  readProgress,
  writeProgress,
  type ProgressState,
} from './storage';

/**
 * Tests de `lib/storage.ts`: acceso a `localStorage` para el Progress_Tracker
 * y su fallback (Requisitos 23.1, 23.6).
 *
 * El entorno de Vitest es Node, donde no existe `localStorage` de forma nativa.
 * Para probar la ruta "disponible" se instala un stub en `globalThis` respaldado
 * por un `Map`; para probar el fallback (Requisito 23.6) se elimina el stub o se
 * hace que sus operaciones lancen.
 */

const PROJECT = '01-tetragon-runtime-security';

function makeState(): ProgressState {
  return {
    projectSlug: PROJECT,
    modules: {
      '01-introduction': {
        lessonsCompleted: ['theory'],
        lessonsTotal: 1,
        challengeCompleted: true,
        status: 'COMPLETADO',
      },
      '02-environment-setup': {
        lessonsCompleted: [],
        lessonsTotal: 1,
        challengeCompleted: false,
        status: 'NO_INICIADO',
      },
    },
    updatedAt: '2025-01-01T00:00:00.000Z',
  };
}

/** Instala un `localStorage` funcional respaldado por un `Map`. */
function installWorkingStorage(): Map<string, string> {
  const store = new Map<string, string>();
  const stub: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
  };
  (globalThis as { localStorage?: Storage }).localStorage = stub;
  return store;
}

/** Instala un `localStorage` cuyas operaciones lanzan (modo privado, cuota…). */
function installThrowingStorage(): void {
  const throwing: Storage = {
    length: 0,
    clear: () => {},
    getItem: () => {
      throw new Error('SecurityError');
    },
    key: () => null,
    removeItem: () => {
      throw new Error('SecurityError');
    },
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  };
  (globalThis as { localStorage?: Storage }).localStorage = throwing;
}

function removeStorage(): void {
  delete (globalThis as { localStorage?: Storage }).localStorage;
}

afterEach(() => {
  removeStorage();
  vi.restoreAllMocks();
});

describe('storageKey', () => {
  it('usa el prefijo kll:progress: con el slug del proyecto', () => {
    expect(storageKey(PROJECT)).toBe('kll:progress:01-tetragon-runtime-security');
  });
});

describe('readProgress / writeProgress con localStorage disponible', () => {
  beforeEach(() => {
    installWorkingStorage();
  });

  it('devuelve state null y noPersist false cuando no hay nada guardado', () => {
    const result = readProgress(PROJECT);
    expect(result.state).toBeNull();
    expect(result.noPersist).toBe(false);
  });

  it('persiste bajo la clave kll:progress:<slug> y relee el mismo estado', () => {
    const state = makeState();
    const write = writeProgress(state);
    expect(write.noPersist).toBe(false);
    expect(write.state).toEqual(state);

    const read = readProgress(PROJECT);
    expect(read.noPersist).toBe(false);
    expect(read.state).toEqual(state);
  });

  it('degrada a state null (sin noPersist) ante JSON corrupto', () => {
    const store = installWorkingStorage();
    store.set(storageKey(PROJECT), '{ no-es-json');
    const read = readProgress(PROJECT);
    expect(read.state).toBeNull();
    expect(read.noPersist).toBe(false);
  });

  it('rechaza (null) estructuras con status de módulo inválido', () => {
    const store = installWorkingStorage();
    store.set(
      storageKey(PROJECT),
      JSON.stringify({
        projectSlug: PROJECT,
        modules: { '01-introduction': { lessonsCompleted: [], lessonsTotal: 1, challengeCompleted: false, status: 'RARO' } },
        updatedAt: '2025-01-01T00:00:00.000Z',
      }),
    );
    expect(readProgress(PROJECT).state).toBeNull();
  });
});

describe('fallback sin localStorage (Requisito 23.6)', () => {
  it('readProgress devuelve noPersist true cuando localStorage no existe', () => {
    removeStorage();
    const result = readProgress(PROJECT);
    expect(result.state).toBeNull();
    expect(result.noPersist).toBe(true);
  });

  it('writeProgress devuelve noPersist true y no lanza cuando no existe', () => {
    removeStorage();
    const state = makeState();
    expect(() => writeProgress(state)).not.toThrow();
    const result = writeProgress(state);
    expect(result.noPersist).toBe(true);
    expect(result.state).toEqual(state);
  });

  it('no propaga la excepción cuando las operaciones de localStorage lanzan', () => {
    installThrowingStorage();
    // La prueba de operatividad (setItem/removeItem) lanza → se trata como no disponible.
    expect(() => readProgress(PROJECT)).not.toThrow();
    expect(() => writeProgress(makeState())).not.toThrow();
    expect(readProgress(PROJECT).noPersist).toBe(true);
    expect(writeProgress(makeState()).noPersist).toBe(true);
  });
});
