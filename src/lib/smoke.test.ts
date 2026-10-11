import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

// Test de humo: verifica que el runner de tests (Vitest) y la librería de
// pruebas basadas en propiedades (fast-check) están correctamente configurados
// y ejecutan tests sobre la lógica pura de `src/lib/`. No valida lógica de
// dominio; solo confirma que la infraestructura de tests funciona.
describe('smoke test', () => {
  it('ejecuta un aserto trivial con Vitest', () => {
    expect(1 + 1).toBe(2);
  });

  it('ejecuta una propiedad trivial con fast-check', () => {
    fc.assert(
      fc.property(fc.integer(), fc.integer(), (a, b) => {
        return a + b === b + a;
      }),
    );
  });
});
