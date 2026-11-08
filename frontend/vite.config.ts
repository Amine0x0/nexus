import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

const authTarget = process.env.VITE_AUTH_URL || "http://localhost:3333";
const studyTarget = process.env.VITE_STUDY_URL || "http://localhost:3000";
// [fahd]: chat res APIs lives under /api based on the controller inside the chat_system service, so it need a proxy entry too
const chatTarget = process.env.VITE_CHAT_URL || "http://localhost:3010";
const scheduleTarget = process.env.VITE_SCHEDULE_API_URL || "http://localhost:3002";
const settingsTarget = process.env.VITE_SETTINGS_API_URL || "http://localhost:3005";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
    allowedHosts: true,

    proxy: {
      "/api/auth": {
        target: authTarget,
        changeOrigin: true,
        secure: false,
        ws: true,
      },
      "/api/study": {
        target: studyTarget,
        changeOrigin: true,
        secure: false,
        ws: true,
      },
      "/api/schedule": {
        target: scheduleTarget,
        changeOrigin: true,
        secure: false,
        ws: true,
      },
      "/api/health": {
        target: authTarget,
        changeOrigin: true,
        secure: false,
      },
      "/api/settings": {
        target: settingsTarget,
        changeOrigin: true,
        secure: false,
      },
      // [fahd] Vite matches proxy keys in insertion order sp the rout of chat should be at last
      "/api": {
        target: chatTarget,
        changeOrigin: true,
        secure: false,
        ws: true,
      },
    },
  },
});
