import type { ErrorInfo } from 'react';

import { errorReporter } from '@/shared/error-reporter/error-reporter';

// onUncaughtError do createRoot: erro de renderização fora do RouteErrorBoundary.
// Com o handler configurado o React não usa mais window.reportError, então o log fica por nossa conta.
export function reportUncaughtReactError(error: unknown, errorInfo: ErrorInfo): void {
  console.error(error);
  errorReporter.recordError(error, { source: 'react-root', componentStack: errorInfo.componentStack ?? undefined });
}
