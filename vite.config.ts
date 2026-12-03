import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import fs from "fs";
import { build, type Plugin } from "vite";
import { pathToFileURL } from "url";

// Writes dist/<path>.html + dist/<path>/index.html for every indexable /services and /blog URL:
// route-specific head tags plus the prerendered page body, which src/main.tsx hydrates. See src/prerender/AGENTS.md.
function routeShells(): Plugin {
  return {
    name: "route-shells",
    apply: "build",
    async closeBundle() {
      const dist = path.resolve(__dirname, "dist");
      const indexPath = path.join(dist, "index.html");
      if (!fs.existsSync(indexPath)) return;
      const ssrOut = path.resolve(__dirname, "dist-ssr");
      try {
        // A real SSR build (not ssrLoadModule) so asset URLs are the hashed /assets/ files the client build emitted.
        await build({
          configFile: false,
          mode: "production",
          logLevel: "warn",
          plugins: [react()],
          resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
          build: {
            ssr: "src/prerender/entry.tsx",
            outDir: "dist-ssr",
            emptyOutDir: true,
            ssrEmitAssets: false,
            copyPublicDir: false,
            minify: false,
            rollupOptions: { output: { entryFileNames: "entry.js" } },
          },
        });
        const mod = await import(pathToFileURL(path.join(ssrOut, "entry.js")).href);
        const indexHtml = fs.readFileSync(indexPath, "utf8");
        const failures: string[] = [];
        const pages: [string, string][] = [];
        for (const [pathname, meta] of Object.entries(mod.shellRouteMeta)) {
          const reasons: string[] = [];
          let markup = "";
          try {
            markup = mod.render(pathname);
          } catch (error) {
            reasons.push(`render threw: ${error instanceof Error ? error.message : String(error)}`);
          }
          if (!reasons.length) {
            if (!markup.includes("<h1")) reasons.push("no <h1>");
            if (markup.includes("<!--$!-->")) reasons.push("abandoned Suspense boundary (<!--$!-->)");
            if (markup.includes('aria-busy="true"')) reasons.push('route fallback (aria-busy="true")');
            const assets = new Set([...markup.matchAll(/\/assets\/[A-Za-z0-9._~%@+-]+/g)].map((m) => m[0]));
            for (const asset of assets) {
              if (!fs.existsSync(path.join(dist, decodeURIComponent(asset)))) reasons.push(`missing ${asset}`);
            }
          }
          if (reasons.length) failures.push(`${pathname}: ${reasons.join("; ")}`);
          else pages.push([pathname, mod.withBody(mod.renderShell(indexHtml, pathname, meta), markup)]);
        }
        if (failures.length) throw new Error(`[route-shells] ${failures.length} route(s) failed to prerender:\n  ${failures.join("\n  ")}`);
        let count = 0;
        for (const [pathname, html] of pages) {
          const rel = pathname.replace(/^\/+/, "");
          for (const out of [path.join(dist, `${rel}.html`), path.join(dist, rel, "index.html")]) {
            fs.mkdirSync(path.dirname(out), { recursive: true });
            fs.writeFileSync(out, html);
            count++;
          }
        }
        console.log(`[route-shells] wrote ${count} prerendered route shell files (.html + /index.html)`);
      } finally {
        fs.rmSync(ssrOut, { recursive: true, force: true });
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger(), routeShells()].filter(Boolean),
  build: {
    sourcemap: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
