/**
 * progress-server.ts — persistencia del progreso por usuario en DynamoDB.
 *
 * Guarda el `ProgressState` de un proyecto ligado al usuario autenticado, de
 * modo que el avance le siga entre dispositivos (fuente de verdad en servidor).
 * Reutiliza la tabla única de auth (`AUTH_TABLE`) y su esquema PK/SK, igual que
 * `language-preference-server.ts`, con una clave propia por (usuario, proyecto):
 *
 *   PK = SK = `progress#<userId>#<projectSlug>`
 *
 * El `ProgressState` se guarda serializado en el atributo `state` (JSON string)
 * para no imponer un esquema rígido de módulos en DynamoDB. Es defensivo: nunca
 * lanza hacia el llamante (devuelve null / false y registra el error), de modo
 * que un fallo de red no rompa la experiencia; el cliente siempre tiene su copia
 * local como respaldo.
 */
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
} from '@aws-sdk/lib-dynamodb';
import type { ProgressState } from './storage';

let cachedDoc: DynamoDBDocumentClient | null = null;
function getDoc(): DynamoDBDocumentClient {
  if (cachedDoc) return cachedDoc;
  const region = process.env.AWS_REGION ?? 'us-east-1';
  const endpoint = process.env.DYNAMODB_ENDPOINT || undefined;
  cachedDoc = DynamoDBDocumentClient.from(
    new DynamoDBClient({
      region,
      ...(endpoint
        ? { endpoint, credentials: { accessKeyId: 'local', secretAccessKey: 'local' } }
        : {}),
    }),
    { marshallOptions: { removeUndefinedValues: true } },
  );
  return cachedDoc;
}

function tableName(): string {
  return process.env.AUTH_TABLE ?? 'kubedu-auth';
}

/** Clave única del progreso de un usuario en un proyecto. */
function keyFor(userId: string, projectSlug: string) {
  const id = `progress#${userId}#${projectSlug}`;
  return { PK: id, SK: id };
}

/**
 * Lee el `ProgressState` persistido del usuario para un proyecto, o `null` si
 * no hay nada guardado o si ocurre un error. Nunca lanza.
 */
export async function readUserProgress(
  userId: string,
  projectSlug: string,
): Promise<ProgressState | null> {
  try {
    if (!userId || !projectSlug) return null;
    const res = await getDoc().send(
      new GetCommand({ TableName: tableName(), Key: keyFor(userId, projectSlug) }),
    );
    const raw = res.Item?.state;
    if (typeof raw !== 'string') return null;
    const parsed = JSON.parse(raw) as ProgressState;
    // Garantiza coherencia del slug con el solicitado.
    return { ...parsed, projectSlug };
  } catch (err) {
    console.error('[progress-server] readUserProgress error:', (err as Error)?.message);
    return null;
  }
}

/**
 * Guarda (sobrescribe) el `ProgressState` del usuario para un proyecto.
 * Devuelve `true` si persistió, `false` si falló o la entrada es inválida.
 * Nunca lanza.
 */
export async function writeUserProgress(
  userId: string,
  projectSlug: string,
  state: ProgressState,
): Promise<boolean> {
  try {
    if (!userId || !projectSlug || !state) return false;
    const id = `progress#${userId}#${projectSlug}`;
    await getDoc().send(
      new PutCommand({
        TableName: tableName(),
        Item: {
          PK: id,
          SK: id,
          model: 'progress',
          userId,
          projectSlug,
          state: JSON.stringify({ ...state, projectSlug }),
          updatedAt: new Date().toISOString(),
        },
      }),
    );
    return true;
  } catch (err) {
    console.error('[progress-server] writeUserProgress error:', (err as Error)?.message);
    return false;
  }
}
