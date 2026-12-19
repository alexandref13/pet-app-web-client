import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { lazy, Suspense } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';

import { RouteErrorBoundary } from '@/shared/components/RouteErrorBoundary/RouteErrorBoundary';
import { installFakeReporter, type FakeReporter } from '@/test/support/error-reporter';

const Broken = lazy(() => Promise.reject(new Error('chunk falhou')));

function Shell({ onReload }: { onReload: () => void }) {
  const location = useLocation();
  return (
    <RouteErrorBoundary resetKey={location.key} onReload={onReload}>
      <Suspense fallback={<p>carregando</p>}>
        <Routes>
          <Route path="/quebrada" element={<Broken />} />
          <Route path="/ok" element={<p>página ok</p>} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}

describe('RouteErrorBoundary', () => {
  let fake: FakeReporter;
  beforeEach(() => {
    fake = installFakeReporter();
    // React registra o erro capturado no console
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    fake.restore();
    vi.restoreAllMocks();
  });

  it('chunk que falha mostra o erro com Tentar novamente em vez de derrubar a raiz', async () => {
    const onReload = vi.fn();
    render(
      <MemoryRouter initialEntries={['/quebrada']}>
        <Shell onReload={onReload} />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar esta página.');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it('trocar o resetKey (navegacao) limpa o erro e tenta de novo', () => {
    function Bomb({ explode }: { explode: boolean }) {
      if (explode) throw new Error('falhou');
      return <p>página ok</p>;
    }
    const { rerender } = render(
      <RouteErrorBoundary resetKey="a">
        <Bomb explode />
      </RouteErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();

    rerender(
      <RouteErrorBoundary resetKey="b">
        <Bomb explode={false} />
      </RouteErrorBoundary>,
    );

    expect(screen.getByText('página ok')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('wrapFallback embrulha só o erro (filhos saudáveis renderizam sem o embrulho)', () => {
    function Bomb({ explode }: { explode: boolean }) {
      if (explode) throw new Error('falhou');
      return <p>página ok</p>;
    }
    const wrap = (fallback: React.ReactNode) => <main>{fallback}</main>;
    const { rerender } = render(
      <RouteErrorBoundary resetKey="a" wrapFallback={wrap}>
        <Bomb explode={false} />
      </RouteErrorBoundary>,
    );
    expect(screen.queryByRole('main')).not.toBeInTheDocument();

    rerender(
      <RouteErrorBoundary resetKey="b" wrapFallback={wrap}>
        <Bomb explode />
      </RouteErrorBoundary>,
    );

    expect(screen.getByRole('main')).toContainElement(screen.getByRole('alert'));
  });

  it('AC6: chunk que falha gera um unico report route-boundary com componentStack', async () => {
    render(
      <MemoryRouter initialEntries={['/quebrada']}>
        <Shell onReload={vi.fn()} />
      </MemoryRouter>,
    );
    await screen.findByRole('alert');

    expect(fake.captures).toHaveLength(1);
    expect(fake.captures[0]?.context.source).toBe('route-boundary');
    expect(fake.captures[0]?.context.componentStack).toBeTruthy();
    expect((fake.captures[0]?.error as Error).message).toBe('chunk falhou');
  });

  it('AC6: erro de renderizacao reporta uma vez e um novo erro depois do reset reporta de novo', () => {
    function Bomb({ message }: { message: string }): never {
      throw new Error(message);
    }
    const { rerender } = render(
      <RouteErrorBoundary resetKey="a">
        <Bomb message="primeiro" />
      </RouteErrorBoundary>,
    );
    expect(fake.captures).toHaveLength(1);

    rerender(
      <RouteErrorBoundary resetKey="b">
        <Bomb message="segundo" />
      </RouteErrorBoundary>,
    );

    expect(fake.captures.map((capture) => (capture.error as Error).message)).toEqual(['primeiro', 'segundo']);
  });
});
