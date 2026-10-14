/**
 * progress-sync.ts — sincronización cliente del progreso (localStorage ↔ cuenta).
 *
 * Modelo híbrido:
 *  - Invitado (sin sesión): el endpoint responde 401 y aquí no se hace nada;
 *    el progreso vive solo en localStorage (comportamiento previo intacto).
 *  - Autenticado: el servidor (DynamoDB) es la fuente de verdad. Al sincronizar
 *    se envía el estado local, el servidor lo fusiona (UNIÓN/OR) con el de la
 *    cuenta y devuelve el resultado, que se guarda también en localStorage como
 *    caché para que la UI sea instantánea y funcione offline.
 *
 * Todo es defensivo: cualquier fallo de red deja el progreso local intacto y no
 * lanza. Pensado para llamarse desde islas de cliente (Preact).
 */
import { readProgress, writeProgress, type ProgressState } from './storage';

/**
 * Sincroniza el progreso de un proyecto con la cuenta (si hay sesión).
 *
 * Envía el estado local al endpoint; si el usuario está autenticado, el servidor
 * fusiona y devuelve el estado combinado, que se persiste en localStorage y se
 * devuelve. Si no hay sesión (401) o falla la red, devuelve el estado local sin
 * cambios. Emite `kll:progress-changed` si el estado fusionado difiere, para que
 * la barra de progreso se actualice.
 *
 * @returns El `ProgressState` vigente tras sincronizar (fusionado o local).
 */
export async function syncProgress(
  projectSlug: string,
): Promise<ProgressState | null> {
  const { state: local } = readProgress(projectSlug);

  try {
    const res = await fetch(`/api/progress/${encodeURIComponent(projectSlug)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ state: local }),
    });

    // 401 (invitado) o cualquier no-2xx: nos quedamos con el local.
    if (!res.ok) return local;

    const data = (await res.json()) as { state?: ProgressState | null };
    const merged = data?.state ?? null;
    if (!merged) return local;

    // Persiste el estado fusionado como caché local y notifica a la barra.
    writeProgress(merged);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kll:progress-changed'));
    }
    return merged;
  } catch {
    // Sin red / error: el progreso local sigue siendo válido.
    return local;
  }
}
