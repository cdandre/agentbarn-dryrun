import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/d1";

// Lazily import the schema — only present after the CLI generates it.
let schemaPromise;
async function getSchema() {
  if (!schemaPromise) schemaPromise = import("./auth-schema.js");
  return schemaPromise;
}

/**
 * Build a per-request better-auth instance bound to this request's D1 connection.
 * Do NOT cache this across requests.
 */
export async function createAuth(env) {
  const schema = await getSchema();
  const db = drizzle(env.DB, { schema });

  return betterAuth({
    appName: "AgentBarn",
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,

    database: drizzleAdapter(db, {
      provider: "sqlite",
      usePlural: true, // tables: users / accounts / sessions / verifications
    }),

    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      requireEmailVerification: false, // workshop demo — no SMTP set up
      minPasswordLength: 8,
    },

    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // refresh expiry once per day
      // cookieCache deliberately omitted — bug #4203
    },

    advanced: {
      defaultCookieAttributes: {
        sameSite: "lax",
        secure: true,
        httpOnly: true,
      },
    },
  });
}
