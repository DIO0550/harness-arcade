/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    // devcontainer の外（ホストのブラウザ）から開けるようにする
    host: true,
    port: 5173,
    strictPort: true,
    // /api は Spring Boot（8080）へ中継する
    proxy: {
      "/api": "http://localhost:8080",
    },
  },
  test: {
    environment: "happy-dom",
    setupFiles: ["./src/test-setup.ts"],
  },
});
