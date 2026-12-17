import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/*", "../server/*", "../../server/*"],
              message:
                "Pure domain modules must not import from src/server directly.",
            },
          ],
        },
      ],
    },
    files: ["src/domains/planning/**/*.ts"],
  },
];

export default eslintConfig;
