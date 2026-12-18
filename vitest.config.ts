import { defineConfig } from "vitest/config";
import path from "node:path";
import fs from "node:fs";

function loadDotEnv(): Record<string, string> {
  try {
    const contents = fs.readFileSync(path.resolve(__dirname, ".env"), "utf8");
    return Object.fromEntries(
      contents
        .split(/\r?\n/)
        .filter((line) => line.trim() && !line.trim().startsWith("#"))
        .map((line) => {
          const index = line.indexOf("=");
          return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
        })
        .filter(([key]) => key),
    );
  } catch {
    return {};
  }
}

export default defineConfig(({ mode }) => ({
  test: {
    environment: "node",
    testTimeout: 60_000,
    include: ["tests/**/*.test.ts"],
    env: { ...loadDotEnv(), NODE_ENV: mode === "test" ? "test" : process.env.NODE_ENV ?? "test" },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
