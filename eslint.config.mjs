import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/modules/*/{domain,application}/**/*.{ts,tsx}", "src/shared/lib/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{
        regex: "^(next|react|react-dom|@mui|pg)(/|$)|(^|/)(pages|presentation|infrastructure|server)(/|$)",
        message: "O núcleo depende de regras e portas. Conecte o adaptador na composição do servidor.",
      }] }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".auth-test/**",
  ]),
]);

export default eslintConfig;
