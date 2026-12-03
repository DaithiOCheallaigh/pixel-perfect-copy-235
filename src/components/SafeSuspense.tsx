import { Component, Suspense, type ReactNode } from "react";

type Props = { fallback: ReactNode; children: ReactNode; name?: string };

class SafeBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn(`[SafeSuspense ${this.props.name ?? ""}]`, error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Suspense whose fallback also covers a subtree that fails to load or throws: one fallback for "loading" and "failed". */
export function SafeSuspense({ fallback, children, name }: Props) {
  return (
    <SafeBoundary fallback={fallback} name={name}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </SafeBoundary>
  );
}

export default SafeSuspense;
