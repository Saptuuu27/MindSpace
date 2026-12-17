import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('MindSpace ErrorBoundary caught error:', error, info);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      let parsedFriendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string; path?: string; operationType?: string };
        if (parsed.error) {
          parsedFriendly = `${parsed.error}${parsed.path ? ` (${parsed.operationType ?? 'read'} at ${parsed.path})` : ''}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen flex items-center justify-center ms-parchment-bg text-[#1A1312] dark:text-[#F2EAD9] p-6">
          <div className="max-w-lg w-full ms-glass-card rounded-3xl p-8">
            <div className="flex items-center gap-3 text-[#6F0B0E] dark:text-[#F49F9F] mb-4">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-xl font-bold font-display">MindSpace encountered an error</h1>
            </div>
            <p className="text-sm text-[#4D433B] dark:text-[#C7BBA4] leading-relaxed mb-6 break-words">
              {parsedFriendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6F0B0E] hover:bg-[#57080A] text-[#FAF5EB] text-sm font-semibold transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reload workspace
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
