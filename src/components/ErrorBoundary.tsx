import { Component, ErrorInfo, ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { AlertCircle, RefreshCw, Home } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  scope?: string;
}

interface InnerProps extends Props {
  /** The boundary clears its error whenever this value changes. */
  resetKey?: unknown;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundaryInner extends Component<InnerProps, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidUpdate(prevProps: InnerProps) {
    // Navigating away from a crashed page should show the new page.
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Explicitly log the full error and component stack
    console.error(
      `[ErrorBoundary] Error caught in ${this.props.scope ?? "Application"}:`,
      error,
      errorInfo,
    );
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex min-h-[400px] w-full flex-col items-center justify-center p-6 text-center">
          <div className="mx-auto max-w-md rounded-2xl border border-red-200 bg-red-50/60 p-8 shadow-sm dark:border-red-900/40 dark:bg-red-950/20">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h3 className="mb-2 text-lg font-bold text-gray-900 dark:text-night-100">
              Something went wrong
            </h3>
            <p className="mb-4 text-xs text-gray-600 dark:text-night-400 leading-relaxed">
              An unexpected error occurred while loading{" "}
              {this.props.scope ? (
                <strong>{this.props.scope}</strong>
              ) : (
                "this page"
              )}
              .
            </p>

            {/* Raw error text can leak internals: show it in development only. */}
            {import.meta.env.DEV && this.state.error?.message && (
              <div className="mb-6 rounded-lg bg-white/80 p-3 text-left font-mono text-[11px] text-red-700 dark:bg-night-900 dark:text-red-400 border border-red-200/60 dark:border-red-900/60 overflow-x-auto max-h-28">
                {this.state.error.message}
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Try Again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-night-700 dark:bg-night-800 dark:text-night-300 dark:hover:bg-night-700 transition-colors"
              >
                Reload Page
              </button>
              <a
                href="/"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-night-700 dark:bg-night-800 dark:text-night-300 dark:hover:bg-night-700 transition-colors"
              >
                <Home className="h-3.5 w-3.5" />
                Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Error boundary that resets when the route changes (`location.key`), so a
 * crash on one page does not stick after the user navigates elsewhere.
 * Must be rendered inside the router.
 */
export function ErrorBoundary(props: Props) {
  const location = useLocation();
  return <ErrorBoundaryInner {...props} resetKey={location.key} />;
}

export default ErrorBoundary;

