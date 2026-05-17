/** @type {import("drizzle-kit").Config} */
export default {
  schema: "./auth-schema.js",
  out: "./drizzle/migrations",
  dialect: "sqlite",
};
