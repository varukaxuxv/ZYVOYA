import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FD] px-6 py-16">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#E8E2F0] p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#2E1A47] mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-[#5C4F6E] mb-6 leading-relaxed">
              We encountered an unexpected interruption. Please reload the page to continue
              browsing ZYVORA.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-lg bg-[#2E1A47] text-white text-sm font-medium hover:bg-[#412668] transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
