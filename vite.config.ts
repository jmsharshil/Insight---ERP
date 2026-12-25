import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

function firebaseSwConfigPlugin(mode: string): Plugin {
  const buildSwConfigBody = () => {
    const env = loadEnv(mode, process.cwd(), "VITE_");
    const pick = (key: string) => (process.env[key] || env[key] || "").trim().replace(/^["']|["']$/g, "");
    const config = {
      apiKey: pick("VITE_FIREBASE_API_KEY"),
      authDomain: pick("VITE_FIREBASE_AUTH_DOMAIN"),
      projectId: pick("VITE_FIREBASE_PROJECT_ID"),
      storageBucket: pick("VITE_FIREBASE_STORAGE_BUCKET"),
      messagingSenderId: pick("VITE_FIREBASE_MESSAGING_SENDER_ID"),
      appId: pick("VITE_FIREBASE_APP_ID"),
    };
    return `self.__FIREBASE_CONFIG__ = ${JSON.stringify(config)};\n`;
  };

  return {
    name: "firebase-sw-config",
    configureServer(server) {
      server.middlewares.use("/firebase-sw-config.js", (_req, res) => {
        res.setHeader("Content-Type", "application/javascript");
        res.end(buildSwConfigBody());
      });
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "firebase-sw-config.js",
        source: buildSwConfigBody(),
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), firebaseSwConfigPlugin(mode)],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'ui-vendor': ['framer-motion', 'gsap', 'lucide-react'],
          'table-vendor': ['@tanstack/react-table', 'recharts'],
          'state-vendor': ['@reduxjs/toolkit', 'react-redux', 'redux-saga', 'redux-persist'],
          'xlsx-vendor': ['xlsx']
        }
      }
    }
  },
  server: {
    host: "::",
    port: 5173,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: "::",
    port: 5173,
    strictPort: true,
  },
}));
