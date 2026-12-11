// Catches render-time exceptions so a public visitor sees a recoverable
// message instead of a blank white screen. Internal team members previously
// tolerated "just refresh" since they knew the tool; a public-facing page
// shouldn't ask that of a stranger.
import { Component, ReactNode } from "react";
import { Button, Callout, Card, PfRoot } from "@htl/proforma-ui";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error("Unhandled error in the app tree:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <PfRoot className="flex min-h-screen items-center justify-center bg-pf-canvas px-4 py-12 text-pf-ink">
        <Card as="section" className="flex w-full max-w-md flex-col gap-4">
          <h1 className="font-display text-2xl font-semibold leading-tight text-pf-primary">Something went wrong</h1>
          <Callout tone="danger">
            An unexpected error occurred. Refreshing the page usually fixes it.
          </Callout>
          <div>
            <Button onClick={() => window.location.reload()}>Refresh</Button>
          </div>
        </Card>
      </PfRoot>
    );
  }
}
