import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

/**
 * Public site origin, used to make og:image / twitter:image absolute (crawlers
 * ignore relative image URLs). Set SITE_URL explicitly, or fall back to what
 * the host provides at build time: Netlify sets URL, Vercel sets
 * VERCEL_PROJECT_PRODUCTION_URL (no scheme).
 */
function resolveSiteUrl(env: Record<string, string>): string | undefined {
  const vercelHost = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const raw =
    env.SITE_URL?.trim() || env.URL?.trim() || (vercelHost ? `https://${vercelHost}` : "");
  if (!/^https?:\/\//i.test(raw)) return undefined;
  return raw.replace(/\/+$/, "");
}

function absoluteSocialImages(siteUrl: string | undefined, isBuild: boolean): Plugin {
  return {
    name: "endebeto:absolute-social-images",
    transformIndexHtml(html) {
      if (!siteUrl) {
        if (isBuild) {
          console.warn(
            "[vite] SITE_URL is not set: og:image and twitter:image stay relative. Set SITE_URL to the public site origin.",
          );
        }
        return html;
      }
      return html.replace(
        /(<meta\s+(?:property|name)="(?:og:image|twitter:image)"\s+content=")(\/[^"]*)"/g,
        (_m, head: string, imagePath: string) => `${head}${siteUrl}${imagePath}"`,
      );
    },
  };
}

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const devApiOrigin = env.VITE_DEV_API_ORIGIN?.trim() || "http://localhost:3000";

  return {
    server: {
      // Loopback only by default. Set DEV_HOST=0.0.0.0 (or ::) to test from
      // another device on the LAN.
      host: env.DEV_HOST?.trim() || "localhost",
      port: 8080,
      hmr: {
        overlay: true,
      },
      // Same-origin API in dev so httpOnly auth cookies attach to the page host.
      // Strict browsers (Brave, some Safari settings) block or partition cross-port localhost cookies.
      proxy: {
        "/api": {
          target: devApiOrigin,
          changeOrigin: true,
        },
      },
    },
    plugins: [react(), absoluteSocialImages(resolveSiteUrl(env), command === "build")],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
  };
});
