import { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/components/ui/Button";

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="p-8 max-w-lg mx-auto my-12 bg-surface rounded-2xl border border-outline-variant/50 text-center space-y-4 shadow-md">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-[24px]">error</span>
          </div>
          <h2 className="text-title-lg font-bold text-on-surface">Something went wrong</h2>
          <p className="text-body-sm text-on-surface-variant">
            An unhandled application error occurred. You can retry or return to your dashboard.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => this.setState({ hasError: false, error: undefined })}
              className="font-semibold"
            >
              Try Again
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => (window.location.href = "/dashboard")}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              Dashboard
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
