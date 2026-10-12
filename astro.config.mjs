// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import aws from 'astro-sst';
import rehypeMermaid from 'rehype-mermaid';

// https://astro.build/config
export default defineConfig({
  // URL base del sitio en producción (CloudFront). Astro la usa para generar
  // URLs absolutas, imprescindibles para las etiquetas `hreflang` del SEO
  // multi-idioma (requieren rutas completas, no relativas).
  site: 'https://d3biq16yvr221f.cloudfront.net',

  // Enrutado i18n NATIVO de Astro 5 (sin dependencias externas):
  //   - locales: idiomas soportados → español e inglés.
  //   - defaultLocale 'es': el español es el idioma por defecto.
  //   - prefixDefaultLocale: false → el español se sirve SIN prefijo
  //     (`/ruta`), preservando intactas las URLs españolas ya publicadas en
  //     CloudFront; el inglés sí lleva prefijo (`/en/ruta`).
  //   - redirectToDefaultLocale: false → la raíz `/` no redirige, sigue
  //     sirviendo el contenido en español directamente.
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: {
      prefixDefaultLocale: false,
      redirectToDefaultLocale: false,
    },
  },

  // Modo SERVER (SSR): necesario para la autenticación real (Better Auth),
  // la protección de contenido server-side y las sesiones. Las páginas públicas
  // que no dependen de sesión se marcan con `export const prerender = true`
  // para seguir sirviéndose como HTML estático y ahorrar cómputo/coste.
  output: 'server',

  // Adaptador astro-sst: transforma el SSR de Astro al formato que SST
  // empaqueta en una Lambda detras de CloudFront (CDK por debajo). El modo dev
  // local sigue usando el servidor de Astro; este adaptador solo afecta al build
  // de produccion que despliega SST.
  adapter: aws(),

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

  // El escáner de dependencias de Vite (esbuild) analiza el frontmatter de los
  // .astro como JS y tropieza con los backticks dentro de comentarios en español
  // (p. ej. `role="tablist"`), lo que rompe `astro dev`. `astro build` usa el
  // compilador real de Astro y no se ve afectado. Desactivamos el descubrimiento
  // automático de dependencias (noDiscovery) y las predeclaramos para que el dev
  // server no haga ese pre-escaneo. No afecta a producción.
  vite: {
    optimizeDeps: {
      noDiscovery: true,
      include: ["better-auth", "better-auth/adapters", "@aws-sdk/client-dynamodb", "@aws-sdk/lib-dynamodb", "preact", "preact/hooks"],
    },
  },
});
