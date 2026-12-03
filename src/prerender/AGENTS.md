# Prerendered route shells

- Every shell (`dist/<path>.html` + `dist/<path>/index.html`) carries the prerendered page body inside `#root`, and src/main.tsx hydrates when `#root` has children (createRoot otherwise); crawlers and no-JS visitors see the real page.
- The prerender is a second Vite SSR build of src/prerender/entry.tsx (outDir `dist-ssr`, removed afterwards) run from the routeShells `closeBundle` hook in vite.config.ts; never `ssrLoadModule` (it emits dev asset URLs) and never outDir `dist`.
- The build fails on a shell without an `<h1>`, with `<!--$!-->` (an abandoned Suspense boundary), with `aria-busy="true"` (the route fallback) or with an `/assets/` URL missing from dist; fix the cause, never relax the check.
- Components must not touch window, document, storage, matchMedia, `Date.now()` or `Math.random()` in render or in state/ref initialisers; read them in an effect or a `useSyncExternalStore` with a server snapshot, so server and hydration output match.
- SafeSuspense renders only its fallback until hydrated, so decorative lazies (ElasticLettering, Hairline figures, shaders) never render on the server and their static fallbacks land in the shell.
- Blog and BlogPost take their `<SEO>` props from src/data/blogRouteMeta.ts, the same objects the shells use, so the shell head and the Helmet head cannot drift.
- `shellRouteMeta` must list every /services and /blog URL in public/sitemap.xml (src/test/prerender.test.tsx checks it).
- Client code never imports `react-dom/server`, `react-router-dom/server` or this folder.
