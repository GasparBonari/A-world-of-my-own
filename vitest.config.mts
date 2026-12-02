import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The first test suite arrives with the palette generator.
    passWithNoTests: true,
  },
});
