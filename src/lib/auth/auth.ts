import "dotenv/config";
/**
 * auth.ts — Instancia de servidor de Better Auth.
 *
 * Configura la autenticación con GitHub (OAuth), sesiones por cookie y el
 * adaptador DynamoDB. Los secretos se inyectan por variables de entorno en el
 * despliegue (SSM Parameter Store vía SST); NUNCA se escriben en el repo.
 */
import { betterAuth } from 'better-auth';
import { dynamoDBAdapter } from './dynamodb-adapter';

/**
 * Secreto de firma de sesiones. En producción lo inyecta el deploy. En build
 * (sin env) usamos un placeholder para que `astro build` no falle al construir
 * la instancia; el valor real SIEMPRE se provee en runtime.
 */
const secret =
  process.env.BETTER_AUTH_SECRET ?? 'build-time-placeholder-secret-change-me';

/** URL base pública de la app (dominio de CloudFront por ahora). */
const baseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:4321';

export const auth = betterAuth({
  secret,
  baseURL,

  // Backend de datos: DynamoDB (tabla única). Nombre configurable por env.
  database: dynamoDBAdapter({
    tableName: process.env.AUTH_TABLE ?? 'lumen-auth',
  }),

  // Campo adicional OPCIONAL del perfil de usuario: la preferencia de idioma
  // (Language_Preference). Al declararlo en `additionalFields`, Better Auth lo
  // reconoce en su esquema y lo persiste junto al resto de atributos del
  // usuario en el ítem de DynamoDB (diseño de tabla única). Es análogo al patrón
  // "recordar el último método de acceso": una comodidad, nunca un requisito
  // para autenticarse. `required: false` + `input: true` permiten actualizarlo
  // sin que su ausencia bloquee el registro ni el login (Requisito 12.3).
  user: {
    additionalFields: {
      languagePreference: { type: 'string', required: false, input: true },
    },
  },

  // Proveedor social principal: GitHub. clientId/clientSecret vienen del deploy.
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID ?? '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET ?? '',
    },
  },

  // Email + contraseña habilitado (la UI ya tiene estos formularios), pero
  // GitHub es la vía prioritaria.
  emailAndPassword: {
    enabled: true,
  },

  // Vinculación de cuentas SEGURA (account-linking):
  // Si un usuario entra con GitHub y su correo (verificado por GitHub) ya existe
  // en la plataforma, se vincula el proveedor a la cuenta existente en vez de
  // crear un duplicado. Solo se confía en proveedores cuyo correo está
  // verificado (`trustedProviders`), nunca contra credenciales no verificadas,
  // para evitar secuestro de cuentas por correos no comprobados.
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['github'],
    },
  },

  // Sesión por cookie httpOnly firmada; 30 días; segura en producción.
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 días
    updateAge: 60 * 60 * 24, // refresca la expiración cada 24 h de uso
  },
});
