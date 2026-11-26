import { defineConfig } from "vite";

// Listen on all interfaces and accept the sandbox preview host.
// three.js alone is ~500 kB minified, so raise the warning threshold to match.
export default defineConfig({
  server: { host: "0.0.0.0", allowedHosts: true },
  preview: { host: "0.0.0.0", allowedHosts: true },
  build: { chunkSizeWarningLimit: 700 },
});
