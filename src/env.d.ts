/// <reference path="../.astro/types.d.ts" />

import type { auth } from './lib/auth/auth';

/**
 * Tipos globales de Astro para esta app.
 *
 * `App.Locals` expone la sesión resuelta por el middleware (server-side), de
 * modo que el Nav y las páginas puedan renderizar el estado de autenticación
 * sin JavaScript de cliente ni parpadeo.
 */
type Session = Awaited<ReturnType<typeof auth.api.getSession>>;

declare namespace App {
  interface Locals {
    /** Sesión completa de Better Auth, o `null` si no hay sesión. */
    session: Session;
    /** Atajo al usuario de la sesión, o `null` si es invitado. */
    user: NonNullable<Session>['user'] | null;
  }
}
