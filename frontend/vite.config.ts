import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

// Behind the gateway the browser reaches the dev server on the gateway's TLS
// port, so the HMR websocket must target that port too. Without this the client
// dials :5173 (not published) and every page logs a failed WebSocket. jassim see this
const hmrPort = process.env.VITE_HMR_PORT ? Number(process.env.VITE_HMR_PORT) : undefined;
const hmr = hmrPort
  ? { clientPort: hmrPort, protocol: process.env.VITE_HMR_PROTOCOL || "wss" }
  : undefined;

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
    allowedHosts: true,
    hmr,
  },
});
