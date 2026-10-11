// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import rehypeMermaid from 'rehype-mermaid';

// https://astro.build/config
export default defineConfig({
  // Static Site Generator: el sitio se compila a HTML/CSS/JS estático
  // desplegable en cualquier hosting estático, sin backend (Requisitos 1.1, 1.3).
  output: 'static',

  // Integraciones: MDX permite embeber componentes dentro de las lecciones
  // (Requisitos 8.2, 7.2); Preact habilita las islas interactivas de progreso.
  integrations: [mdx(), preact()],

  vite: {
    // El escaner de dependencias de Vite 8 (rolldown, experimental) falla al
    // parsear el frontmatter TypeScript de los modulos virtuales .astro
    // (template literals, backticks en comentarios, acceso a propiedades),
    // abortando el pre-bundling en `astro dev` aunque `astro build` funciona.
    // Desactivamos el autodescubrimiento y declaramos explicitamente las
    // unicas dependencias que necesitan pre-bundling (las islas Preact).
    optimizeDeps: {
      noDiscovery: true,
      include: ['preact', 'preact/hooks', 'preact/jsx-runtime'],
    },
  },

  markdown: {
    // Resaltado de sintaxis con Shiki en build (no runtime) para los bloques
    // de código, según el lenguaje declarado (Requisito 9.1).
    // `excludeLangs: ['mermaid']` deja los bloques mermaid sin resaltar para
    // que rehype-mermaid los convierta a SVG en build.
    syntaxHighlight: {
      type: 'shiki',
      excludeLangs: ['mermaid'],
    },
    shikiConfig: {
      theme: 'github-dark',
      wrap: false,
    },
    // Astro 7 usa Sätteri por defecto, que no ejecuta plugins remark/rehype.
    // Seleccionamos el procesador Unified para poder usar rehype-mermaid como
    // plugin rehype sobre Markdown y MDX. Mermaid se renderiza a SVG en build,
    // de modo que los diagramas se sirven sin JavaScript en el cliente
    // ('img-svg' produce un <img> con el SVG embebido).
    processor: unified({
      rehypePlugins: [[rehypeMermaid, { strategy: 'img-svg', dark: true }]],
    }),
  },
});
