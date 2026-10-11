/**
 * middleware.ts — Sesión y protección de contenido en el servidor (locale-aware).
 *
 * Resuelve la sesión de Better Auth a partir de las cookies, la publica en
 * `context.locals` (para que el Nav y las páginas SSR la lean sin volver a
 * consultarla) y aplica la protección REAL (server-side) del contenido privado:
 * las páginas de proyectos solo se sirven a usuarios con sesión válida. Si no
 * hay sesión, se redirige a la página de login **del locale activo** conservando
 * el destino (incluido su prefijo `/en` cuando corresponda).
 *
 * El reconocimiento del área protegida es locale-aware: tanto `/projects/**`
 * (es, sin prefijo) como `/en/projects/**` (en) se consideran protegidas. Para
 * ello se desprefija la ruta con `localeFromPath` y se compara el `rest` contra
 * las bases protegidas; así una sola lista de bases cubre ambos locales (Req
 * 9.1, 9.2, 9.4, 9.5).
 *
 * Páginas estáticas (prerender): NO se resuelve sesión en el servidor —no
 * tendría sentido, se sirven como HTML fijo y además `Astro.request.headers`
 * no está disponible ahí. En esas páginas el Nav parte del estado "invitado" y
 * un script de cliente lo corrige si detecta sesión. Así nunca se muestra
 * "Cerrar sesión" a un invitado.
 */
import { defineMiddleware } from 'astro:middleware';
import { auth } from './lib/auth/auth';
import { localeFromPath, loginPathForLocale } from './i18n/routing';

/**
 * Bases del área protegida, expresadas **sin prefijo de locale**. Como la
 * comprobación se hace sobre el `rest` desprefijado de `localeFromPath`, esta
 * única lista cubre ambos locales: `/projects` (es) y `/en/projects` (en).
 */
const PROTECTED_BASES = ['/projects'];

/**
 * ¿La ruta solicitada cae dentro del área protegida, en es (sin prefijo) o en
 * en (`/en/...`)? Se desprefija la ruta con `localeFromPath` y se compara el
 * `rest` contra las bases protegidas (coincidencia exacta o subruta).
 */
function isProtected(pathname: string): boolean {
  const { rest } = localeFromPath(pathname);
  return PROTECTED_BASES.some(
    (p) => rest === p || rest.startsWith(`${p}/`),
  );
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // Valores por defecto: invitado. Las páginas estáticas se quedan así.
  context.locals.session = null;
  context.locals.user = null;

  // Solo resolvemos sesión en rutas SSR (no prerender) y que no sean los
  // propios endpoints de auth. En prerender, `Astro.request.headers` no existe.
  const isAuthEndpoint = pathname.startsWith('/api/auth/');
  if (!context.isPrerendered && !isAuthEndpoint) {
    try {
      const session = await auth.api.getSession({
        headers: context.request.headers,
      });
      context.locals.session = session;
      context.locals.user = session?.user ?? null;
    } catch {
      // Se mantiene el estado invitado.
    }
  }

  if (isProtected(pathname) && !context.locals.session) {
    // Sin sesión en área protegida: redirigir al login del locale activo y
    // recordar el destino (con su prefijo de locale) para volver tras entrar.
    const { locale } = localeFromPath(pathname);
    const redirectTo = encodeURIComponent(pathname + context.url.search);
    return context.redirect(
      `${loginPathForLocale(locale)}?redirect=${redirectTo}`,
      302,
    );
  }

  return next();
});
