/**
 * language-preference-server.ts — Persistencia OPCIONAL de la preferencia de
 * idioma (Language_Preference) en el perfil de usuario de DynamoDB.
 *
 * Complementa a `src/lib/language-preference.ts` (que persiste la preferencia
 * del Guest en `localStorage`): cuando el usuario está AUTENTICADO y cambia de
 * idioma, además de guardarla en el cliente, se refleja de forma opcional en su
 * perfil servidor, análogamente al patrón "recordar el último método de acceso".
 *
 * Better Auth conoce el campo `languagePreference` porque está declarado en
 * `user.additionalFields` de `auth.ts` (Requisito 12.3). Aquí lo actualizamos
 * directamente sobre el ítem del usuario en DynamoDB, reutilizando el mismo
 * esquema de clave de tabla única del adaptador (`dynamodb-adapter.ts`):
 *   PK = SK = `user#<id>`.
 * Es el camino de actualización más simple y robusto en build/runtime, sin
 * depender de un contexto de petición de Better Auth.
 *
 * CONTRATO DEFENSIVO (igual que el guard de `localStorage` del lado cliente):
 * esta función NUNCA lanza hacia el llamante. Cualquier fallo (locale inválido,
 * id vacío, error de red/permiso de DynamoDB) se registra con `console.error` y
 * se traga, devolviendo `false`. La persistencia servidor es una comodidad, no
 * un requisito; su fallo jamás debe romper el cambio de idioma ni la navegación.
 *
 * Requisitos: 12.3.
 */
import {
  DynamoDBClient,
} from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { isSupportedLocale } from '../i18n/routing';
import type { Locale } from '../i18n/index';

/**
 * Construye un cliente DynamoDB Document perezoso con la MISMA configuración que
 * `dynamodb-adapter.ts` (región, endpoint local opcional, credenciales ficticias
 * para DynamoDB Local). Se memoiza para no recrearlo en cada llamada.
 */
let cachedDoc: DynamoDBDocumentClient | null = null;
function getDoc(): DynamoDBDocumentClient {
  if (cachedDoc) return cachedDoc;
  const region = process.env.AWS_REGION ?? 'us-east-1';
  const endpoint = process.env.DYNAMODB_ENDPOINT || undefined;
  cachedDoc = DynamoDBDocumentClient.from(
    new DynamoDBClient({
      region,
      ...(endpoint
        ? {
            endpoint,
            credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
          }
        : {}),
    }),
    { marshallOptions: { removeUndefinedValues: true } },
  );
  return cachedDoc;
}

/**
 * Actualiza (opcionalmente) la `languagePreference` del perfil del usuario
 * autenticado en DynamoDB.
 *
 * @param userId Identificador del usuario (de la sesión de Better Auth).
 * @param locale Locale a persistir; debe pertenecer a Supported_Locales.
 * @returns `true` si la actualización se persistió; `false` si se omitió o falló
 *          (entrada inválida o error de DynamoDB). Nunca lanza (Requisito 12.3).
 */
export async function updateUserLanguagePreference(
  userId: string,
  locale: Locale,
): Promise<boolean> {
  try {
    // Validación defensiva de la entrada: sin un id utilizable o con un locale
    // fuera de Supported_Locales no se escribe nada (y no se considera error).
    if (!userId || !isSupportedLocale(locale)) return false;

    const tableName = process.env.AUTH_TABLE ?? 'kubedu-auth';
    const key = { PK: `user#${userId}`, SK: `user#${userId}` };

    await getDoc().send(
      new UpdateCommand({
        TableName: tableName,
        Key: key,
        UpdateExpression: 'SET #lang = :lang',
        ExpressionAttributeNames: { '#lang': 'languagePreference' },
        ExpressionAttributeValues: { ':lang': locale },
      }),
    );
    return true;
  } catch (err) {
    // La persistencia servidor es una comodidad: su fallo se registra pero jamás
    // se propaga al llamante (Requisito 12.3).
    console.error('[language-preference-server] no se pudo persistir languagePreference:', err);
    return false;
  }
}
