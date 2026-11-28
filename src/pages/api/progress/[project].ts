/**
 * api/progress/[project].ts — sincronización de progreso por usuario (SSR).
 *
 * Endpoint protegido por sesión. Es la fuente de verdad server-side del
 * progreso (DynamoDB) para usuarios autenticados, con estrategia de fusión
 * UNIÓN (OR) no destructiva:
 *
 *   - GET  /api/progress/<project>  → devuelve el ProgressState del usuario
 *     para ese proyecto (o null si no hay nada).
 *   - POST /api/progress/<project>  → recibe el ProgressState local del cliente,
 *     lo fusiona (OR) con el de la cuenta, lo persiste y devuelve el fusionado.
 *
 * Sin sesión responde 401: el cliente invitado simplemente sigue con su
 * localStorage. Nunca expone datos de otros usuarios (la clave liga userId).
 */
import type { APIRoute } from 'astro';
import { auth } from '../../../lib/auth/auth';
import { mergeProgress } from '../../../lib/progress-merge';
import { readUserProgress, writeUserProgress } from '../../../lib/progress-server';
import type { ProgressState } from '../../../lib/storage';

export const prerender = false;

const json = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });

/** Resuelve el userId de la sesión actual, o null si no hay sesión. */
async function userIdFrom(request: Request): Promise<string | null> {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}

export const GET: APIRoute = async ({ params, request }) => {
  const userId = await userIdFrom(request);
  if (!userId) return json({ error: 'unauthorized' }, 401);

  const projectSlug = params.project ?? '';
  if (!projectSlug) return json({ error: 'bad_request' }, 400);

  const state = await readUserProgress(userId, projectSlug);
  return json({ state });
};

export const POST: APIRoute = async ({ params, request }) => {
  const userId = await userIdFrom(request);
  if (!userId) return json({ error: 'unauthorized' }, 401);

  const projectSlug = params.project ?? '';
  if (!projectSlug) return json({ error: 'bad_request' }, 400);

  // Progreso local enviado por el cliente (puede venir vacío/invalido).
  let local: ProgressState | null = null;
  try {
    const body = (await request.json()) as { state?: ProgressState };
    local = body?.state ?? null;
  } catch {
    local = null;
  }

  // Fusión UNIÓN con lo que ya hay en la cuenta (no destructiva).
  const account = await readUserProgress(userId, projectSlug);
  const merged = mergeProgress(local, account) ?? {
    projectSlug,
    modules: {},
    updatedAt: new Date().toISOString(),
  };
  merged.projectSlug = projectSlug;

  await writeUserProgress(userId, projectSlug, merged);
  return json({ state: merged });
};
