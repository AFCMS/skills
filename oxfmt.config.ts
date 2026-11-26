import { defineConfig } from "oxfmt";

export default defineConfig({
  sortImports: true,
  sortPackageJson: true,
  sortTailwindcss: true,
  ignorePatterns: ["node_modules/**", ".github/workflows/actions.lock"],
});
