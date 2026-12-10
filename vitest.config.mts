import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Same "@/..." import alias as tsconfig.json.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    // Component tests (.test.tsx) opt in to a browser-like environment with a
    // "@vitest-environment jsdom" comment on their first line.
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
