/**
 * middleware.ts — Protección de contenido en el servidor.
 *
 * Esta es la protección REAL (server-side) del contenido privado: las páginas
 * de proyectos solo se sirven a usuarios con sesión válida. Si no hay sesión,
 * se redirige a `/login` conservando el destino para volver tras autenticarse.
 *
 * Rutas públicas: Home, auth (login/register/forgot), 404, los endpoints de
 * `/api/auth/*` y los assets estáticos. El área `/projects` queda protegida.
 */
import { defineMiddleware } from 'astro:middleware';
import { auth } from './lib/auth/auth';

/** Prefijos de ruta que requieren sesión iniciada. */
const PROTECTED_PREFIXES = ['/projects'];

/** ¿La ruta solicitada cae dentro del área protegida? */
function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  if (!isProtected(pathname)) {
    return next();
  }

  // Comprobar la sesión a partir de las cookies de la petición.
  const session = await auth.api.getSession({
    headers: context.request.headers,
  });

  if (!session) {
    // Sin sesión: redirigir a login y recordar a dónde quería ir el usuario.
    const redirectTo = encodeURIComponent(pathname + context.url.search);
    return context.redirect(`/login?redirect=${redirectTo}`, 302);
  }

  return next();
});
