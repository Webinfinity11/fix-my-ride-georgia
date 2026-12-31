import { Component, ErrorInfo, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

declare global {
  interface Window {
    __fixupRecovery?: {
      isLoadFailure: (error: unknown) => boolean;
      caught?: (error: unknown) => void;
      catalogue?: (result: 'failed' | 'retry_failed' | 'recovered') => void;
      reload: (button: HTMLButtonElement) => Promise<void>;
      messages: { title: string; message: string; action: string; home: string };
    };
  }
}

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    window.__fixupRecovery?.caught?.(error);
    if (this.props.fallback === undefined && window.__fixupRecovery?.isLoadFailure(error)) {
      // A failed stylesheet can also raise a resource error before React catches it.
      document.querySelector('body > #fixup-update-notice')?.remove();
    }
    // Keep this — surfaces uncaught errors during development.
    // In production, drop() in vite.config strips console calls.
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) return this.props.fallback;

      const recovery = window.__fixupRecovery;
      const loadFailure = recovery?.isLoadFailure(this.state.error);
      const { title, message, action, home } = loadFailure ? recovery.messages : {
        title: "დაფიქსირდა შეცდომა",
        message: "ბოდიში, რაღაც არასწორად წავიდა. სცადეთ გვერდის გადატვირთვა ან დაბრუნდით მთავარ გვერდზე.",
        action: "გვერდის გადატვირთვა",
        home: "მთავარ გვერდზე",
      };
      return (
        <div
          id={loadFailure ? "fixup-update-notice" : undefined}
          role="alert"
          className="min-h-screen flex flex-col items-center justify-center p-6 bg-background text-center"
        >
          <AlertTriangle className="h-12 w-12 text-destructive mb-4" aria-hidden="true" />
          <h2 className="text-2xl font-bold mb-2">{title}</h2>
          <p className="text-muted-foreground mb-6 max-w-md">{message}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={event => loadFailure ? recovery.reload(event.currentTarget) : window.location.reload()}>{action}</Button>
            <Button asChild variant="outline">
              <a href={window.location.pathname.match(/^\/(en|ru)(?=\/|$)/)?.[0] ?? "/"}>{home}</a>
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
