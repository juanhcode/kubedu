/// <reference types="vitest" />
import { defineConfig } from 'vitest/config';

// Configuración de Vitest para los tests de la lógica pura de `src/lib/`.
// La lógica del dominio (Progress_Tracker, Learning_Path, helpers de contenido)
// no depende del DOM ni de localStorage, por lo que se ejecuta en un entorno
// Node. La ejecución única (sin watch) se activa con `vitest --run` desde el
// script `test` de package.json.
export default defineConfig({
  test: {
    // Entorno Node: la lógica pura no requiere DOM.
    environment: 'node',
    // Solo se testea la lógica pura ubicada en `src/lib/`.
    include: ['src/lib/**/*.{test,spec}.{ts,tsx}', 'src/i18n/**/*.{test,spec}.{ts,tsx}', 'src/components/**/*.{test,spec}.{ts,tsx}'],
    // No se recorren artefactos de build ni dependencias.
    exclude: ['node_modules', 'dist', '.astro'],
    // Salida clara y determinista.
    globals: false,
  },
});
