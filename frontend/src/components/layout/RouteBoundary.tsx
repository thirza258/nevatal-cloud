import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';

const Spinner: React.FC = () => (
  <div className="flex items-center gap-2 text-[12px] font-mono text-[var(--nc-text-muted)]">
    <span className="w-3.5 h-3.5 rounded-full border-2 border-[var(--nc-border)] border-t-[var(--nc-primary)] animate-spin" />
    <span>Loading…</span>
  </div>
);

/** Suspense fallback inside the AppShell content area (sidebar stays visible). */
export const PageFallback: React.FC = () => (
  <div className="flex items-center justify-center py-24">
    <Spinner />
  </div>
);

/** Suspense fallback for full-screen public routes (login, register, docs, legal). */
export const FullPageFallback: React.FC = () => (
  <div className="min-h-screen bg-[var(--nc-bg-app)] flex items-center justify-center">
    <Spinner />
  </div>
);

const CHUNK_ERROR_RE =
  /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|ChunkLoadError/i;

interface RouteErrorBoundaryProps {
  children: React.ReactNode;
  fullScreen?: boolean;
}

interface RouteErrorBoundaryState {
  error: Error | null;
}

export class RouteErrorBoundary extends React.Component<
  RouteErrorBoundaryProps,
  RouteErrorBoundaryState
> {
  state: RouteErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): RouteErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Route failed to render:', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const chunkFailure = CHUNK_ERROR_RE.test(error.message || '');
    const content = (
      <div className="max-w-md mx-auto text-center space-y-3 py-16 px-4">
        <AlertTriangle className="w-6 h-6 text-[var(--nc-warning)] mx-auto" />
        <h3 className="text-[15px] font-semibold text-[var(--nc-text-primary)]">
          {chunkFailure ? 'This page could not be loaded' : 'Something went wrong on this page'}
        </h3>
        <p className="text-[13px] text-[var(--nc-text-secondary)] leading-relaxed">
          {chunkFailure
            ? 'Nevatal Cloud was updated since this tab was opened. Reload to fetch the latest version.'
            : 'An unexpected error occurred while rendering. Reloading usually resolves it.'}
        </p>
        <p className="text-[11px] font-mono text-[var(--nc-text-muted)] break-words">
          {error.message}
        </p>
        <Button
          variant="primary"
          size="sm"
          onClick={() => window.location.reload()}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Reload
        </Button>
      </div>
    );

    return this.props.fullScreen ? (
      <div className="min-h-screen bg-[var(--nc-bg-app)] flex items-center justify-center">
        {content}
      </div>
    ) : (
      content
    );
  }
}
