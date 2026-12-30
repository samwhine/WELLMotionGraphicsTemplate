import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "node_modules/**", ".cache/**", ".tmp/**", "test-results/**", "playwright-report/**", "next-env.d.ts", ".opencode/**", "docs/**"]),
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
]);
