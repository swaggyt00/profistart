import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  use: { baseURL: process.env.TEST_URL || "http://127.0.0.1:5173" },
  workers: 1,
});
