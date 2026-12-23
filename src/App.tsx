import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, useLocation, useRoutes, type RouteObject } from "react-router-dom";
import { useEffect, useRef, Component, Suspense, type ReactNode, type ErrorInfo } from "react";
import NotFound from "./pages/NotFound";
import LegacyRedirect from "./components/LegacyRedirect";
import PortfolioLayout from "./components/layouts/PortfolioLayout";
import ServicesLayout from "./components/layouts/ServicesLayout";
import { routeTable, type RouteDef } from "./routing/routeTable";
import { lazyWithRetry, reloadOnceForChunkError } from "./lib/lazyRetry";

// Sitemap pages under /services, the homepage, AI design process and blog ship in the entry bundle.
import Index from "./pages/Index";
import Blog from "./pages/Blog";
import ServicePage from "./pages/ServicePage";
import WebDesignServices from "./pages/WebDesignServices";
import AIDesignProcess from "./pages/AIDesignProcess";
import Terms from "./pages/Terms";
import BlogPost from "./pages/BlogPost";
import StartProject from "./pages/StartProject";
import Services from "./pages/Services";
import IndustryLanding from "./pages/IndustryLanding";
import GetStarted from "./pages/GetStarted";
import Refer from "./pages/Refer";
import ServicesNotFound from "./pages/ServicesNotFound";

// Portfolio pages use retryable chunks; their layout provides the in-layout error fallback.
const Work = lazyWithRetry(() => import("./pages/Work"));
const About = lazyWithRetry(() => import("./pages/About"));
const Skills = lazyWithRetry(() => import("./pages/Skills"));
const CaseStudy = lazyWithRetry(() => import("./pages/CaseStudy"));
const MarshInternalTooling = lazyWithRetry(() => import("./pages/MarshInternalTooling"));
const MarshDesignSystem = lazyWithRetry(() => import("./pages/MarshDesignSystem"));
const Sitemap = lazyWithRetry(() => import("./pages/Sitemap"));

// Gated, client-private, tool and very large pages stay split (several import the backend client), with retries.
const SparkCaseStudy = lazyWithRetry(() => import("./pages/SparkCaseStudy"));
const SparkPasswordGate = lazyWithRetry(() => import("./components/SparkPasswordGate"));
const SparkFeatures = lazyWithRetry(() => import("./pages/SparkFeatures"));
const SparkFeatureDetail = lazyWithRetry(() => import("./pages/SparkFeatureDetail"));
const SparkComponents = lazyWithRetry(() => import("./pages/SparkComponents"));
const SparkComponentDetail = lazyWithRetry(() => import("./pages/SparkComponentDetail"));
const ProductStudio = lazyWithRetry(() => import("./pages/ProductStudio"));
const ShowcasePage = lazyWithRetry(() => import("./pages/ShowcasePage"));
const ShowcaseAdmin = lazyWithRetry(() => import("./pages/ShowcaseAdmin"));
const ShowcasesIndex = lazyWithRetry(() => import("./pages/ShowcasesIndex"));
const ShowcaseNotFound = lazyWithRetry(() => import("./components/showcase/ShowcaseNotFound"));
const ToolsIndex = lazyWithRetry(() => import("./pages/ToolsIndex"));
const LinkInBio = lazyWithRetry(() => import("./pages/tools/LinkInBio"));
const ReviewLink = lazyWithRetry(() => import("./pages/tools/ReviewLink"));
const CaptionGenerator = lazyWithRetry(() => import("./pages/tools/CaptionGenerator"));
const BioPage = lazyWithRetry(() => import("./pages/tools/BioPage"));
const TPIProposal = lazyWithRetry(() => import("./pages/proposals/TPIProposal"));
const ElsevierUXAudit = lazyWithRetry(() => import("./pages/proposals/ElsevierUXAudit"));
const ClientNotFound = lazyWithRetry(() => import("./components/ClientNotFound"));

const queryClient = new QueryClient();

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    reloadOnceForChunkError(error);
    console.error("App render error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
          <div className="max-w-md space-y-4 text-center">
            <h1 className="text-2xl font-bold">Something went wrong</h1>
            <p className="text-sm text-muted-foreground">Please refresh the page. If this keeps happening, we can debug the exact runtime error.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Refresh page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const GlobalErrorListeners = () => {
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error("Unhandled promise rejection:", event.reason);
    };

    const handleError = (event: ErrorEvent) => {
      console.error("Uncaught runtime error:", event.error ?? event.message);
    };

    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    window.addEventListener("error", handleError);

    return () => {
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
      window.removeEventListener("error", handleError);
    };
  }, []);

  return null;
};

const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  const firstMount = useRef(true);
  useEffect(() => {
    // A prerendered page may already have been scrolled by the visitor before hydration: only later navigations go to the top.
    const isFirst = firstMount.current;
    firstMount.current = false;
    if (hash) {
      setTimeout(() => {
        const el = document.querySelector(hash);
        el?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } else if (!isFirst) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
};

const sparkGate = <SparkPasswordGate><SparkCaseStudy /></SparkPasswordGate>;

const elements: Record<string, ReactNode> = {
  "proposal-tpi": <TPIProposal />,
  "proposal-elsevier": <ElsevierUXAudit />,
  "proposal-unknown": <ClientNotFound />,
  "showcases-index": <ShowcasesIndex />,
  "showcase-root": <ShowcaseNotFound />,
  "showcase-admin": <ShowcaseAdmin />,
  "showcase-page": <ShowcasePage />,
  "showcase-unknown": <ShowcaseNotFound />,
  "bio-page": <BioPage />,
  "bio-unknown": <BioPage />,
  "services-layout": <ServicesLayout />,
  "blog-layout": <ServicesLayout />,
  "services-home": <Services />,
  "product-studio": <ProductStudio />,
  "web-design": <WebDesignServices />,
  "start-project": <StartProject />,
  "get-started": <GetStarted />,
  terms: <Terms />,
  refer: <Refer />,
  "tools-index": <ToolsIndex />,
  "tool-link-in-bio": <LinkInBio />,
  "tool-review-link": <ReviewLink />,
  "tool-caption-generator": <CaptionGenerator />,
  "service-detail": <ServicePage />,
  segment: <IndustryLanding />,
  "services-not-found": <ServicesNotFound />,
  "portfolio-layout": <PortfolioLayout />,
  home: <Index />,
  work: <Work />,
  "spark-work": sparkGate,
  "spark-case": sparkGate,
  "spark-features": <SparkPasswordGate><SparkFeatures /></SparkPasswordGate>,
  "spark-feature": <SparkPasswordGate><SparkFeatureDetail /></SparkPasswordGate>,
  "spark-components": <SparkPasswordGate><SparkComponents /></SparkPasswordGate>,
  "spark-component": <SparkPasswordGate><SparkComponentDetail /></SparkPasswordGate>,
  "case-study": <CaseStudy />,
  "marsh-internal-tooling": <MarshInternalTooling />,
  "marsh-design-system": <MarshDesignSystem />,
  about: <About />,
  skills: <Skills />,
  blog: <Blog />,
  "blog-post": <BlogPost />,
  "ai-design-process": <AIDesignProcess />,
  sitemap: <Sitemap />,
  "not-found": <NotFound />,
};

function buildRoutes(defs: RouteDef[]): RouteObject[] {
  return defs.map((def) => {
    const element = def.redirectTo ? <LegacyRedirect to={def.redirectTo} /> : elements[def.id];
    if (!element) throw new Error(`No element for route id "${def.id}"`);
    const children = def.children ? buildRoutes(def.children) : undefined;
    return (def.index
      ? { id: def.id, index: true, element }
      : { id: def.id, path: def.path, element, children }) as RouteObject;
  });
}

const routes = buildRoutes(routeTable);
const AppRoutes = () => useRoutes(routes);

// Blank page-coloured placeholder while a route chunk loads (no intro loader animation).
const RouteFallback = () => <div className="min-h-screen bg-background" aria-busy="true" />;

// Split so the prerender entry (src/prerender/entry.tsx) can swap BrowserRouter for a static router around the same tree.
export const AppProviders = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <GlobalErrorListeners />
      <AppErrorBoundary>{children}</AppErrorBoundary>
    </TooltipProvider>
  </QueryClientProvider>
);

export const AppRouted = () => (
  <>
    <ScrollToTop />
    <Suspense fallback={<RouteFallback />}>
      <AppRoutes />
    </Suspense>
  </>
);

const App = () => (
  <AppProviders>
    <BrowserRouter>
      <AppRouted />
    </BrowserRouter>
  </AppProviders>
);

export default App;
