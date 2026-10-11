/**
 * [...all].ts — Punto de montaje de Better Auth en Astro.
 *
 * Expone todas las rutas de autenticación bajo `/api/auth/*`, incluida la de
 * callback de GitHub (`/api/auth/callback/github`). Debe ser SSR (no prerender).
 */
import type { APIRoute } from 'astro';
import { auth } from '../../../lib/auth/auth';

export const prerender = false;

export const ALL: APIRoute = ({ request }) => auth.handler(request);
