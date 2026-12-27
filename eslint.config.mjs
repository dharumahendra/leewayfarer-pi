import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "react/no-danger": "error",
    },
  },
  {
    // core/ is pure math: no network, database, or framework.
    files: ["src/core/**/*.ts"],
    rules: {
      "no-restricted-globals": ["error", "fetch", "window", "document", "process"],
      "no-restricted-imports": ["error", { patterns: ["@/server/*", "@/client/*", "@/app/*", "next", "next/*", "react"] }],
    },
  },
  globalIgnores([".next/**", "out/**", "next-env.d.ts"]),
]);
