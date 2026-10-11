/**
 * client.ts — Cliente de Better Auth para el navegador.
 *
 * Se usa desde las islas/scripts del cliente para iniciar sesión con un
 * proveedor social, cerrar sesión o leer la sesión actual. Al omitir `baseURL`,
 * usa el origen actual del sitio.
 */
import { createAuthClient } from 'better-auth/client';

export const authClient = createAuthClient();

export const { signIn, signOut, signUp, getSession } = authClient;
