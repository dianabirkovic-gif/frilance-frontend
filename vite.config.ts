/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/**
 * The iPhone app draws edge to edge (`viewport-fit=cover`, so the `--safe-top` / `--safe-bottom`
 * tokens get the notch and home-bar sizes) and keeps iOS from zooming in when a field is
 * focused (`maximum-scale=1`). Only the `ios` build modes change; the site's page is untouched.
 */
function appViewport(mode: string): Plugin {
  return {
    name: "vedy-app-viewport",
    transformIndexHtml(html) {
      if (!mode.startsWith("ios")) return html;
      return html.replace(
        'content="width=device-width, initial-scale=1.0"',
        'content="width=device-width, initial-scale=1.0, maximum-scale=1.0, viewport-fit=cover"',
      );
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), appViewport(mode)],
  server: {
    port: 5173,
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setupTests.ts"],
    globals: true,
  },
}));
