import { defineConfig, loadEnv } from "vite";
import { env } from "node:process";
import react from "@vitejs/plugin-react";
import social from "./api/social.js";
import semantic from "./api/semantic.js";
import catalog from "./api/catalog.js";
function serve(server) {
  server.middlewares.use("/api/catalog", catalog);
  server.middlewares.use("/api/social", social);
  server.middlewares.use("/api/semantic", semantic);
}
export default defineConfig(({ mode }) => {
  Object.assign(env, loadEnv(mode, ".", ["TMDB_KEY", "TURSO_"]));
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
