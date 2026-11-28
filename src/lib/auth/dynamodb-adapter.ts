/**
 * dynamodb-adapter.ts — Adaptador de DynamoDB para Better Auth.
 *
 * Construido sobre la API OFICIAL de Better Auth (`createAdapterFactory` de
 * `better-auth/adapters`), NO sobre un paquete de terceros. Better Auth se
 * encarga de la transformación de datos, generación de IDs, mapeo de claves y
 * el esquema; aquí solo implementamos la lógica de acceso a DynamoDB.
 *
 * Diseño de tabla única (single-table design):
 *   - PK = `${model}#${id}`  (p. ej. `user#abc123`)
 *   - SK = `${model}#${id}`  (misma clave; aísla entidades por tipo)
 *   - El resto de campos se guardan como atributos del ítem, más `model`.
 *
 * COMPROMISO DE COSTE/RENDIMIENTO (documentado): las búsquedas que NO son por
 * `id` (p. ej. sesión por `token`, usuario por `email`, cuenta por proveedor)
 * se resuelven con `Scan` + `FilterExpression`. Es CORRECTO pero no óptimo a
 * gran escala. A este tamaño (una plataforma educativa que arranca) el coste es
 * mínimo. Mejora futura: añadir índices secundarios globales (GSI) para esos
 * accesos. Las búsquedas por `id` sí usan `GetItem` directo (óptimo).
 *
 * Fechas: se guardan como ISO string (`supportsDates: false`), Better Auth las
 * reconvierte a `Date` al leer.
 */
import {
  DynamoDBClient,
} from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  DeleteCommand,
  ScanCommand,
  type ScanCommandOutput,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { createAdapterFactory } from 'better-auth/adapters';

export interface DynamoDBAdapterConfig {
  /** Cliente DynamoDBDocument ya construido (opcional; si no, se crea uno). */
  client?: DynamoDBDocumentClient;
  /** Nombre de la tabla única. Por defecto `kubedu-auth`. */
  tableName?: string;
  /** Región AWS (si no se pasa `client`). Por defecto AWS_REGION o us-east-1. */
  region?: string;
}

/** Operadores de `where` que soporta Better Auth, traducidos a DynamoDB. */
type WhereOperator =
  | 'eq'
  | 'ne'
  | 'in'
  | 'contains'
  | 'starts_with'
  | 'ends_with'
  | 'lt'
  | 'lte'
  | 'gt'
  | 'gte';

interface WhereClause {
  field: string;
  value: unknown;
  operator?: WhereOperator;
  connector?: 'AND' | 'OR';
}

/** Construye la clave primaria compuesta del ítem. */
function keyFor(model: string, id: string) {
  return { PK: `${model}#${id}`, SK: `${model}#${id}` };
}

/**
 * Traduce las cláusulas `where` de Better Auth a una expresión de filtro de
 * DynamoDB. Devuelve también los mapas de nombres y valores de atributo.
 * Soporta los operadores habituales; el conector por defecto es AND.
 */
function buildFilter(where: WhereClause[]) {
  const names: Record<string, string> = { '#model': 'model' };
  const values: Record<string, unknown> = {};
  const parts: string[] = [];
  let connector: 'AND' | 'OR' = 'AND';

  where.forEach((clause, i) => {
    const op = clause.operator ?? 'eq';
    const nameKey = `#f${i}`;
    const valKey = `:v${i}`;
    names[nameKey] = clause.field;
    if (clause.connector) connector = clause.connector;

    switch (op) {
      case 'eq':
        values[valKey] = clause.value;
        parts.push(`${nameKey} = ${valKey}`);
        break;
      case 'ne':
        values[valKey] = clause.value;
        parts.push(`${nameKey} <> ${valKey}`);
        break;
      case 'lt':
        values[valKey] = clause.value;
        parts.push(`${nameKey} < ${valKey}`);
        break;
      case 'lte':
        values[valKey] = clause.value;
        parts.push(`${nameKey} <= ${valKey}`);
        break;
      case 'gt':
        values[valKey] = clause.value;
        parts.push(`${nameKey} > ${valKey}`);
        break;
      case 'gte':
        values[valKey] = clause.value;
        parts.push(`${nameKey} >= ${valKey}`);
        break;
      case 'contains':
        values[valKey] = clause.value;
        parts.push(`contains(${nameKey}, ${valKey})`);
        break;
      case 'starts_with':
        values[valKey] = clause.value;
        parts.push(`begins_with(${nameKey}, ${valKey})`);
        break;
      case 'ends_with':
        // DynamoDB no tiene "ends_with"; se filtra con contains como aproximación.
        values[valKey] = clause.value;
        parts.push(`contains(${nameKey}, ${valKey})`);
        break;
      case 'in': {
        const arr = Array.isArray(clause.value) ? clause.value : [clause.value];
        const inKeys = arr.map((v, j) => {
          const k = `${valKey}_${j}`;
          values[k] = v;
          return k;
        });
        parts.push(`${nameKey} IN (${inKeys.join(', ')})`);
        break;
      }
      default:
        values[valKey] = clause.value;
        parts.push(`${nameKey} = ${valKey}`);
    }
  });

  const expr = parts.join(` ${connector} `);
  return { expr, names, values };
}

/** Quita los atributos internos (PK/SK/model) antes de devolver a Better Auth. */
function stripKeys<T extends Record<string, unknown>>(item: T | undefined) {
  if (!item) return null;
  const { PK, SK, model, ...rest } = item as Record<string, unknown>;
  return rest as T;
}

export const dynamoDBAdapter = (config: DynamoDBAdapterConfig = {}) => {
  const tableName = config.tableName ?? process.env.AUTH_TABLE ?? 'kubedu-auth';
  const region = config.region ?? process.env.AWS_REGION ?? 'us-east-1';
  // En desarrollo se puede apuntar a DynamoDB Local (contenedor) con
  // DYNAMODB_ENDPOINT=http://localhost:8000. En AWS esta variable no se define y
  // el SDK usa el endpoint real de la región.
  const endpoint = process.env.DYNAMODB_ENDPOINT || undefined;
  const doc =
    config.client ??
    DynamoDBDocumentClient.from(
      new DynamoDBClient({
        region,
        ...(endpoint
          ? {
              endpoint,
              // Credenciales ficticias: DynamoDB Local no las valida.
              credentials: { accessKeyId: 'local', secretAccessKey: 'local' },
            }
          : {}),
      }),
      { marshallOptions: { removeUndefinedValues: true } },
    );

  /** ¿El `where` es exactamente una igualdad por `id`? → GetItem directo. */
  function singleIdEq(where: WhereClause[]): string | null {
    if (where.length !== 1) return null;
    const w = where[0];
    if (w.field === 'id' && (w.operator ?? 'eq') === 'eq') {
      return String(w.value);
    }
    return null;
  }

  async function scan(model: string, where: WhereClause[], limit?: number) {
    // Siempre acotamos por `model` para no mezclar tipos de entidad.
    const base = buildFilter(where);
    const filterExpr = where.length
      ? `#model = :model AND (${base.expr})`
      : `#model = :model`;

    // IMPORTANTE: en DynamoDB el parametro `Limit` del Scan limita cuantos items
    // se EXAMINAN antes de aplicar el FilterExpression, no cuantos COINCIDEN. Un
    // `Limit: 1` haria que DynamoDB mirase un unico item y, si no pasa el filtro,
    // devolviese vacio (con LastEvaluatedKey). Eso rompia `findOne` por campos
    // distintos de `id` (p. ej. buscar la sesion por `token`): con la tabla
    // poblada casi nunca acertaba el item y `getSession` devolvia null. Por eso
    // aqui `limit` significa "numero maximo de COINCIDENCIAS a devolver", y
    // paginamos con ExclusiveStartKey hasta reunirlas o agotar la tabla.
    const matches: Record<string, unknown>[] = [];
    let startKey: Record<string, unknown> | undefined = undefined;
    do {
      const res = (await doc.send(
        new ScanCommand({
          TableName: tableName,
          FilterExpression: filterExpr,
          ExpressionAttributeNames: base.names,
          ExpressionAttributeValues: { ':model': model, ...base.values },
          ExclusiveStartKey: startKey,
        }),
      )) as ScanCommandOutput;
      for (const item of (res.Items ?? []) as Record<string, unknown>[]) {
        matches.push(item);
        if (typeof limit === 'number' && matches.length >= limit) {
          return matches;
        }
      }
      startKey = res.LastEvaluatedKey as Record<string, unknown> | undefined;
    } while (startKey);

    return matches;
  }

  return createAdapterFactory({
    config: {
      adapterId: 'dynamodb',
      adapterName: 'DynamoDB',
      supportsJSON: false,
      supportsDates: false, // guardamos ISO strings
      supportsBooleans: true,
      supportsNumericIds: false, // Better Auth genera IDs string
    },
    adapter: () => ({
      create: async ({ model, data }) => {
        const id = String((data as Record<string, unknown>).id);
        const item = { ...keyFor(model, id), model, ...data };
        await doc.send(new PutCommand({ TableName: tableName, Item: item }));
        return data as Record<string, unknown>;
      },

      findOne: async ({ model, where }) => {
        const id = singleIdEq(where as WhereClause[]);
        if (id !== null) {
          const res = await doc.send(
            new GetCommand({ TableName: tableName, Key: keyFor(model, id) }),
          );
          return stripKeys(res.Item as Record<string, unknown> | undefined);
        }
        const items = await scan(model, where as WhereClause[], 1);
        return stripKeys(items[0]);
      },

      findMany: async ({ model, where, limit, offset, sortBy }) => {
        let items = await scan(model, (where ?? []) as WhereClause[]);
        // Ordenación en memoria (DynamoDB Scan no ordena por atributo arbitrario).
        if (sortBy) {
          const dir = sortBy.direction === 'desc' ? -1 : 1;
          items = items.sort((a, b) => {
            const av = a[sortBy.field];
            const bv = b[sortBy.field];
            if (av === bv) return 0;
            return (av! < bv! ? -1 : 1) * dir;
          });
        }
        if (typeof offset === 'number') items = items.slice(offset);
        if (typeof limit === 'number') items = items.slice(0, limit);
        return items.map((i) => stripKeys(i)) as Record<string, unknown>[];
      },

      update: async ({ model, where, update }) => {
        // Resolver el id del registro a actualizar.
        const id = singleIdEq(where as WhereClause[]);
        let targetId = id;
        if (targetId === null) {
          const items = await scan(model, where as WhereClause[], 1);
          if (!items[0]) return null;
          targetId = String(items[0].id);
        }
        const data = update as Record<string, unknown>;
        const sets: string[] = [];
        const names: Record<string, string> = {};
        const values: Record<string, unknown> = {};
        Object.entries(data).forEach(([k, v], i) => {
          if (k === 'id') return; // no se actualiza la clave
          names[`#u${i}`] = k;
          values[`:u${i}`] = v;
          sets.push(`#u${i} = :u${i}`);
        });
        if (!sets.length) {
          const res = await doc.send(
            new GetCommand({ TableName: tableName, Key: keyFor(model, targetId) }),
          );
          return stripKeys(res.Item as Record<string, unknown> | undefined);
        }
        const res = await doc.send(
          new UpdateCommand({
            TableName: tableName,
            Key: keyFor(model, targetId),
            UpdateExpression: `SET ${sets.join(', ')}`,
            ExpressionAttributeNames: names,
            ExpressionAttributeValues: values,
            ReturnValues: 'ALL_NEW',
          }),
        );
        return stripKeys(res.Attributes as Record<string, unknown> | undefined);
      },

      updateMany: async ({ model, where, update }) => {
        const items = await scan(model, where as WhereClause[]);
        const data = update as Record<string, unknown>;
        let count = 0;
        for (const it of items) {
          const id = String(it.id);
          const sets: string[] = [];
          const names: Record<string, string> = {};
          const values: Record<string, unknown> = {};
          Object.entries(data).forEach(([k, v], i) => {
            if (k === 'id') return;
            names[`#u${i}`] = k;
            values[`:u${i}`] = v;
            sets.push(`#u${i} = :u${i}`);
          });
          if (!sets.length) continue;
          await doc.send(
            new UpdateCommand({
              TableName: tableName,
              Key: keyFor(model, id),
              UpdateExpression: `SET ${sets.join(', ')}`,
              ExpressionAttributeNames: names,
              ExpressionAttributeValues: values,
            }),
          );
          count++;
        }
        return count;
      },

      delete: async ({ model, where }) => {
        const id = singleIdEq(where as WhereClause[]);
        let targetId = id;
        if (targetId === null) {
          const items = await scan(model, where as WhereClause[], 1);
          if (!items[0]) return;
          targetId = String(items[0].id);
        }
        await doc.send(
          new DeleteCommand({ TableName: tableName, Key: keyFor(model, targetId) }),
        );
      },

      deleteMany: async ({ model, where }) => {
        const items = await scan(model, where as WhereClause[]);
        let count = 0;
        for (const it of items) {
          await doc.send(
            new DeleteCommand({
              TableName: tableName,
              Key: keyFor(model, String(it.id)),
            }),
          );
          count++;
        }
        return count;
      },

      count: async ({ model, where }) => {
        const items = await scan(model, (where ?? []) as WhereClause[]);
        return items.length;
      },
    }),
  });
};
