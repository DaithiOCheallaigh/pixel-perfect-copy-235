// Build-time only: the SSR entry the route-shells plugin builds and runs. Never import this from client code.
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { HelmetProvider } from "react-helmet-async";
import { AppProviders, AppRouted } from "@/App";
import { blogRouteMeta } from "@/data/blogRouteMeta";
import { servicesRouteMeta, type RouteMeta } from "@/data/routeMeta";

export { renderShell, withBody } from "@/lib/routeShells";

/** Every URL that gets a prerendered shell: all /services and /blog URLs in public/sitemap.xml. */
export const shellRouteMeta: Record<string, RouteMeta> = { ...servicesRouteMeta, ...blogRouteMeta };

export function render(pathname: string): string {
  HelmetProvider.canUseDOM = false;
  return renderToString(
    <HelmetProvider context={{}}>
      <AppProviders>
        <StaticRouter location={pathname}>
          <AppRouted />
        </StaticRouter>
      </AppProviders>
    </HelmetProvider>,
  );
}
