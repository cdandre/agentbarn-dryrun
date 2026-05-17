// CLI-only static config for `@better-auth/cli generate`.
// Runtime auth instance is built per-request by createAuth() in auth.js.
// This file exists so the CLI can introspect the schema shape.

import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

// Minimal stub object — the CLI only inspects options, not the real DB.
const stubDb = {};

export const auth = betterAuth({
  appName: "AgentBarn",
  database: drizzleAdapter(stubDb, {
    provider: "sqlite",
    usePlural: true,
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
  },
});
