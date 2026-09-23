import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./", // relatieve paden: werkt onder elke GitHub Pages-repo-naam
  plugins: [react()],
  server: { port: 5173, open: false },
});
