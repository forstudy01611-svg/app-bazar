import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('App ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#05192D] px-4">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#082644] border border-slate-200 dark:border-slate-700 p-6 text-center space-y-4 shadow-xl">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
              Something went wrong
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
              Please reload the page to restore App Bazar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm px-5 py-2.5"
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
