import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// during development the screens run on port 5173 and the backend on port 4000
const backendPort = process.env.BACKEND_PORT || 4000;

export default defineConfig({
  plugins: [react()],
  server: {
    // requests to /api are passed to the backend
    proxy: { "/api": `http://localhost:${backendPort}` },
  },
});
