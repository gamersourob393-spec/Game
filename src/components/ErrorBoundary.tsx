import { Component, ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(message);
      if (parsed && parsed.error && parsed.operationType) {
        message = `Permission issue during ${parsed.operationType} on ${parsed.path || 'database'}: ${parsed.error}`;
      }
    } catch {
      // plain error string
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App error boundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="neon-card rounded-2xl p-6 max-w-md w-full text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-xl bg-[#F4474B]/20 border border-[#F4474B]/50 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-[#F18473]" />
          </div>
          <h1 className="font-display text-xl font-bold text-white">Something went wrong</h1>
          <p className="text-sm text-sky-100/80 break-words">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="sky-pill-btn inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reload App
          </button>
        </div>
      </div>
    );
  }
}
