import { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Button } from "./ui/button";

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
    hasError: false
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
        <div className="flex h-full min-h-[400px] w-full flex-col items-center justify-center bg-surface-container rounded-xl border border-error/20 p-6 text-center shadow-lg">
          <div className="mb-4 rounded-full bg-error/10 p-4">
            <AlertTriangle className="h-8 w-8 text-error" />
          </div>
          <h2 className="mb-2 font-title-lg font-bold text-error">System Fault Detected</h2>
          <p className="mb-6 max-w-md text-on-surface-variant font-body-md">
            The forensic subsystem encountered an unexpected runtime exception. 
            <br/>
            <span className="text-xs font-mono opacity-50 mt-2 block">{this.state.error?.message}</span>
          </p>
          <Button onClick={() => window.location.reload()} className="gap-2">
            <RefreshCcw className="h-4 w-4" />
            Reinitialize Subsystem
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
