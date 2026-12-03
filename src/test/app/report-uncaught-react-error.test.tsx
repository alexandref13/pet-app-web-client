import { createRoot } from 'react-dom/client';

import { reportUncaughtReactError } from '@/app/report-uncaught-react-error';
import { installFakeReporter, type FakeReporter } from '@/test/support/error-reporter';

describe('reportUncaughtReactError', () => {
  let fake: FakeReporter;
  beforeEach(() => {
    fake = installFakeReporter();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    fake.restore();
    vi.restoreAllMocks();
  });

  it('reporta com source react-root e componentStack e registra no console', () => {
    const error = new Error('x');

    reportUncaughtReactError(error, { componentStack: '\n at Gate' });

    expect(fake.captures).toEqual([{ error, context: { source: 'react-root', componentStack: '\n at Gate' } }]);
    expect(console.error).toHaveBeenCalledWith(error);
  });

  it('createRoot com o handler: erro de renderizacao fora do boundary gera um unico report', async () => {
    function Bomb(): never {
      throw new Error('quebrou na raiz');
    }
    const container = document.createElement('div');
    const root = createRoot(container, { onUncaughtError: reportUncaughtReactError });

    // Fora do act: dentro dele o React relança o erro em vez de chamar onUncaughtError
    const globals = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    globals.IS_REACT_ACT_ENVIRONMENT = false;
    root.render(<Bomb />);
    try {
      await vi.waitFor(() => expect(fake.captures).toHaveLength(1));
    } finally {
      globals.IS_REACT_ACT_ENVIRONMENT = true;
      root.unmount();
    }

    expect(fake.captures).toHaveLength(1);
    expect(fake.captures[0]?.context.source).toBe('react-root');
    expect(fake.captures[0]?.context.componentStack).toBeTruthy();
    expect((fake.captures[0]?.error as Error).message).toBe('quebrou na raiz');
  });
});
