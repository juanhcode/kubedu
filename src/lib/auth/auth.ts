import "dotenv/config";
/**
 * auth.ts — Instancia de servidor de Better Auth.
 *
 * Configura la autenticación con GitHub (OAuth), sesiones por cookie y el
 * adaptador DynamoDB. Los secretos se inyectan por variables de entorno en el
 * despliegue (SST Secrets); NUNCA se escriben en el repo.
 *
 * Producción tras proxy (CloudFront → Lambda Function URL): CloudFront termina
 * el TLS y habla HTTP con la Lambda, así que declaramos `trustedOrigins` con el
 * dominio público y forzamos atributos de cookie `secure`/`sameSite=lax` para
 * que la cookie de sesión sobreviva al redirect del callback OAuth y el
 * navegador la conserve en el contexto HTTPS. Sin esto, el login completa (crea
 * la sesión en DynamoDB) pero la cookie no persiste y el middleware trata al
 * usuario como invitado tras volver de GitHub.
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

/** URL base pública de la app (dominio de CloudFront en producción). */
const baseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:4321';

/** ¿La URL base es HTTPS? En producción (CloudFront) sí; en local no. */
const isHttps = baseURL.startsWith('https://');

/**
 * Orígenes de confianza. Se incluye el dominio público (BETTER_AUTH_URL) y el
 * de desarrollo local, de modo que Better Auth acepte completar el flujo OAuth
 * y los redirects relativos (p. ej. callbackURL `/projects`) en ambos entornos.
 */
const trustedOrigins = Array.from(
  new Set(
    [baseURL, 'http://localhost:4321'].filter(Boolean),
  ),
);

export const auth = betterAuth({
  secret,
  baseURL,
  trustedOrigins,

  // Backend de datos: DynamoDB (tabla única). Nombre configurable por env.
  database: dynamoDBAdapter({
    tableName: process.env.AUTH_TABLE ?? 'kubedu-auth',
  }),

  // Campo adicional OPCIONAL del perfil de usuario: la preferencia de idioma
  // (Language_Preference). Al declararlo en `additionalFields`, Better Auth lo
  // reconoce en su esquema y lo persiste junto al resto de atributos del usuario
  // en el ítem de DynamoDB. `required: false` + `input: true` permiten
  // actualizarlo sin que su ausencia bloquee el registro ni el login.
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
  // verificado (`trustedProviders`), nunca contra credenciales no verificadas.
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

  // Atributos de cookie afinados para producción tras CloudFront. `secure` solo
  // en HTTPS (en local sería http y romperia la cookie si fuese secure);
  // `sameSite=lax` permite que la cookie viaje en el redirect top-level GET del
  // callback de OAuth, que es exactamente el retorno desde GitHub.
  advanced: {
    useSecureCookies: isHttps,
    defaultCookieAttributes: {
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      httpOnly: true,
    },
  },
});
