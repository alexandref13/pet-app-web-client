import { Component, type ErrorInfo, type ReactNode } from 'react';

import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { errorReporter } from '@/shared/error-reporter/error-reporter';

export const ROUTE_LOAD_ERROR_MESSAGE = 'Não foi possível carregar esta página.';

type RouteErrorBoundaryProps = {
  // Muda a cada navegação: limpa o erro para a próxima página tentar carregar
  resetKey: string;
  onReload?: () => void;
  // Fora do SiteLayout (rotas de visitante) não há <main> em volta: quem usa embrulha o erro num landmark
  wrapFallback?: (fallback: ReactNode) => ReactNode;
  children: ReactNode;
};

type RouteErrorBoundaryState = { hasError: boolean; resetKey: string };

// Error boundary (só existe como classe) para páginas lazy: chunk que falha (rede, deploy novo)
// mostra o erro dentro do layout em vez de derrubar a raiz
export class RouteErrorBoundary extends Component<RouteErrorBoundaryProps, RouteErrorBoundaryState> {
  state: RouteErrorBoundaryState = { hasError: false, resetKey: this.props.resetKey };

  static getDerivedStateFromError(): Partial<RouteErrorBoundaryState> {
    return { hasError: true };
  }

  static getDerivedStateFromProps(
    props: RouteErrorBoundaryProps,
    state: RouteErrorBoundaryState,
  ): Partial<RouteErrorBoundaryState> | null {
    return props.resetKey !== state.resetKey ? { hasError: false, resetKey: props.resetKey } : null;
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    // Página quebrada ou chunk que não carregou: um evento por erro (WEB-009)
    errorReporter.recordError(error, { source: 'route-boundary', componentStack: info.componentStack ?? undefined });
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    const fallback = (
      <>
        {/* A página não carregou, então não há h1: este mantém a estrutura de títulos */}
        <h1 className="visually-hidden">Erro ao carregar a página</h1>
        <ErrorState
          message={ROUTE_LOAD_ERROR_MESSAGE}
          onRetry={this.props.onReload ?? (() => window.location.reload())}
        />
      </>
    );
    return this.props.wrapFallback ? this.props.wrapFallback(fallback) : fallback;
  }
}
