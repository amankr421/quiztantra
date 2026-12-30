import tseslint from "typescript-eslint";
export default [
  { ignores: ["dist/**", "dist-release/**", "test-results/**", "playwright-report/**"] },
  ...tseslint.configs.recommended,
];
