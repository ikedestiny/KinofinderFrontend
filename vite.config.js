import { defineConfig, loadEnv } from "vite";
import { env } from "node:process";
import react from "@vitejs/plugin-react";
import catalog from "./api/catalog.js";
function serve(server) {
  server.middlewares.use("/api/catalog", catalog);
}
export default defineConfig(({ mode }) => {
  Object.assign(env, loadEnv(mode, ".", "TMDB_KEY"));
  return {
    plugins: [
      react(),
      {
        name: "catalog",
        configureServer: serve,
        configurePreviewServer: serve,
      },
    ],
  };
});
