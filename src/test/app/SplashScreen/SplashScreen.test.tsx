import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SplashScreen } from '@/app/SplashScreen/SplashScreen';
import { useBootstrapSession } from '@/app/use-bootstrap-session';

vi.mock('@/app/use-bootstrap-session');

describe('SplashScreen', () => {
  it('deve mostrar o carregamento da sessao', () => {
    vi.mocked(useBootstrapSession).mockReturnValue({ isError: false, errorMessage: '', retry: vi.fn() });
    render(<SplashScreen />);

    expect(screen.getByRole('status')).toHaveTextContent('Carregando sessão');
  });

  it('deve mostrar o erro e tentar de novo', async () => {
    const retry = vi.fn();
    vi.mocked(useBootstrapSession).mockReturnValue({ isError: true, errorMessage: 'Sem conexão.', retry });
    render(<SplashScreen />);

    expect(screen.getByRole('alert')).toHaveTextContent('Sem conexão.');
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
