import { Component, type ErrorInfo, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { reloadOnceForChunkError } from "@/lib/lazyRetry";

type State = { hasError: boolean; reloading: boolean };

/** Catches a failed page inside a layout, so navigation and footer stay visible. */
export class RouteErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, reloading: false };

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    if (reloadOnceForChunkError(error)) {
      this.setState({ reloading: true });
      return;
    }
    console.error("Route render error:", error, errorInfo);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.state.reloading) return <div className="min-h-[60vh]" aria-busy="true" />;
    return (
      <section className="flex min-h-[60vh] items-center justify-center px-6 text-center">
        <div className="max-w-md space-y-4">
          <h1 className="text-2xl font-bold text-foreground">This page didn't load</h1>
          <p className="text-sm text-muted-foreground">Part of the site failed to download. Check your connection and try again.</p>
          <Button type="button" onClick={() => window.location.reload()}>Try again</Button>
        </div>
      </section>
    );
  }
}

/** Resets the boundary whenever the route changes. */
const RouteBoundary = ({ children }: { children: ReactNode }) => {
  const { pathname } = useLocation();
  return <RouteErrorBoundary key={pathname}>{children}</RouteErrorBoundary>;
};

export default RouteBoundary;
