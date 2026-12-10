import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/common";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("NexusOps UI ErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-lg border border-border bg-surface p-6 text-center shadow-xs">
            <h2 className="text-base font-semibold text-ink">Something went wrong</h2>
            <p className="mt-1.5 text-xs text-ink-muted">{this.state.errorMessage}</p>
            <Button
              className="mt-4"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: "" });
                window.location.reload();
              }}
            >
              Reload workspace
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
