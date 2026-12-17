import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  {
    // Game chunks take three, R3F and world code from the `gameKit` prop (D107).
    files: ["src/games/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", {
        patterns: [{
          group: ["three", "three/*", "@react-three/*", "**/world/**"],
          allowTypeImports: true,
          message: "Use the gameKit prop so the world chunk isn't split around shared modules (D107). Import types only.",
        }],
      }],
    },
  },
  globalIgnores(["public/assets/gen/**", "art/build/**", "art/vendor/*/raw/**"]),
]);
