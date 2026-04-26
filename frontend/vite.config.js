import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],   // ← enables React support
  server: {
    port: 5173,         // ← runs frontend on localhost:5173
    proxy: {
      "/analyze": "http://localhost:3001",  // ← forwards photo uploads to backend
      "/health":  "http://localhost:3001",  // ← forwards health check to backend
    },
  },
});