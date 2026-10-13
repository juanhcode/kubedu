/// <reference path="./.sst/platform/config.d.ts" />

/**
 * sst.config.ts — Infraestructura de Kubedu en AWS (SST v3/v4).
 *
 * NOTA: el `name` del app se mantiene como "lumen" a proposito. Es el
 * identificador INTERNO del stack de SST (no es visible para usuarios; la marca
 * publica es "Kubedu"). Cambiarlo crearia un stack nuevo (otro dominio
 * CloudFront, otra tabla DynamoDB) y abandonaria el actual, rompiendo el
 * callback de GitHub. Por estabilidad de la infraestructura ya desplegada, el
 * identificador del stack permanece.
 *
 * Despliega Astro en modo servidor (SSR) sobre Lambda detras de CloudFront
 * usando el adaptador `astro-sst` (ver astro.config.mjs). Provisiona ademas la
 * tabla DynamoDB de autenticacion, los secretos de la app y los permisos IAM
 * de la Lambda hacia DynamoDB. Es un stack NUEVO e independiente del Terraform
 * estatico actual; tiene su propio dominio CloudFront.
 *
 * Secretos (se cargan con `npx sst secret set <NOMBRE> <valor> --stage <stage>`,
 * NUNCA en el repo):
 *   - BetterAuthSecret:    secreto de firma de sesiones de Better Auth.
 *   - BetterAuthUrl:       URL base publica de la app (dominio CloudFront del
 *                          propio stack). Se setea TRAS el primer deploy, cuando
 *                          ya conocemos el dominio (evita la dependencia circular
 *                          de referenciar site.url dentro de la propia Lambda).
 *   - GithubClientId / GithubClientSecret: credenciales de la OAuth App de GitHub.
 *
 * Variables de entorno inyectadas en la Lambda (el codigo las lee via
 * `process.env`, igual que en local): AUTH_TABLE, BETTER_AUTH_URL,
 * BETTER_AUTH_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET.
 */
export default $config({
  app(input) {
    return {
      name: 'lumen',
      removal: input?.stage === 'production' ? 'retain' : 'remove',
      protect: ['production'].includes(input?.stage),
      home: 'aws',
      providers: {
        aws: {
          region: 'us-east-1',
          profile: process.env.AWS_PROFILE ?? 'stay',
        },
      },
    };
  },
  async run() {
    // Tabla DynamoDB de autenticacion (single-table). PK/SK string,
    // PAY_PER_REQUEST por defecto en SST.
    const authTable = new sst.aws.Dynamo('AuthTable', {
      fields: { PK: 'string', SK: 'string' },
      primaryIndex: { hashKey: 'PK', rangeKey: 'SK' },
    });

    // Secretos de la app (valores cargados fuera del repo con `sst secret set`).
    const betterAuthSecret = new sst.Secret('BetterAuthSecret');
    // Se setea tras el primer deploy con el dominio CloudFront real del stack.
    // Placeholder util mientras tanto para que el primer deploy no falle.
    const betterAuthUrl = new sst.Secret('BetterAuthUrl', 'http://localhost:4321');
    const githubClientId = new sst.Secret('GithubClientId');
    const githubClientSecret = new sst.Secret('GithubClientSecret');

    // Sitio Astro SSR en Lambda + CloudFront.
    const site = new sst.aws.Astro('Web', {
      // Enlaza tabla y secretos: concede permisos IAM a la Lambda y expone los
      // valores. Las env vars de abajo son las que el codigo consume.
      link: [
        authTable,
        betterAuthSecret,
        betterAuthUrl,
        githubClientId,
        githubClientSecret,
      ],
      environment: {
        AUTH_TABLE: authTable.name,
        BETTER_AUTH_URL: betterAuthUrl.value,
        BETTER_AUTH_SECRET: betterAuthSecret.value,
        GITHUB_CLIENT_ID: githubClientId.value,
        GITHUB_CLIENT_SECRET: githubClientSecret.value,
      },
    });

    return {
      url: site.url,
      authTable: authTable.name,
    };
  },
});
