import path from "node:path";

import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

const rootDir = import.meta.dirname;

export default defineConfig({
  plugins: [cloudflare()],
  resolve: {
    alias: {
      "@": path.resolve(rootDir, "src"),
      "@scripts": path.resolve(rootDir, "scripts"),
    },
  },
  server: { watch: { ignored: ["**/.taste-skill/**"] } },
});
