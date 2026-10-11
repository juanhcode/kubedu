// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import node from '@astrojs/node';
import rehypeMermaid from 'rehype-mermaid';

// https://astro.build/config
export default defineConfig({
  // Modo SERVER (SSR): necesario para la autenticación real (Better Auth),
  // la protección de contenido server-side y las sesiones. Las páginas públicas
  // que no dependen de sesión se marcan con `export const prerender = true`
  // para seguir sirviéndose como HTML estático y ahorrar cómputo/coste.
  output: 'server',

  // Adaptador Node: Astro corre como handler Node, que SST empaqueta en una
  // Lambda detrás de CloudFront (CDK por debajo). `mode: 'standalone'` arranca
  // su propio servidor HTTP, lo que el runtime de Lambda envuelve.
  adapter: node({ mode: 'standalone' }),

  // Integraciones: MDX para embeber componentes en contenido; Preact para las
  // islas interactivas (barra de progreso, etc.).
  integrations: [mdx(), preact()],

  markdown: {
    // Resaltado Shiki en build (cero JS de resaltado en cliente).
    syntaxHighlight: 'shiki',
    shikiConfig: {
      theme: 'github-dark',
      wrap: false,
    },
    // Mermaid → SVG en build. En Astro 5 los plugins rehype se declaran
    // directamente (sin procesador unified custom como requería Astro 7).
    rehypePlugins: [[rehypeMermaid, { strategy: 'img-svg', dark: true }]],
  },
});
