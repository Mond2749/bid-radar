import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      "@": fileURLToPath(
        new URL("./src", import.meta.url),
      ),
    },
  },

  test: {
    environment: "jsdom",

    setupFiles: ["./vitest.setup.ts"],

    include: [
      "src/**/*.test.ts",
      "src/**/*.test.tsx",
    ],

    clearMocks: true,
    restoreMocks: true,

    coverage: {
      provider: "v8",

      reporter: [
        "text",
        "html",
        "lcov",
        "json-summary",
      ],

      include: [
        "src/lib/**/*.ts",
        "src/components/**/*.tsx",
        "src/app/**/*.tsx",
      ],

      exclude: [
        "**/*.test.ts",
        "**/*.test.tsx",
        "src/components/ui/**",
        "src/app/layout.tsx",
      ],

      thresholds: {
        statements: 90,
        branches: 85,
        functions: 90,
        lines: 90,
      },
    },
  },
});