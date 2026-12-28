import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const proxyTarget =
    process.env.API_PROXY_TARGET ||
    env.API_PROXY_TARGET ||
    "http://127.0.0.1:3220";
  const apiUrlEnv = (process.env.VITE_API_URL || env.VITE_API_URL || "").trim();

  let apiOrigin = "";
  if (apiUrlEnv) {
    try {
      apiOrigin = new URL(apiUrlEnv).origin;
    } catch {
      apiOrigin = "";
    }
  }

  const connectSrc = apiOrigin ? `'self' ${apiOrigin}` : "'self'";
  const imgSrc = apiOrigin ? `'self' ${apiOrigin} data:` : "'self' data:";
  const previewCsp = [
    "default-src 'self'",
    `connect-src ${connectSrc}`,
    `img-src ${imgSrc}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "frame-src https://www.google.com",
    "frame-ancestors 'none'",
    "base-uri 'none'",
  ].join("; ");

  const apiProxy = {
    "/api": {
      target: proxyTarget,
      changeOrigin: false,
    },
  };

  return {
    plugins: [react()],
    server: {
      host: "127.0.0.1",
      port: 5173,
      proxy: apiProxy,
    },
    preview: {
      host: "127.0.0.1",
      port: 4173,
      proxy: apiProxy,
      headers: {
        "Content-Security-Policy": previewCsp,
        "X-Content-Type-Options": "nosniff",
      },
    },
  };
});
